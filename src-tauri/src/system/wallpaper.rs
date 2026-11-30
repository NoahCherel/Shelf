//! Desktop wallpaper inspection and setter via SystemParametersInfoW.

use std::path::{Path, PathBuf};

use base64::Engine;
use serde::Serialize;
use windows::Win32::UI::WindowsAndMessaging::{
    SystemParametersInfoW, SPIF_SENDCHANGE, SPIF_UPDATEINIFILE, SPI_GETDESKWALLPAPER,
    SPI_SETDESKWALLPAPER,
};

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct WallpaperInfo {
    pub path: String,
    pub data_url: String,
}

pub fn is_allowed_wallpaper_url(url: &str) -> bool {
    url.starts_with("https://")
}

/// The image type from its first bytes; None for anything else, such as an error page.
pub fn detect_image_ext(bytes: &[u8]) -> Option<&'static str> {
    if bytes.starts_with(b"\x89PNG\r\n\x1a\n") {
        Some("png")
    } else if bytes.starts_with(b"BM") {
        Some("bmp")
    } else if bytes.starts_with(b"\xff\xd8\xff") {
        Some("jpg")
    } else {
        None
    }
}

const MAX_WALLPAPER_BYTES: usize = 40 * 1024 * 1024;

fn mime_for(path: &Path) -> &'static str {
    match path
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.to_ascii_lowercase())
        .as_deref()
    {
        Some("png") => "image/png",
        Some("webp") => "image/webp",
        Some("bmp") => "image/bmp",
        _ => "image/jpeg",
    }
}

#[tauri::command(async)]
pub fn wallpaper_current() -> Option<WallpaperInfo> {
    let mut buf = [0u16; 520];
    let ok = unsafe {
        SystemParametersInfoW(
            SPI_GETDESKWALLPAPER,
            buf.len() as u32,
            Some(buf.as_mut_ptr() as *mut _),
            Default::default(),
        )
    }
    .is_ok();
    if !ok {
        return None;
    }
    let len = buf.iter().position(|&c| c == 0).unwrap_or(buf.len());
    let path_str = String::from_utf16_lossy(&buf[..len]);
    if path_str.is_empty() {
        return None;
    }
    let path = PathBuf::from(&path_str);
    let bytes = std::fs::read(&path).ok()?;
    if bytes.len() > 8 * 1024 * 1024 {
        return Some(WallpaperInfo {
            path: path_str,
            data_url: String::new(),
        });
    }
    let b64 = base64::engine::general_purpose::STANDARD.encode(bytes);
    let mime = mime_for(&path);
    Some(WallpaperInfo {
        path: path_str,
        data_url: format!("data:{mime};base64,{b64}"),
    })
}

#[tauri::command]
pub async fn wallpaper_set_url(url: String) -> Result<String, String> {
    crate::preview::guard()?;
    if !is_allowed_wallpaper_url(&url) {
        return Err("Only HTTPS wallpaper URLs are allowed".into());
    }
    let bytes = crate::net::client()
        .get(&url)
        .send()
        .await
        .and_then(|r| r.error_for_status())
        .map_err(|e| e.to_string())?
        .bytes()
        .await
        .map_err(|e| e.to_string())?;
    if bytes.len() > MAX_WALLPAPER_BYTES {
        return Err("That image is too large for a wallpaper.".into());
    }
    let ext = detect_image_ext(&bytes).ok_or("That link isn't a PNG, JPEG or BMP image.")?;

    let dir = crate::store::app_dir().join("wallpapers");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let out = dir.join(format!("current.{ext}"));
    std::fs::write(&out, &bytes).map_err(|e| e.to_string())?;

    let out_str = out.to_string_lossy().into_owned();
    let wide: Vec<u16> = out_str.encode_utf16().chain(std::iter::once(0)).collect();
    unsafe {
        SystemParametersInfoW(
            SPI_SETDESKWALLPAPER,
            0,
            Some(wide.as_ptr() as *mut _),
            SPIF_UPDATEINIFILE | SPIF_SENDCHANGE,
        )
    }
    .map_err(|e| e.to_string())?;
    Ok(out_str)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_https_wallpaper_urls() {
        assert!(is_allowed_wallpaper_url("https://images.unsplash.com/photo-1.jpg"));
        assert!(!is_allowed_wallpaper_url("http://example.com/a.jpg"));
        assert!(!is_allowed_wallpaper_url("file:///c:/a.jpg"));
        assert_eq!(detect_image_ext(b"\x89PNG\r\n\x1a\n"), Some("png"));
        assert_eq!(detect_image_ext(b"BM123"), Some("bmp"));
        assert_eq!(detect_image_ext(b"\xff\xd8\xff"), Some("jpg"));
        assert_eq!(detect_image_ext(b"<!DOCTYPE html>"), None, "an error page is never set as the wallpaper");
    }
}
