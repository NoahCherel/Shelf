import { refresh } from "../core/provider";
import { invoke } from "../core/tauri";
import type { Provider } from "../core/widget";

export const windowsThemeProvider: Provider<boolean> = {
  id: "windows-theme",
  intervalMs: 5000,
  cache: false,
  fetch: () => invoke<boolean>("windows_theme_get"),
};

export async function setWindowsTheme(dark: boolean): Promise<void> {
  await invoke("windows_theme_set", { dark }).catch(() => {});
  refresh(windowsThemeProvider);
}
