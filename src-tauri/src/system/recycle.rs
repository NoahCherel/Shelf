//! Windows Recycle Bin status, listing, empty, open, and send-to-bin.

use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};

use serde::Serialize;
use sysinfo::Disks;
use windows::core::{w, PCWSTR};
use windows::Win32::UI::Shell::{
    SHEmptyRecycleBinW, SHFileOperationW, SHQueryRecycleBinW, ShellExecuteW, FOF_ALLOWUNDO,
    FOF_NOCONFIRMATION, FOF_SILENT, FOF_WANTNUKEWARNING, FO_DELETE, SHERB_NOCONFIRMATION, SHERB_NOPROGRESSUI,
    SHERB_NOSOUND, SHFILEOPSTRUCTW, SHQUERYRBINFO,
};
use windows::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct RecycleItem {
    pub name: String,
    pub original_path: String,
    pub size_bytes: u64,
    pub deleted_ms: u64,
}

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct RecycleStatus {
    pub count: u64,
    pub size_bytes: u64,
    pub items: Vec<RecycleItem>,
}

/// Parses Windows 10/11 `$I` metadata file bytes (version 2 format).
pub fn parse_recycle_metadata(bytes: &[u8]) -> Option<RecycleItem> {
    if bytes.len() < 28 {
        return None;
    }
    let version = u64::from_le_bytes(bytes[0..8].try_into().ok()?);
    let size_bytes = u64::from_le_bytes(bytes[8..16].try_into().ok()?);
    let filetime = u64::from_le_bytes(bytes[16..24].try_into().ok()?);
    // Convert Windows FILETIME (100ns since 1601-01-01) to Unix ms.
    let deleted_ms = filetime
        .saturating_sub(116_444_736_000_000_000)
        / 10_000;

    let name_bytes = if version >= 2 {
        if bytes.len() < 28 {
            return None;
        }
        let char_len = u32::from_le_bytes(bytes[24..28].try_into().ok()?) as usize;
        let end = (28 + char_len * 2).min(bytes.len());
        &bytes[28..end]
    } else {
        &bytes[24..]
    };

    let u16s: Vec<u16> = name_bytes
        .chunks_exact(2)
        .map(|c| u16::from_le_bytes([c[0], c[1]]))
        .take_while(|&w| w != 0)
        .collect();
    let original_path = String::from_utf16_lossy(&u16s);
    if original_path.is_empty() {
        return None;
    }
    let name = PathBuf::from(&original_path)
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or(&original_path)
        .to_string();

    Some(RecycleItem {
        name,
        original_path,
        size_bytes,
        deleted_ms,
    })
}

static RECYCLE_HOVER: AtomicBool = AtomicBool::new(false);

#[tauri::command]
pub fn recycle_drag_hover(over: bool) {
    RECYCLE_HOVER.store(over, Ordering::SeqCst);
}

pub fn take_recycle_hover() -> bool {
    RECYCLE_HOVER.swap(false, Ordering::SeqCst)
}

fn read_recycle_items(limit: usize) -> Vec<RecycleItem> {
    let mut items = Vec::new();
    let disks = Disks::new_with_refreshed_list();
    for disk in disks.list() {
        let root = disk.mount_point().join("$Recycle.Bin");
        let Ok(sids) = std::fs::read_dir(&root) else {
            continue;
        };
        for sid in sids.flatten() {
            let Ok(entries) = std::fs::read_dir(sid.path()) else {
                continue;
            };
            for entry in entries.flatten() {
                let fname = entry.file_name().to_string_lossy().into_owned();
                if !fname.starts_with("$I") {
                    continue;
                }
                if let Ok(bytes) = std::fs::read(entry.path()) {
                    if let Some(item) = parse_recycle_metadata(&bytes) {
                        items.push(item);
                    }
                }
            }
        }
    }
    items.sort_by(|a, b| b.deleted_ms.cmp(&a.deleted_ms));
    items.truncate(limit);
    items
}

#[tauri::command(async)]
pub fn recycle_info() -> RecycleStatus {
    let mut info = SHQUERYRBINFO {
        cbSize: std::mem::size_of::<SHQUERYRBINFO>() as u32,
        ..Default::default()
    };
    let ok = unsafe { SHQueryRecycleBinW(PCWSTR::null(), &mut info) }.is_ok();
    let (count, size_bytes) = if ok {
        (info.i64NumItems.max(0) as u64, info.i64Size.max(0) as u64)
    } else {
        (0, 0)
    };
    let items = if count > 0 {
        read_recycle_items(20)
    } else {
        Vec::new()
    };
    RecycleStatus {
        count,
        size_bytes,
        items,
    }
}

#[tauri::command(async)]
pub fn recycle_empty() -> Result<(), String> {
    crate::preview::guard()?;
    let flags = SHERB_NOCONFIRMATION | SHERB_NOPROGRESSUI | SHERB_NOSOUND;
    unsafe { SHEmptyRecycleBinW(None, PCWSTR::null(), flags) }.map_err(|e| e.to_string())
}

#[tauri::command(async)]
pub fn recycle_open() -> Result<(), String> {
    crate::preview::guard()?;
    unsafe {
        ShellExecuteW(
            None,
            w!("open"),
            w!("shell:RecycleBinFolder"),
            PCWSTR::null(),
            PCWSTR::null(),
            SW_SHOWNORMAL,
        );
    }
    Ok(())
}

#[tauri::command(async)]
pub fn recycle_delete_paths(paths: Vec<String>) -> Result<(), String> {
    crate::preview::guard()?;
    let valid: Vec<String> = paths
        .into_iter()
        .map(|p| p.trim().to_string())
        .filter(|p| !p.is_empty())
        .collect();
    if valid.is_empty() {
        return Ok(());
    }
    let mut wide: Vec<u16> = Vec::new();
    for p in &valid {
        wide.extend(p.encode_utf16());
        wide.push(0);
    }
    wide.push(0);

    let mut op = SHFILEOPSTRUCTW {
        hwnd: Default::default(),
        wFunc: FO_DELETE,
        pFrom: PCWSTR(wide.as_ptr()),
        pTo: PCWSTR::null(),
        // WANTNUKEWARNING: a file the bin can't take (USB, network, too big) asks first instead of vanishing.
        fFlags: (FOF_ALLOWUNDO | FOF_NOCONFIRMATION | FOF_SILENT | FOF_WANTNUKEWARNING).0 as u16,
        fAnyOperationsAborted: false.into(),
        hNameMappings: std::ptr::null_mut(),
        lpszProgressTitle: PCWSTR::null(),
    };
    let code = unsafe { SHFileOperationW(&mut op) };
    if code == 0 {
        Ok(())
    } else {
        Err(format!("SHFileOperationW failed with code {code}"))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_v2_recycle_metadata() {
        let mut buf = Vec::new();
        buf.extend_from_slice(&2u64.to_le_bytes());
        buf.extend_from_slice(&4096u64.to_le_bytes());
        // Unix 1_700_000_000_000 ms -> FILETIME
        let ft = (1_700_000_000_000u64 * 10_000) + 116_444_736_000_000_000;
        buf.extend_from_slice(&ft.to_le_bytes());
        let path: Vec<u16> = "C:\\Users\\demo\\old.txt\0".encode_utf16().collect();
        buf.extend_from_slice(&(path.len() as u32).to_le_bytes());
        for w in path {
            buf.extend_from_slice(&w.to_le_bytes());
        }
        let item = parse_recycle_metadata(&buf).expect("valid v2 metadata");
        assert_eq!(item.name, "old.txt");
        assert_eq!(item.size_bytes, 4096);
        assert_eq!(item.deleted_ms, 1_700_000_000_000);
    }
}
