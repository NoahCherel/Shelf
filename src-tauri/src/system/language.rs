//! Active keyboard layout reading and switching for the Language widget.

use serde::Serialize;
use windows::Win32::Foundation::{LPARAM, WPARAM};
use windows::Win32::Globalization::{GetLocaleInfoW, LOCALE_SISO639LANGNAME2, LOCALE_SLOCALIZEDDISPLAYNAME};
use windows::Win32::UI::Input::KeyboardAndMouse::{GetKeyboardLayout, GetKeyboardLayoutList, HKL};
use windows::Win32::UI::WindowsAndMessaging::{GetForegroundWindow, GetWindowThreadProcessId, PostMessageW, WM_INPUTLANGCHANGEREQUEST};

#[derive(Serialize, Clone, Debug)]
pub struct KeyboardLayout {
    pub hkl: String,
    pub code: String,
    pub name: String,
    pub active: bool,
}

pub fn lang_id_from_hkl(raw: isize) -> u32 {
    (raw as usize & 0xFFFF) as u32
}

pub fn format_hkl(raw: isize) -> String {
    format!("0x{:08X}", raw as usize)
}

pub fn parse_hkl(text: &str) -> Option<isize> {
    let trimmed = text.trim().strip_prefix("0x").or_else(|| text.trim().strip_prefix("0X"))?;
    usize::from_str_radix(trimmed, 16).ok().map(|v| v as isize)
}

fn locale_info(lcid: u32, lctype: u32) -> Option<String> {
    let mut buf = [0u16; 128];
    let len = unsafe { GetLocaleInfoW(lcid, lctype, Some(&mut buf)) };
    if len <= 1 {
        return None;
    }
    Some(String::from_utf16_lossy(&buf[..(len as usize - 1)]))
}

fn describe_hkl(hkl: HKL, active_raw: isize) -> KeyboardLayout {
    let raw = hkl.0 as isize;
    let lcid = lang_id_from_hkl(raw);
    let code = locale_info(lcid, LOCALE_SISO639LANGNAME2)
        .unwrap_or_else(|| "ENG".to_string())
        .to_uppercase();
    let name = locale_info(lcid, LOCALE_SLOCALIZEDDISPLAYNAME).unwrap_or_else(|| code.clone());
    KeyboardLayout {
        hkl: format_hkl(raw),
        code,
        name,
        active: raw == active_raw,
    }
}

#[tauri::command(async)]
pub fn language_state() -> Vec<KeyboardLayout> {
    unsafe {
        let fg = GetForegroundWindow();
        let tid = GetWindowThreadProcessId(fg, None);
        let active = GetKeyboardLayout(tid).0 as isize;

        let count = GetKeyboardLayoutList(None);
        if count <= 0 {
            return vec![describe_hkl(HKL(active as *mut _), active)];
        }
        let mut list = vec![HKL::default(); count as usize];
        let written = GetKeyboardLayoutList(Some(&mut list));
        let mut out = Vec::new();
        for hkl in list.into_iter().take(written.max(0) as usize) {
            let entry = describe_hkl(hkl, active);
            if !out.iter().any(|e: &KeyboardLayout| e.hkl == entry.hkl) {
                out.push(entry);
            }
        }
        if !out.iter().any(|e| e.active) && !out.is_empty() {
            out[0].active = true;
        }
        out
    }
}

#[tauri::command(async)]
pub fn language_switch(hkl: Option<String>) -> Result<(), String> {
    crate::preview::guard()?;
    let layouts = language_state();
    let target_raw = if let Some(ref wanted) = hkl {
        parse_hkl(wanted).ok_or_else(|| "invalid keyboard layout".to_string())?
    } else if layouts.len() > 1 {
        let idx = layouts.iter().position(|l| l.active).unwrap_or(0);
        let next = &layouts[(idx + 1) % layouts.len()];
        parse_hkl(&next.hkl).ok_or_else(|| "invalid keyboard layout".to_string())?
    } else {
        return Ok(());
    };

    unsafe {
        let fg = GetForegroundWindow();
        if !fg.0.is_null() {
            let _ = PostMessageW(Some(fg), WM_INPUTLANGCHANGEREQUEST, WPARAM(0), LPARAM(target_raw));
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hkl_round_trips_and_extracts_low_lang_id() {
        let raw = 0x040C_040Cisize;
        assert_eq!(lang_id_from_hkl(raw), 0x040C);
        let formatted = format_hkl(raw);
        assert_eq!(parse_hkl(&formatted), Some(raw));
        assert_eq!(parse_hkl("bad"), None);
    }
}
