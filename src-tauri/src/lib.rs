//! App wiring. Everything Windows-specific lives in its own module.

mod apps;
mod chatgpt_usage;
mod claude_usage;
mod cursor_usage;
mod diag;
mod gemini_usage;
mod glass;
mod grok_usage;
mod net;
mod opencode_usage;
mod preview;
mod search;
mod secrets;
mod shell;
mod store;
mod system;
mod util;

use tauri::menu::{Menu, MenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{AppHandle, DragDropEvent, Manager, RunEvent, WindowEvent};

use shell::events;
use shell::taskbar::TASKBAR;

#[tauri::command(async)]
fn claude_usage() -> serde_json::Value {
    claude_usage::read_usage()
}

#[tauri::command(async)]
fn claude_connect(on: bool) -> Result<(), String> {
    preview::guard()?;
    claude_usage::set_connected(on)
}

#[tauri::command(async)]
fn chatgpt_usage() -> serde_json::Value {
    chatgpt_usage::read_usage()
}

#[tauri::command(async)]
fn gemini_usage(force: Option<bool>) -> serde_json::Value {
    gemini_usage::read_usage(force.unwrap_or(false))
}

#[tauri::command(async)]
fn grok_usage(force: Option<bool>) -> serde_json::Value {
    grok_usage::read_usage(force.unwrap_or(false))
}

#[tauri::command(async)]
fn opencode_usage() -> serde_json::Value {
    opencode_usage::read_usage()
}

#[tauri::command]
async fn cursor_usage(client: tauri::State<'_, reqwest::Client>, force: Option<bool>) -> Result<serde_json::Value, String> {
    Ok(cursor_usage::read_usage(&client, force.unwrap_or(false)).await)
}

#[tauri::command]
fn quit(app: AppHandle) {
    app.exit(0);
}

fn build_tray(app: &AppHandle) -> tauri::Result<()> {
    let widgets = MenuItem::with_id(app, "picker", "Widgets…", true, None::<&str>)?;
    let settings = MenuItem::with_id(app, "settings", "Settings", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit Shelf", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&widgets, &settings, &quit])?;
    let mut tray = TrayIconBuilder::new()
        .menu(&menu)
        .tooltip("Shelf")
        .on_menu_event(|app, event| match event.id.as_ref() {
            "quit" => app.exit(0),
            kind => {
                // Off this thread: making a window in a menu handler deadlocks WebView2 on Windows.
                let (app, kind) = (app.clone(), kind.to_string());
                std::thread::spawn(move || {
                    let _ = shell::windows::open_window(app, kind);
                });
            }
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    Ok(())
}

/// Starts the companion that restores the taskbar if this process is killed.
/// Something open that the dock stays up for while auto-hide is on.
fn keeps_dock_up(app: &AppHandle) -> bool {
    shell::card::is_open()
        || apps::previews::is_showing()
        || system::tray::grid_open()
        || apps::start_is_open()
        || app.get_webview_window("picker").is_some()
        || app.get_webview_window("settings").is_some()
        || shell::keys::navigating()
}

fn spawn_taskbar_watch() {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    if let Ok(exe) = std::env::current_exe() {
        let _ = std::process::Command::new(exe)
            .args(["--watch-taskbar", &std::process::id().to_string()])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn();
    }
}

pub fn run() {
    let args: Vec<String> = std::env::args().collect();
    // First: Claude Code calls this for every status line refresh, so it must stay cheap.
    if claude_usage::is_statusline_call(&args) {
        std::process::exit(claude_usage::run_statusline(&args));
    }
    if args.iter().any(|a| a == "--preview") {
        preview::turn_on();
    }
    if args.iter().any(|a| a == "--restore-taskbar") {
        TASKBAR.restore();
        return;
    }
    if let Some(i) = args.iter().position(|a| a == "--watch-taskbar") {
        if let Some(pid) = args.get(i + 1).and_then(|p| p.parse().ok()) {
            shell::taskbar::watch_parent(pid);
        }
        return;
    }
    if args.iter().any(|a| a == "--quit") {
        shell::ask_to_quit();
        return;
    }
    if shell::already_running() {
        return;
    }

    let default_hook = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        if shell::taskbar::panic_ends_shelf(std::thread::current().name()) {
            preview::restore_taskbar(|| TASKBAR.restore());
        }
        default_hook(info);
    }));
    if preview::current().watchdog {
        spawn_taskbar_watch();
    }

    let app = tauri::Builder::default()
        .manage(system::SysMonitor::new())
        .manage(system::hardware::HwMonitor::new())
        .manage(net::client())
        .invoke_handler(tauri::generate_handler![
            store::store_load,
            store::store_save,
            secrets::secret_set,
            secrets::secret_has,
            secrets::secret_delete,
            net::http_get,
            net::http_request,
            events::shell_status,
            shell::dock::set_dock_width,
            shell::dock::dock_drag,
            shell::dock::dock_drag_end,
            shell::dock::dock_drag_settle,
            shell::dock::set_dock_behaviour,
            shell::dock::set_dock_display,
            shell::card::open_card,
            shell::card::fit_card,
            shell::card::card_current,
            shell::card::close_card,
            shell::card::swap_card,
            shell::card::card_room,
            system::settings_link::open_settings,
            shell::windows::open_window,
            shell::windows::close_window,
            shell::taskbar::set_taskbar_mode,
            shell::displays::displays_list,
            system::media::album_accent_follow,
            system::media::album_accent_current,
            system::media::media_info,
            system::media::media_command,
            shell::keys::keynav_end,
            glass::glass_start,
            glass::glass_stop,
            glass::glass_frame,
            system::system_stats,
            system::status::system_status,
            system::tray::tray_toggle,
            system::notifications::notifications_list,
            system::notifications::notification_dismiss,
            system::notifications::notifications_clear,
            system::notifications::notification_open,
            apps::previews::preview_show,
            apps::previews::preview_select,
            apps::previews::preview_name,
            apps::previews::preview_slots,
            apps::previews::preview_peek,
            apps::previews::preview_keep,
            apps::previews::preview_leave,
            apps::previews::preview_hide,
            apps::previews::preview_activate,
            apps::previews::preview_close_window,
            search::search_apps,
            search::search_files,
            search::search_recent_files,
            search::search_forget_file,
            search::search_open,
            search::search_web,
            search::search_icon,
            system::toggles::toggles_state,
            system::toggles::toggle_set,
            system::toggles::display_mode_set,
            system::theme::windows_theme_get,
            system::theme::windows_theme_set,
            system::bluetooth::bluetooth_devices,
            system::radios::radios_state,
            system::radios::radio_set,
            system::recycle::recycle_info,
            system::recycle::recycle_empty,
            system::recycle::recycle_open,
            system::recycle::recycle_delete_paths,
            system::recycle::recycle_drag_hover,
            system::screenshots::screenshot_capture,
            system::screenshots::screenshots_recent,
            system::screenshots::screenshot_ocr,
            system::screentime::screentime_snapshot,
            system::screentime::screentime_clear,
            system::brightness::brightness_get,
            system::brightness::brightness_set,
            system::wallpaper::wallpaper_current,
            system::wallpaper::wallpaper_set_url,
            system::files::downloads_list,
            system::files::open_local_path,
            system::files::open_https_url,
            system::files::storage_volumes,
            system::files::storage_top_folders,
            system::files::show_desktop,
            system::wifi::wifi_networks,
            system::wifi::wifi_scan,
            system::wifi::wifi_connect,
            system::wifi::wifi_disconnect,
            system::audio::audio_state,
            system::audio::audio_set_volume,
            system::audio::audio_set_mute,
            system::audio::audio_set_app_volume,
            system::audio::audio_set_output,
            system::audio::audio_app_icon,
            system::audio::mic_state,
            system::audio::mic_set_mute,
            system::language::language_state,
            system::language::language_switch,
            system::hardware::network_stats,
            system::hardware::temperature_stats,
            system::autostart_get,
            system::autostart_set,
            apps::apps_list,
            apps::apps_icon,
            apps::apps_activate,
            apps::start_menu,
            apps::start_quick_menu,
            apps::apps_menu,
            apps::apps_menu_choose,
            apps::apps_menu_icons,
            apps::apps_reorder,
            apps::apps_unpin,
            apps::apps_group,
            apps::apps_group_rename,
            apps::apps_stack,
            apps::apps_stack_icons,
            apps::apps_stack_open,
            apps::apps_drag_target,
            apps::apps_drag_raise,
            apps::apps_drag_icon,
            apps::pin_widget::pin_widget_info,
            apps::pin_widget::pin_widget_icon,
            apps::pin_widget::pin_widget_open,
            apps::pin_widget::pick_folder,
            apps::previews::preview_hint,
            apps::previews::preview_tip,
            shell::toast::toast_show,
            system::tone::play_tone,
            shell::toast::toast_current,
            shell::toast::toast_fit,
            shell::toast::toast_done,
            claude_usage,
            claude_connect,
            chatgpt_usage,
            gemini_usage,
            grok_usage,
            opencode_usage,
            cursor_usage,
            diag::diag_note,
            diag::diag_report,
            diag::diag_save_feedback,
            quit,
        ])
        .on_window_event(|window, event| match (event, window.label()) {
            // Alt+F4 must not take the dock down with the taskbar still hidden.
            (WindowEvent::CloseRequested { api, .. }, label) if label == "preview" || shell::dock::many::is_dock(label) => api.prevent_close(),
            (WindowEvent::CloseRequested { api, .. }, "card") => {
                api.prevent_close();
                shell::card::on_close(window);
            }
            (WindowEvent::Focused(false), "card") => shell::card::on_blur(window),
            // Something dragged from Windows over the dock holds it up while auto-hide is on.
            (WindowEvent::DragDrop(DragDropEvent::Enter { position, .. } | DragDropEvent::Over { position }), label) if shell::dock::many::is_dock(label) => {
                if let WindowEvent::DragDrop(DragDropEvent::Enter { paths, .. }) = event {
                    diag::note("drag from Windows entered the dock");
                    apps::drag_entered(paths);
                }
                shell::dock::os_drag(true);
                let at = serde_json::json!({ "x": position.x, "y": position.y, "pinnable": apps::drag_is_pinnable() });
                let _ = tauri::Emitter::emit(window, "os-drag", at);
            }
            (WindowEvent::DragDrop(DragDropEvent::Leave), label) if shell::dock::many::is_dock(label) => {
                diag::note("drag from Windows left the dock");
                system::recycle::recycle_drag_hover(false);
                shell::dock::os_drag(false);
                let _ = tauri::Emitter::emit(window, "os-drag", serde_json::Value::Null);
            }
            (WindowEvent::DragDrop(DragDropEvent::Drop { paths, .. }), label) if shell::dock::many::is_dock(label) => {
                diag::note(&format!("{} dropped on the dock", paths.len()));
                shell::dock::os_drag(false);
                if system::recycle::take_recycle_hover() {
                    apps::drag_cancel();
                    let list: Vec<String> = paths.iter().map(|p| p.to_string_lossy().into_owned()).collect();
                    let win = window.clone();
                    std::thread::spawn(move || {
                        let _ = system::recycle::recycle_delete_paths(list);
                        let _ = tauri::Emitter::emit(&win, "recycle-changed", ());
                    });
                } else {
                    apps::pin_dropped(window.app_handle().clone(), paths.clone());
                }
                let _ = tauri::Emitter::emit(window, "os-drag", serde_json::Value::Null);
            }
            (WindowEvent::Destroyed, _) => shell::windows::on_destroyed(window),
            _ => {}
        })
        .setup(|app| {
            shell::boot::setup_began();
            diag::remember(app.handle());
            search::refresh_apps();
            apps::previews::prepare(app.handle())?;
            shell::dock::start(app.handle(), keeps_dock_up)?;
            apps::watch_foreground(app.handle());
            system::media::start(app.handle());
            system::screentime::start(app.handle());
            shell::keys::start(app.handle());
            shell::toast::start(app.handle());
            build_tray(app.handle())?;
            shell::listen_for_quit(app.handle().clone());
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("failed to build Shelf");

    app.run(|_, event| {
        if let RunEvent::Exit = event {
            system::screentime::flush();
            system::tray::close_grid();
            shell::dock::stop();
        }
    });
}
