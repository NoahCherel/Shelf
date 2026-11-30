//! Local files, Downloads, Storage volumes, and Show Desktop helpers.

use std::collections::{BTreeMap, HashSet};
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use sysinfo::Disks;
use windows::core::{w, HSTRING, PCWSTR};
use windows::Win32::UI::Input::KeyboardAndMouse::{
    SendInput, INPUT, INPUT_0, INPUT_KEYBOARD, KEYBDINPUT, KEYEVENTF_KEYUP, VIRTUAL_KEY, VK_D,
    VK_LWIN,
};
use windows::Win32::UI::Shell::ShellExecuteW;
use windows::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct DownloadEntry {
    pub name: String,
    pub path: String,
    pub size_bytes: u64,
    pub modified_ms: u64,
    pub is_dir: bool,
}

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct StorageVolume {
    pub mount: String,
    pub label: String,
    pub total_bytes: u64,
    pub available_bytes: u64,
    pub used_bytes: u64,
    pub used_pct: f64,
    pub full_in_days: Option<u32>,
}

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct FolderSize {
    pub name: String,
    pub path: String,
    pub size_bytes: u64,
    /// The count stopped early (too many files or too deep), so the real size is larger.
    pub partial: bool,
}

pub fn is_temp_download(name: &str) -> bool {
    let lower = name.to_ascii_lowercase();
    lower == "desktop.ini"
        || lower.starts_with('.')
        || lower.ends_with(".tmp")
        || lower.ends_with(".crdownload")
        || lower.ends_with(".part")
}

fn downloads_dir() -> Option<PathBuf> {
    std::env::var("USERPROFILE")
        .ok()
        .map(|p| PathBuf::from(p).join("Downloads"))
}

fn to_ms(t: SystemTime) -> u64 {
    t.duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

static KNOWN_PATHS: OnceLock<Mutex<HashSet<String>>> = OnceLock::new();

fn known_paths() -> &'static Mutex<HashSet<String>> {
    KNOWN_PATHS.get_or_init(Default::default)
}

pub fn remember_path(path: &str) {
    let mut set = crate::util::lock(known_paths());
    if set.len() > 2000 {
        set.clear();
    }
    set.insert(path.to_string());
}

pub fn is_safe_https_url(url: &str) -> bool {
    let t = url.trim();
    t.starts_with("https://") && !t.chars().any(|c| c.is_control() || c.is_whitespace())
}

pub fn is_allowed_local_path(trimmed: &str) -> bool {
    if trimmed.is_empty() || trimmed.starts_with(r"\\") {
        return false;
    }
    if crate::util::lock(known_paths()).contains(trimmed) {
        return true;
    }
    Path::new(trimmed).is_dir()
}

#[tauri::command(async)]
pub fn downloads_list(limit: Option<usize>) -> Vec<DownloadEntry> {
    let max = limit.unwrap_or(20).clamp(1, 50);
    let Some(dir) = downloads_dir() else {
        return Vec::new();
    };
    let Ok(entries) = std::fs::read_dir(&dir) else {
        return Vec::new();
    };
    let mut items: Vec<DownloadEntry> = entries
        .flatten()
        .filter_map(|e| {
            let name = e.file_name().to_string_lossy().into_owned();
            if is_temp_download(&name) {
                return None;
            }
            let meta = e.metadata().ok()?;
            let modified_ms = meta.modified().map(to_ms).unwrap_or(0);
            Some(DownloadEntry {
                name,
                path: e.path().to_string_lossy().into_owned(),
                size_bytes: meta.len(),
                modified_ms,
                is_dir: meta.is_dir(),
            })
        })
        .collect();
    items.sort_by(|a, b| b.modified_ms.cmp(&a.modified_ms));
    items.truncate(max);
    for item in &items {
        remember_path(&item.path);
    }
    items
}

#[tauri::command(async)]
pub fn open_local_path(path: String) -> Result<(), String> {
    crate::preview::guard()?;
    let trimmed = path.trim();
    if !is_allowed_local_path(trimmed) {
        return Err("path not allowed".into());
    }
    unsafe {
        ShellExecuteW(
            None,
            w!("open"),
            &HSTRING::from(trimmed),
            PCWSTR::null(),
            PCWSTR::null(),
            SW_SHOWNORMAL,
        );
    }
    Ok(())
}

#[tauri::command(async)]
pub fn open_https_url(url: String) -> Result<(), String> {
    crate::preview::guard()?;
    let trimmed = url.trim();
    if !is_safe_https_url(trimmed) {
        return Err("invalid https url".into());
    }
    unsafe {
        ShellExecuteW(
            None,
            w!("open"),
            &HSTRING::from(trimmed),
            PCWSTR::null(),
            PCWSTR::null(),
            SW_SHOWNORMAL,
        );
    }
    Ok(())
}

#[derive(Serialize, Deserialize, Default)]
struct StorageHistory {
    /// mount -> (day_epoch -> available_bytes)
    samples: BTreeMap<String, BTreeMap<u64, u64>>,
}

pub fn estimate_full_in_days(samples: &BTreeMap<u64, u64>, current_available: u64) -> Option<u32> {
    if samples.len() < 2 || current_available == 0 {
        return None;
    }
    let (&first_day, &first_avail) = samples.iter().next()?;
    let (&last_day, &last_avail) = samples.iter().next_back()?;
    let day_span = last_day.saturating_sub(first_day);
    if day_span == 0 || first_avail <= last_avail {
        return None;
    }
    let drop_per_day = (first_avail - last_avail) as f64 / day_span as f64;
    if drop_per_day < 10_000_000.0 {
        return None;
    }
    let days = (current_available as f64 / drop_per_day).ceil();
    if days.is_finite() && days >= 1.0 && days <= 3650.0 {
        Some(days as u32)
    } else {
        None
    }
}

#[tauri::command(async)]
pub fn storage_volumes() -> Vec<StorageVolume> {
    let disks = Disks::new_with_refreshed_list();
    let day_epoch = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() / 86_400)
        .unwrap_or(0);

    let mut history: StorageHistory = crate::store::load("storage-history")
        .and_then(|v| serde_json::from_value(v).ok())
        .unwrap_or_default();

    let mut volumes = Vec::new();
    for disk in disks.list() {
        let total = disk.total_space();
        if total == 0 {
            continue;
        }
        let available = disk.available_space();
        let used = total.saturating_sub(available);
        let used_pct = (used as f64 / total as f64) * 100.0;
        let mount = disk.mount_point().to_string_lossy().into_owned();
        let label = disk.name().to_string_lossy().trim().to_string();

        let map = history.samples.entry(mount.clone()).or_default();
        map.insert(day_epoch, available);
        while map.len() > 14 {
            if let Some(first) = map.keys().next().cloned() {
                map.remove(&first);
            } else {
                break;
            }
        }
        let full_in_days = estimate_full_in_days(map, available);

        volumes.push(StorageVolume {
            mount: mount.clone(),
            label: if label.is_empty() { mount } else { label },
            total_bytes: total,
            available_bytes: available,
            used_bytes: used,
            used_pct,
            full_in_days,
        });
    }

    if let Ok(val) = serde_json::to_value(&history) {
        let _ = crate::store::save("storage-history", &val);
    }

    volumes
}

/// Adds up the files under `path`, `depth` levels down and `budget` entries at most.
/// `cut` turns true when either limit left files uncounted.
fn dir_size_bounded(path: &Path, depth: usize, budget: &mut usize, cut: &mut bool) -> u64 {
    let Ok(entries) = std::fs::read_dir(path) else {
        return 0;
    };
    let mut sum = 0u64;
    for entry in entries.flatten() {
        if *budget == 0 {
            *cut = true;
            break;
        }
        *budget -= 1;
        let Ok(meta) = entry.metadata() else {
            continue;
        };
        if meta.is_file() {
            sum += meta.len();
        } else if meta.is_dir() {
            if depth > 1 {
                sum += dir_size_bounded(&entry.path(), depth - 1, budget, cut);
            } else {
                *cut = true;
            }
        }
    }
    sum
}

#[tauri::command(async)]
pub fn storage_top_folders(mount: String) -> Vec<FolderSize> {
    let root = PathBuf::from(&mount);
    let Ok(entries) = std::fs::read_dir(&root) else {
        return Vec::new();
    };
    let mut folders = Vec::new();
    for entry in entries.flatten() {
        let Ok(meta) = entry.metadata() else {
            continue;
        };
        if !meta.is_dir() {
            continue;
        }
        let name = entry.file_name().to_string_lossy().into_owned();
        if name.starts_with('$') || name.eq_ignore_ascii_case("System Volume Information") {
            continue;
        }
        let (mut budget, mut partial) = (3000usize, false);
        let size_bytes = dir_size_bounded(&entry.path(), 3, &mut budget, &mut partial);
        folders.push(FolderSize {
            name,
            path: entry.path().to_string_lossy().into_owned(),
            size_bytes,
            partial,
        });
    }
    folders.sort_by(|a, b| b.size_bytes.cmp(&a.size_bytes));
    folders.truncate(8);
    for f in &folders {
        remember_path(&f.path);
    }
    folders
}

fn key_input(vk: VIRTUAL_KEY, up: bool) -> INPUT {
    INPUT {
        r#type: INPUT_KEYBOARD,
        Anonymous: INPUT_0 {
            ki: KEYBDINPUT {
                wVk: vk,
                wScan: 0,
                dwFlags: if up { KEYEVENTF_KEYUP } else { Default::default() },
                time: 0,
                dwExtraInfo: 0,
            },
        },
    }
}

#[tauri::command(async)]
pub fn show_desktop() -> Result<(), String> {
    crate::preview::guard()?;
    let inputs = [
        key_input(VK_LWIN, false),
        key_input(VK_D, false),
        key_input(VK_D, true),
        key_input(VK_LWIN, true),
    ];
    unsafe { SendInput(&inputs, std::mem::size_of::<INPUT>() as i32) };
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn temp_downloads_are_filtered() {
        assert!(is_temp_download("desktop.ini"));
        assert!(is_temp_download("file.crdownload"));
        assert!(is_temp_download("installer.part"));
        assert!(!is_temp_download("report.pdf"));
    }

    #[test]
    fn full_in_days_estimates_when_shrinking() {
        let mut samples = BTreeMap::new();
        samples.insert(10, 100_000_000_000);
        samples.insert(12, 80_000_000_000); // -10 GB / day
        assert_eq!(estimate_full_in_days(&samples, 80_000_000_000), Some(8));
    }

    #[test]
    fn validates_https_urls_and_local_paths() {
        assert!(is_safe_https_url("https://mail.google.com/mail/u/0/#inbox/1"));
        assert!(!is_safe_https_url("http://example.com"));
        assert!(!is_safe_https_url("https://example.com/a b"));
        assert!(!is_allowed_local_path(""));
        assert!(!is_allowed_local_path(r"\\server\share\evil.exe"));
        assert!(!is_allowed_local_path(r"C:\Windows\System32\cmd.exe"));
        remember_path(r"C:\Users\demo\Downloads\report.pdf");
        assert!(is_allowed_local_path(r"C:\Users\demo\Downloads\report.pdf"));
    }

    #[test]
    fn folder_size_says_when_it_stopped_early() {
        let root = std::env::temp_dir().join(format!("shelf-size-test-{}", std::process::id()));
        let deep = root.join("a").join("b").join("c");
        std::fs::create_dir_all(&deep).unwrap();
        std::fs::write(root.join("top.bin"), [0u8; 10]).unwrap();
        std::fs::write(deep.join("deep.bin"), [0u8; 10]).unwrap();
        let (mut budget, mut cut) = (100, false);
        assert_eq!(dir_size_bounded(&root, 2, &mut budget, &mut cut), 10);
        assert!(cut, "a folder below the depth limit was skipped");
        let (mut budget, mut cut) = (100, false);
        assert_eq!(dir_size_bounded(&root, 4, &mut budget, &mut cut), 20);
        assert!(!cut);
        let _ = std::fs::remove_dir_all(&root);
    }

    #[test]
    fn full_in_days_returns_none_when_stable_or_growing() {
        let mut samples = BTreeMap::new();
        samples.insert(10, 80_000_000_000);
        samples.insert(12, 90_000_000_000);
        assert_eq!(estimate_full_in_days(&samples, 90_000_000_000), None);
    }
}
