//! Reads and toggles Windows' light/dark app and system theme.

use std::ffi::c_void;

use windows::core::w;
use windows::Win32::Foundation::{LPARAM, WPARAM};
use windows::Win32::System::Registry::{RegGetValueW, RegSetKeyValueW, HKEY_CURRENT_USER, REG_DWORD, RRF_RT_REG_DWORD};
use windows::Win32::UI::WindowsAndMessaging::{SendMessageTimeoutW, HWND_BROADCAST, SMTO_ABORTIFHUNG, WM_SETTINGCHANGE};

const PERSONALIZE_KEY: windows::core::PCWSTR = w!("Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize");

pub fn light_dword(dark: bool) -> u32 {
    u32::from(!dark)
}

pub fn is_dark_dword(val: u32) -> bool {
    val == 0
}

#[tauri::command(async)]
pub fn windows_theme_get() -> bool {
    unsafe {
        let mut val = 0u32;
        let mut size = std::mem::size_of::<u32>() as u32;
        let ok = RegGetValueW(
            HKEY_CURRENT_USER,
            PERSONALIZE_KEY,
            w!("AppsUseLightTheme"),
            RRF_RT_REG_DWORD,
            None,
            Some(&mut val as *mut u32 as *mut c_void),
            Some(&mut size),
        )
        .is_ok();
        if ok { is_dark_dword(val) } else { true }
    }
}

#[tauri::command(async)]
pub fn windows_theme_set(dark: bool) -> Result<bool, String> {
    crate::preview::guard()?;
    let val = light_dword(dark);
    let bytes = val.to_le_bytes();
    unsafe {
        for name in [w!("AppsUseLightTheme"), w!("SystemUsesLightTheme")] {
            let status = RegSetKeyValueW(
                HKEY_CURRENT_USER,
                PERSONALIZE_KEY,
                name,
                REG_DWORD.0,
                Some(bytes.as_ptr() as *const c_void),
                bytes.len() as u32,
            );
            if status.is_err() {
                return Err("Windows couldn't change the theme.".into());
            }
        }
        let param = w!("ImmersiveColorSet");
        let _ = SendMessageTimeoutW(
            HWND_BROADCAST,
            WM_SETTINGCHANGE,
            WPARAM(0),
            LPARAM(param.as_ptr() as isize),
            SMTO_ABORTIFHUNG,
            500,
            None,
        );
    }
    Ok(dark)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dark_maps_to_zero_and_light_to_one() {
        assert_eq!(light_dword(true), 0);
        assert_eq!(light_dword(false), 1);
        assert!(is_dark_dword(0));
        assert!(!is_dark_dword(1));
    }
}
