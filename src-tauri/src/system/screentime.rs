//! Local Screen Time tracker: 5-second foreground/idle sampling with 90-day retention.

use std::collections::{BTreeMap, HashMap};
use std::path::Path;
use std::sync::{Mutex, OnceLock};
use std::time::Duration;

use serde::{Deserialize, Serialize};
use tauri::AppHandle;
use windows::core::PWSTR;
use windows::Win32::Foundation::{CloseHandle, HWND, RECT, SYSTEMTIME};
use windows::Win32::Graphics::Gdi::{GetMonitorInfoW, MonitorFromWindow, MONITORINFO, MONITOR_DEFAULTTONEAREST};
use windows::Win32::System::SystemInformation::{GetLocalTime, GetTickCount64};
use windows::Win32::System::Threading::{
    OpenProcess, QueryFullProcessImageNameW, PROCESS_NAME_WIN32, PROCESS_QUERY_LIMITED_INFORMATION,
};
use windows::Win32::UI::Input::KeyboardAndMouse::{GetLastInputInfo, LASTINPUTINFO};
use windows::Win32::UI::WindowsAndMessaging::{
    GetClassNameW, GetForegroundWindow, GetWindowRect, GetWindowTextW, GetWindowThreadProcessId,
};

const STORE_NAME: &str = "screentime";
const TICK_SECS: u64 = 5;
const IDLE_LIMIT_MS: u64 = 5 * 60 * 1000;
const RETENTION_DAYS: usize = 90;

#[derive(Serialize, Deserialize, Clone, Default, Debug)]
pub struct AppUsage {
    pub secs: u64,
    pub category: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct DayRecord {
    pub total_secs: u64,
    pub hourly_secs: Vec<u64>,
    pub apps: HashMap<String, AppUsage>,
    /// Saved as "sites": the old "websites" held whole page titles, and renaming drops them on load.
    #[serde(rename = "sites", default)]
    pub websites: HashMap<String, u64>,
    pub longest_focus_secs: u64,
    pub app_switches: u32,
    pub first_use_min: Option<u16>,
}

impl Default for DayRecord {
    fn default() -> Self {
        Self {
            total_secs: 0,
            hourly_secs: vec![0; 24],
            apps: HashMap::new(),
            websites: HashMap::new(),
            longest_focus_secs: 0,
            app_switches: 0,
            first_use_min: None,
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Default)]
struct ScreenTimeStore {
    days: BTreeMap<String, DayRecord>,
}

struct TrackerState {
    store: ScreenTimeStore,
    last_app: Option<String>,
    current_streak_secs: u64,
    dirty_ticks: u32,
}

static STATE: OnceLock<Mutex<TrackerState>> = OnceLock::new();

fn state() -> &'static Mutex<TrackerState> {
    STATE.get_or_init(|| {
        let mut store: ScreenTimeStore = crate::store::load(STORE_NAME)
            .and_then(|v| serde_json::from_value(v).ok())
            .unwrap_or_default();
        prune_days(&mut store.days, RETENTION_DAYS);
        Mutex::new(TrackerState {
            store,
            last_app: None,
            current_streak_secs: 0,
            dirty_ticks: 0,
        })
    })
}

fn save_store(_app: &AppHandle, store: &ScreenTimeStore) {
    if let Ok(val) = serde_json::to_value(store) {
        let _ = crate::store::save(STORE_NAME, &val);
    }
}

pub fn flush() {
    let mut guard = crate::util::lock(state());
    if guard.dirty_ticks > 0 {
        guard.dirty_ticks = 0;
        if let Ok(val) = serde_json::to_value(&guard.store) {
            let _ = crate::store::save(STORE_NAME, &val);
        }
    }
}

pub fn prune_days(days: &mut BTreeMap<String, DayRecord>, max_days: usize) {
    while days.len() > max_days {
        if let Some(first) = days.keys().next().cloned() {
            days.remove(&first);
        } else {
            break;
        }
    }
}

pub fn friendly_app_name(exe_stem: &str) -> String {
    let lower = exe_stem.to_ascii_lowercase();
    match lower.as_str() {
        "code" | "code - insiders" => "VS Code".into(),
        "chrome" => "Chrome".into(),
        "msedge" => "Edge".into(),
        "firefox" => "Firefox".into(),
        "brave" => "Brave".into(),
        "arc" => "Arc".into(),
        "windowsterminal" => "Terminal".into(),
        "powershell" | "pwsh" => "PowerShell".into(),
        "explorer" => "Explorer".into(),
        "discord" => "Discord".into(),
        "spotify" => "Spotify".into(),
        "slack" => "Slack".into(),
        "teams" | "ms-teams" => "Teams".into(),
        "notion" => "Notion".into(),
        "obsidian" => "Obsidian".into(),
        "figma" => "Figma".into(),
        "winword" => "Word".into(),
        "excel" => "Excel".into(),
        "powerpnt" => "PowerPoint".into(),
        "outlook" | "olk" => "Outlook".into(),
        _ => {
            let mut chars = exe_stem.chars();
            match chars.next() {
                None => "Unknown".into(),
                Some(c) => format!("{}{}", c.to_uppercase(), chars.as_str()),
            }
        }
    }
}

pub fn classify_app(exe_stem: &str) -> &'static str {
    let lower = exe_stem.to_ascii_lowercase();
    match lower.as_str() {
        "chrome" | "msedge" | "firefox" | "brave" | "arc" | "opera" | "vivaldi" => "browser",
        "code" | "code - insiders" | "cursor" | "windsurf" | "devenv" | "idea64"
        | "windowsterminal" | "powershell" | "pwsh" | "cmd" | "figma" | "notion" | "obsidian"
        | "winword" | "excel" | "powerpnt" => "work",
        "discord" | "slack" | "teams" | "ms-teams" | "telegram" | "whatsapp" | "signal"
        | "outlook" | "olk" | "thunderbird" => "communication",
        "spotify" | "vlc" | "mpv" | "foobar2000" | "musicbee" => "media",
        _ => "other",
    }
}

fn is_browser(exe_stem: &str) -> bool {
    matches!(
        exe_stem.to_ascii_lowercase().as_str(),
        "chrome" | "msedge" | "firefox" | "brave" | "arc" | "opera" | "vivaldi"
    )
}

/// The site's short name from a browser title ("Rust Book - YouTube" gives "YouTube"), never the
/// page's own title, which can hold a mail subject or an address. Private windows give nothing.
/// shortcut: titles carry no domain, so a page without a " - Site" end is skipped, Edge's profile
/// name can pass for a site, and Chrome's Incognito looks like any window; read the address bar
/// through UI Automation if sites must be exact.
pub fn extract_website(exe_stem: &str, title: &str) -> Option<String> {
    if !is_browser(exe_stem) {
        return None;
    }
    let lower = title.to_lowercase();
    if ["inprivate", "private browsing", "incognito"].iter().any(|p| lower.contains(p)) {
        return None;
    }
    let trimmed = title.trim();
    // Strip trailing browser suffix (" - Google Chrome", " — Mozilla Firefox", " - Microsoft Edge", etc.)
    let suffixes = [
        " - Google Chrome",
        " - Microsoft Edge",
        " — Mozilla Firefox",
        " - Mozilla Firefox",
        " - Brave",
        " - Arc",
        " - Opera",
        " - Vivaldi",
    ];
    let mut core = trimmed;
    for s in suffixes {
        if let Some(stripped) = core.strip_suffix(s) {
            core = stripped.trim();
            break;
        }
    }
    let (_, site) = core.rsplit_once(" - ").or_else(|| core.rsplit_once(" | ")).or_else(|| core.rsplit_once(" — "))?;
    let site = site.trim();
    if site.is_empty() || site.chars().count() > 24 || site.contains('@') {
        return None;
    }
    Some(site.to_string())
}

/// Sites are only looked at when Settings > Screen Time says so; off unless turned on.
fn tracks_websites() -> bool {
    crate::store::load(crate::store::SETTINGS).is_some_and(|s| s["screenTime"]["trackWebsites"].as_bool() == Some(true))
}

pub fn is_ignored_window(exe_stem: &str, class_name: &str, title: &str) -> bool {
    let exe = exe_stem.to_ascii_lowercase();
    if matches!(
        exe.as_str(),
        "lockapp"
            | "logonui"
            | "startmenuexperiencehost"
            | "searchhost"
            | "shellexperiencehost"
            | "applicationframehost"
    ) {
        return true;
    }
    if matches!(
        class_name,
        "Progman" | "WorkerW" | "Shell_TrayWnd" | "TaskSwitcherWnd" | "MultitaskingViewFrame"
    ) {
        return true;
    }
    if exe == "explorer" && (title.trim().is_empty() || title == "Program Manager") {
        return true;
    }
    false
}

pub fn record_tick(
    days: &mut BTreeMap<String, DayRecord>,
    last_app: &mut Option<String>,
    current_streak_secs: &mut u64,
    date_key: &str,
    hour: usize,
    minute_of_day: u16,
    app_name: &str,
    category: &str,
    website: Option<&str>,
    secs: u64,
) {
    let day = days.entry(date_key.to_string()).or_default();
    if day.hourly_secs.len() < 24 {
        day.hourly_secs.resize(24, 0);
    }
    day.total_secs += secs;
    if hour < 24 {
        day.hourly_secs[hour] += secs;
    }
    if day.first_use_min.is_none() {
        day.first_use_min = Some(minute_of_day);
    }

    let entry = day.apps.entry(app_name.to_string()).or_insert_with(|| AppUsage {
        secs: 0,
        category: category.to_string(),
    });
    entry.secs += secs;
    entry.category = category.to_string();

    if let Some(site) = website {
        *day.websites.entry(site.to_string()).or_insert(0) += secs;
    }

    if last_app.as_deref() == Some(app_name) {
        *current_streak_secs += secs;
    } else {
        if last_app.is_some() {
            day.app_switches += 1;
        }
        *last_app = Some(app_name.to_string());
        *current_streak_secs = secs;
    }
    if *current_streak_secs > day.longest_focus_secs {
        day.longest_focus_secs = *current_streak_secs;
    }
}

fn local_now() -> (String, usize, u16, String) {
    let st: SYSTEMTIME = unsafe { GetLocalTime() };
    let today = format!("{:04}-{:02}-{:02}", st.wYear, st.wMonth, st.wDay);
    let yesterday = previous_date(st.wYear, st.wMonth, st.wDay);
    let min_of_day = st.wHour * 60 + st.wMinute;
    (today, st.wHour as usize, min_of_day, yesterday)
}

fn is_leap(y: u16) -> bool {
    (y % 4 == 0 && y % 100 != 0) || (y % 400 == 0)
}

fn days_in_month(y: u16, m: u16) -> u16 {
    match m {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 => if is_leap(y) { 29 } else { 28 },
        _ => 30,
    }
}

fn previous_date(y: u16, m: u16, d: u16) -> String {
    if d > 1 {
        format!("{:04}-{:02}-{:02}", y, m, d - 1)
    } else if m > 1 {
        let pm = m - 1;
        format!("{:04}-{:02}-{:02}", y, pm, days_in_month(y, pm))
    } else {
        format!("{:04}-12-31", y.saturating_sub(1))
    }
}

/// The day before a "YYYY-MM-DD" key.
fn previous_key(key: &str) -> String {
    let part = |r: std::ops::Range<usize>| key.get(r).and_then(|p| p.parse().ok()).unwrap_or(1);
    previous_date(part(0..4), part(5..7), part(8..10))
}

/// The seven calendar days ending today, oldest first; a day without use counts 0.
pub fn last_seven_days(days: &BTreeMap<String, DayRecord>, today_key: &str) -> Vec<WeekDayPoint> {
    let mut keys = vec![today_key.to_string()];
    while keys.len() < 7 {
        let before = previous_key(keys.last().unwrap());
        keys.push(before);
    }
    keys.into_iter()
        .rev()
        .map(|date| WeekDayPoint { total_secs: days.get(&date).map_or(0, |d| d.total_secs), date })
        .collect()
}

fn idle_ms() -> u64 {
    let mut info = LASTINPUTINFO {
        cbSize: std::mem::size_of::<LASTINPUTINFO>() as u32,
        dwTime: 0,
    };
    unsafe {
        if !GetLastInputInfo(&mut info).as_bool() {
            return 0;
        }
        let now = GetTickCount64();
        let last = info.dwTime as u64;
        // Handle 32-bit GetTickCount wrap-around cleanly via lower 32 bits.
        ((now as u32).wrapping_sub(last as u32)) as u64
    }
}

fn is_fullscreen_window(hwnd: HWND) -> bool {
    let mut win_rect = RECT::default();
    if unsafe { GetWindowRect(hwnd, &mut win_rect) }.is_err() {
        return false;
    }
    let mon = unsafe { MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST) };
    let mut mi = MONITORINFO {
        cbSize: std::mem::size_of::<MONITORINFO>() as u32,
        ..Default::default()
    };
    if !unsafe { GetMonitorInfoW(mon, &mut mi) }.as_bool() {
        return false;
    }
    win_rect.left <= mi.rcMonitor.left
        && win_rect.top <= mi.rcMonitor.top
        && win_rect.right >= mi.rcMonitor.right
        && win_rect.bottom >= mi.rcMonitor.bottom
}

struct ForegroundSample {
    exe_stem: String,
    title: String,
}

fn sample_foreground() -> Option<ForegroundSample> {
    let hwnd = unsafe { GetForegroundWindow() };
    if hwnd.0.is_null() {
        return None;
    }
    if idle_ms() >= IDLE_LIMIT_MS && !is_fullscreen_window(hwnd) {
        return None;
    }

    let mut pid: u32 = 0;
    unsafe { GetWindowThreadProcessId(hwnd, Some(&mut pid)) };
    if pid == 0 {
        return None;
    }

    let handle = unsafe { OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid) }.ok()?;
    let mut exe_buf = [0u16; 512];
    let mut len = exe_buf.len() as u32;
    let ok = unsafe {
        QueryFullProcessImageNameW(
            handle,
            PROCESS_NAME_WIN32,
            PWSTR(exe_buf.as_mut_ptr()),
            &mut len,
        )
    };
    let _ = unsafe { CloseHandle(handle) };
    if ok.is_err() || len == 0 {
        return None;
    }
    let exe_path = String::from_utf16_lossy(&exe_buf[..len as usize]);
    let exe_stem = Path::new(&exe_path)
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_string();
    if exe_stem.is_empty() {
        return None;
    }

    let mut class_buf = [0u16; 128];
    let class_len = unsafe { GetClassNameW(hwnd, &mut class_buf) };
    let class_name = String::from_utf16_lossy(&class_buf[..class_len.max(0) as usize]);

    let mut title_buf = [0u16; 512];
    let title_len = unsafe { GetWindowTextW(hwnd, &mut title_buf) };
    let title = String::from_utf16_lossy(&title_buf[..title_len.max(0) as usize]);

    if is_ignored_window(&exe_stem, &class_name, &title) {
        return None;
    }

    Some(ForegroundSample { exe_stem, title })
}

pub fn start(app: &AppHandle) {
    let app = app.clone();
    std::thread::Builder::new()
        .name("screentime".into())
        .spawn(move || loop {
            std::thread::sleep(Duration::from_secs(TICK_SECS));
            let Some(sample) = sample_foreground() else {
                continue;
            };
            let (date_key, hour, minute_of_day, _) = local_now();
            let app_name = friendly_app_name(&sample.exe_stem);
            let category = classify_app(&sample.exe_stem);
            let website = if is_browser(&sample.exe_stem) && tracks_websites() {
                extract_website(&sample.exe_stem, &sample.title)
            } else {
                None
            };

            let mut guard = crate::util::lock(state());
            let TrackerState {
                ref mut store,
                ref mut last_app,
                ref mut current_streak_secs,
                ref mut dirty_ticks,
            } = *guard;
            record_tick(
                &mut store.days,
                last_app,
                current_streak_secs,
                &date_key,
                hour,
                minute_of_day,
                &app_name,
                category,
                website.as_deref(),
                TICK_SECS,
            );
            prune_days(&mut store.days, RETENTION_DAYS);
            *dirty_ticks += 1;
            if *dirty_ticks >= 12 {
                *dirty_ticks = 0;
                save_store(&app, store);
            }
        })
        .ok();
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppStat {
    pub name: String,
    pub secs: u64,
    pub category: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SiteStat {
    pub name: String,
    pub secs: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WeekDayPoint {
    pub date: String,
    pub total_secs: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScreenTimeSnapshot {
    pub date: String,
    pub total_secs: u64,
    pub yesterday_secs: u64,
    pub hourly_secs: Vec<u64>,
    pub longest_focus_secs: u64,
    pub app_switches: u32,
    pub first_use_min: Option<u16>,
    pub top_apps: Vec<AppStat>,
    pub top_websites: Vec<SiteStat>,
    pub week: Vec<WeekDayPoint>,
    pub week_total_secs: u64,
}

#[tauri::command(async)]
pub fn screentime_snapshot(track_websites: bool) -> ScreenTimeSnapshot {
    let (today_key, _, _, yesterday_key) = local_now();
    let guard = crate::util::lock(state());
    let today = guard.store.days.get(&today_key).cloned().unwrap_or_default();
    let yesterday_secs = guard
        .store
        .days
        .get(&yesterday_key)
        .map(|d| d.total_secs)
        .unwrap_or(0);

    let mut top_apps: Vec<AppStat> = today
        .apps
        .iter()
        .map(|(name, u)| AppStat {
            name: name.clone(),
            secs: u.secs,
            category: u.category.clone(),
        })
        .collect();
    top_apps.sort_by(|a, b| b.secs.cmp(&a.secs));
    top_apps.truncate(12);

    let top_websites = if track_websites {
        let mut sites: Vec<SiteStat> = today
            .websites
            .iter()
            .map(|(name, &secs)| SiteStat {
                name: name.clone(),
                secs,
            })
            .collect();
        sites.sort_by(|a, b| b.secs.cmp(&a.secs));
        sites.truncate(12);
        sites
    } else {
        Vec::new()
    };

    let week = last_seven_days(&guard.store.days, &today_key);
    let week_total_secs = week.iter().map(|d| d.total_secs).sum();

    ScreenTimeSnapshot {
        date: today_key,
        total_secs: today.total_secs,
        yesterday_secs,
        hourly_secs: today.hourly_secs,
        longest_focus_secs: today.longest_focus_secs,
        app_switches: today.app_switches,
        first_use_min: today.first_use_min,
        top_apps,
        top_websites,
        week,
        week_total_secs,
    }
}

#[tauri::command(async)]
pub fn screentime_clear(app: AppHandle) -> Result<(), String> {
    let mut guard = crate::util::lock(state());
    guard.store = ScreenTimeStore::default();
    guard.last_app = None;
    guard.current_streak_secs = 0;
    guard.dirty_ticks = 0;
    save_store(&app, &guard.store);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn friendly_names_and_categories_map_correctly() {
        assert_eq!(friendly_app_name("code"), "VS Code");
        assert_eq!(friendly_app_name("msedge"), "Edge");
        assert_eq!(friendly_app_name("customApp"), "CustomApp");
        assert_eq!(classify_app("Code"), "work");
        assert_eq!(classify_app("chrome"), "browser");
        assert_eq!(classify_app("Discord"), "communication");
        assert_eq!(classify_app("Spotify"), "media");
        assert_eq!(classify_app("notepad"), "other");
    }

    #[test]
    fn website_extraction_keeps_the_site_never_the_page() {
        assert_eq!(extract_website("chrome", "Rust Book - YouTube - Google Chrome").as_deref(), Some("YouTube"));
        assert_eq!(extract_website("firefox", "Inbox (3) - me@mail.com - Gmail — Mozilla Firefox").as_deref(), Some("Gmail"));
        assert_eq!(extract_website("firefox", "Rust Docs — Mozilla Firefox"), None, "no site name, so nothing");
        assert_eq!(extract_website("firefox", "Bank — Mozilla Firefox Private Browsing"), None);
        assert_eq!(extract_website("msedge", "Bank - Login - [InPrivate] - Microsoft Edge"), None);
        assert_eq!(extract_website("chrome", "New Tab - Google Chrome"), None);
        assert_eq!(extract_website("code", "main.rs - Visual Studio Code"), None);
    }

    #[test]
    fn week_is_the_last_seven_calendar_days() {
        let mut days = BTreeMap::new();
        for (key, secs) in [("2026-11-10", 999), ("2026-11-25", 60), ("2026-12-01", 30)] {
            days.insert(key.to_string(), DayRecord { total_secs: secs, ..DayRecord::default() });
        }
        let week = last_seven_days(&days, "2026-12-01");
        let dates: Vec<&str> = week.iter().map(|d| d.date.as_str()).collect();
        assert_eq!(dates, ["2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01"]);
        assert_eq!(week.iter().map(|d| d.total_secs).sum::<u64>(), 90, "a day two weeks old stays out");
    }

    #[test]
    fn record_tick_tracks_streaks_switches_and_hours() {
        let mut days = BTreeMap::new();
        let mut last_app = None;
        let mut streak = 0;
        record_tick(&mut days, &mut last_app, &mut streak, "2026-11-30", 9, 545, "VS Code", "work", None, 5);
        record_tick(&mut days, &mut last_app, &mut streak, "2026-11-30", 9, 545, "VS Code", "work", None, 5);
        record_tick(&mut days, &mut last_app, &mut streak, "2026-11-30", 10, 600, "Chrome", "browser", Some("GitHub"), 5);

        let d = &days["2026-11-30"];
        assert_eq!(d.total_secs, 15);
        assert_eq!(d.hourly_secs[9], 10);
        assert_eq!(d.hourly_secs[10], 5);
        assert_eq!(d.first_use_min, Some(545));
        assert_eq!(d.longest_focus_secs, 10);
        assert_eq!(d.app_switches, 1);
        assert_eq!(d.websites["GitHub"], 5);
    }

    #[test]
    fn prune_days_keeps_latest_90() {
        let mut days = BTreeMap::new();
        for i in 0..95u32 {
            days.insert(format!("2026-01-{i:03}"), DayRecord::default());
        }
        prune_days(&mut days, 90);
        assert_eq!(days.len(), 90);
        assert!(!days.contains_key("2026-01-000"));
        assert!(days.contains_key("2026-01-094"));
    }
}
