//! Screen/window/region capture, recent screenshots listing, and Windows OCR.

use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::Mutex;
use std::time::UNIX_EPOCH;

use serde::Serialize;
use windows::core::{w, PCWSTR};
use windows::Win32::Foundation::{HWND, RECT};
use windows::Win32::Graphics::Gdi::{
    BitBlt, CreateCompatibleBitmap, CreateCompatibleDC, DeleteDC, DeleteObject, GetDC, GetDIBits,
    ReleaseDC, SelectObject, BITMAPINFO, BITMAPINFOHEADER, BI_RGB, DIB_RGB_COLORS, SRCCOPY,
};
use windows::Win32::System::SystemInformation::GetLocalTime;
use windows::Win32::UI::Shell::ShellExecuteW;
use windows::Win32::UI::WindowsAndMessaging::{
    GetClassNameW, GetForegroundWindow, GetSystemMetrics, GetWindow, GetWindowRect,
    GetWindowThreadProcessId, IsWindowVisible, GW_HWNDNEXT, SM_CXVIRTUALSCREEN, SM_CYVIRTUALSCREEN,
    SM_XVIRTUALSCREEN, SM_YVIRTUALSCREEN, SW_SHOWNORMAL,
};

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct ScreenshotEntry {
    pub name: String,
    pub path: String,
    pub modified_ms: u64,
    pub data_url: String,
}

pub fn is_image_file(path: &Path) -> bool {
    matches!(
        path.extension()
            .and_then(|e| e.to_str())
            .map(|e| e.to_ascii_lowercase())
            .as_deref(),
        Some("png" | "jpg" | "jpeg" | "webp")
    )
}

pub fn bgra_to_rgba(buf: &mut [u8]) {
    for px in buf.chunks_exact_mut(4) {
        px.swap(0, 2);
        px[3] = 255;
    }
}

fn screenshot_dirs() -> Vec<PathBuf> {
    let mut dirs = Vec::new();
    if let Ok(profile) = std::env::var("USERPROFILE") {
        let base = PathBuf::from(profile);
        dirs.push(base.join("Pictures").join("Screenshots"));
        dirs.push(base.join("OneDrive").join("Pictures").join("Screenshots"));
    }
    dirs
}

fn ensure_screenshots_dir() -> Result<PathBuf, String> {
    let dir = screenshot_dirs()
        .into_iter()
        .next()
        .ok_or("USERPROFILE not set")?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

fn capture_rect_png(x: i32, y: i32, w: i32, h: i32, out_path: &Path) -> Result<(), String> {
    if w <= 0 || h <= 0 {
        return Err("invalid capture bounds".into());
    }
    unsafe {
        let screen_dc = GetDC(None);
        let mem_dc = CreateCompatibleDC(Some(screen_dc));
        let bmp = CreateCompatibleBitmap(screen_dc, w, h);
        let old = SelectObject(mem_dc, bmp.into());
        let ok = BitBlt(mem_dc, 0, 0, w, h, Some(screen_dc), x, y, SRCCOPY).is_ok();

        let mut bi = BITMAPINFO {
            bmiHeader: BITMAPINFOHEADER {
                biSize: std::mem::size_of::<BITMAPINFOHEADER>() as u32,
                biWidth: w,
                biHeight: -h, // top-down
                biPlanes: 1,
                biBitCount: 32,
                biCompression: BI_RGB.0,
                ..Default::default()
            },
            ..Default::default()
        };
        let mut pixels = vec![0u8; (w as usize) * (h as usize) * 4];
        let lines = if ok {
            GetDIBits(
                mem_dc,
                bmp,
                0,
                h as u32,
                Some(pixels.as_mut_ptr() as *mut _),
                &mut bi,
                DIB_RGB_COLORS,
            )
        } else {
            0
        };

        SelectObject(mem_dc, old);
        let _ = DeleteObject(bmp.into());
        let _ = DeleteDC(mem_dc);
        ReleaseDC(None, screen_dc);

        if lines == 0 {
            return Err("BitBlt/GetDIBits failed".into());
        }

        bgra_to_rgba(&mut pixels);
        let file = std::fs::File::create(out_path).map_err(|e| e.to_string())?;
        let mut encoder = png::Encoder::new(file, w as u32, h as u32);
        encoder.set_color(png::ColorType::Rgba);
        encoder.set_depth(png::BitDepth::Eight);
        let mut writer = encoder.write_header().map_err(|e| e.to_string())?;
        writer
            .write_image_data(&pixels)
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

fn find_target_window() -> Option<(HWND, RECT)> {
    let self_pid = std::process::id();
    let mut hwnd = unsafe { GetForegroundWindow() };
    for _ in 0..64 {
        if hwnd.0.is_null() {
            break;
        }
        let mut pid: u32 = 0;
        unsafe { GetWindowThreadProcessId(hwnd, Some(&mut pid)) };
        let visible = unsafe { IsWindowVisible(hwnd).as_bool() };
        if visible && pid != 0 && pid != self_pid {
            let mut cls_buf = [0u16; 64];
            let cls_len = unsafe { GetClassNameW(hwnd, &mut cls_buf) };
            let cls = String::from_utf16_lossy(&cls_buf[..cls_len.max(0) as usize]);
            if !matches!(cls.as_str(), "Progman" | "WorkerW" | "Shell_TrayWnd") {
                let mut r = RECT::default();
                if unsafe { GetWindowRect(hwnd, &mut r) }.is_ok()
                    && (r.right - r.left) > 10
                    && (r.bottom - r.top) > 10
                {
                    return Some((hwnd, r));
                }
            }
        }
        hwnd = unsafe { GetWindow(hwnd, GW_HWNDNEXT).unwrap_or_default() };
    }
    None
}

#[tauri::command(async)]
pub fn screenshot_capture(mode: String) -> Result<String, String> {
    crate::preview::guard()?;
    if mode == "region" {
        unsafe {
            ShellExecuteW(
                None,
                w!("open"),
                w!("ms-screenclip:"),
                PCWSTR::null(),
                PCWSTR::null(),
                SW_SHOWNORMAL,
            );
        }
        return Ok(String::new());
    }

    let dir = ensure_screenshots_dir()?;
    let st = unsafe { GetLocalTime() };
    let fname = format!(
        "Shelf-{:04}{:02}{:02}-{:02}{:02}{:02}.png",
        st.wYear, st.wMonth, st.wDay, st.wHour, st.wMinute, st.wSecond
    );
    let out = dir.join(fname);

    if mode == "window" {
        if let Some((_hwnd, r)) = find_target_window() {
            let w = r.right - r.left;
            let h = r.bottom - r.top;
            capture_rect_png(r.left, r.top, w, h, &out)?;
            let out_str = out.to_string_lossy().into_owned();
            crate::system::files::remember_path(&out_str);
            return Ok(out_str);
        }
    }

    let x = unsafe { GetSystemMetrics(SM_XVIRTUALSCREEN) };
    let y = unsafe { GetSystemMetrics(SM_YVIRTUALSCREEN) };
    let w = unsafe { GetSystemMetrics(SM_CXVIRTUALSCREEN) };
    let h = unsafe { GetSystemMetrics(SM_CYVIRTUALSCREEN) };
    capture_rect_png(x, y, w, h, &out)?;
    let out_str = out.to_string_lossy().into_owned();
    crate::system::files::remember_path(&out_str);
    Ok(out_str)
}

#[tauri::command(async)]
pub fn screenshots_recent(limit: Option<usize>) -> Vec<ScreenshotEntry> {
    let max = limit.unwrap_or(9).clamp(1, 20);
    let mut found: Vec<(u64, PathBuf)> = Vec::new();
    for dir in screenshot_dirs() {
        let Ok(entries) = std::fs::read_dir(&dir) else {
            continue;
        };
        for entry in entries.flatten() {
            let path = entry.path();
            if !path.is_file() || !is_image_file(&path) {
                continue;
            }
            let modified_ms = entry
                .metadata()
                .and_then(|m| m.modified())
                .ok()
                .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                .map(|d| d.as_millis() as u64)
                .unwrap_or(0);
            found.push((modified_ms, path));
        }
    }
    found.sort_by(|a, b| b.0.cmp(&a.0));
    found.truncate(max);

    // Thumbnails are made once per file version: the widget asks every 15 s.
    static THUMBS: Mutex<Vec<(PathBuf, u64, String)>> = Mutex::new(Vec::new());
    let mut cache = crate::util::lock(&THUMBS);
    let entries: Vec<ScreenshotEntry> = found
        .into_iter()
        .filter_map(|(modified_ms, path)| {
            let cached = cache.iter().find(|(p, m, _)| *p == path && *m == modified_ms).map(|(_, _, d)| d.clone());
            let data_url = cached.or_else(|| thumbnail_of(&path))?;
            let name = path
                .file_name()
                .and_then(|s| s.to_str())
                .unwrap_or("screenshot.png")
                .to_string();
            let path_str = path.to_string_lossy().into_owned();
            crate::system::files::remember_path(&path_str);
            Some(ScreenshotEntry {
                name,
                path: path_str,
                modified_ms,
                data_url,
            })
        })
        .collect();
    *cache = entries.iter().map(|e| (PathBuf::from(&e.path), e.modified_ms, e.data_url.clone())).collect();
    entries
}

/// A small copy of the screenshot for the widget; the file itself is opened by its path.
fn thumbnail_of(path: &Path) -> Option<String> {
    use windows::Storage::Streams::{DataWriter, InMemoryRandomAccessStream};
    let bytes = std::fs::read(path).ok().filter(|b| b.len() <= 32 * 1024 * 1024)?;
    unsafe {
        let _ = windows::Win32::System::WinRT::RoInitialize(windows::Win32::System::WinRT::RO_INIT_MULTITHREADED);
    }
    let stream = InMemoryRandomAccessStream::new().ok()?;
    let writer = DataWriter::CreateDataWriter(&stream).ok()?;
    writer.WriteBytes(&bytes).ok()?;
    writer.StoreAsync().ok()?.get().ok()?;
    writer.DetachStream().ok()?;
    stream.Seek(0).ok()?;
    crate::system::media::thumbnail_png(&windows::core::Interface::cast(&stream).ok()?, 320)
}

#[tauri::command(async)]
pub fn screenshot_ocr(path: String) -> Result<String, String> {
    crate::preview::guard()?;
    let p = PathBuf::from(path.trim());
    if !p.is_file() || !is_image_file(&p) {
        return Err("Screenshot image file not found".into());
    }
    let canon = std::fs::canonicalize(&p).map_err(|e| e.to_string())?;
    let canon_str = canon.to_string_lossy().trim_start_matches(r"\\?\").to_string();
    let script = "\
        $ErrorActionPreference='Stop'; \
        Add-Type -AssemblyName System.Runtime.WindowsRuntime; \
        $null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]; \
        $null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics,ContentType=WindowsRuntime]; \
        $null=[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]; \
        $asTask=([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]; \
        function Await($op,$t){$asTask.MakeGenericMethod($t).Invoke($null,@($op)).GetAwaiter().GetResult()}; \
        $file=Await([Windows.Storage.StorageFile]::GetFileFromPathAsync($env:SHELF_OCR_PATH)) ([Windows.Storage.StorageFile]); \
        $stream=Await($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream]); \
        $decoder=Await([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder]); \
        $bmp=Await($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap]); \
        $engine=[Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages(); \
        if(-not $engine){ throw 'Windows OCR language pack unavailable' }; \
        $res=Await($engine.RecognizeAsync($bmp)) ([Windows.Media.Ocr.OcrResult]); \
        $res.Text";

    #[cfg(target_os = "windows")]
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;

    let output = Command::new("powershell")
        .args(["-NoProfile", "-NonInteractive", "-Command", script])
        .env("SHELF_OCR_PATH", &canon_str)
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .map_err(|e| e.to_string())?;

    if !output.status.success() {
        let err = String::from_utf8_lossy(&output.stderr).trim().to_string();
        return Err(if err.is_empty() {
            "OCR failed".into()
        } else {
            err
        });
    }
    Ok(String::from_utf8_lossy(&output.stdout).trim().to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn converts_bgra_to_rgba_and_checks_extensions() {
        let mut px = [10u8, 20, 30, 0];
        bgra_to_rgba(&mut px);
        assert_eq!(px, [30, 20, 10, 255]);
        assert!(is_image_file(Path::new("shot.PNG")));
        assert!(!is_image_file(Path::new("notes.txt")));
    }
}
