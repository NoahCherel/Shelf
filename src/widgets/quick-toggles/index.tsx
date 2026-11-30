import { refresh } from "../../core/provider";
import { invoke } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { goToPanel, statusChanged } from "../../panels/open";
import { quickProvider, type QuickState } from "../../providers/quick";
import "../_shared/system-tiles.css";

const SAMPLE_QUICK: QuickState = {
  radios: [
    { kind: "wifi", on: true },
    { kind: "bluetooth", on: true },
  ],
  brightness: 75,
  toggles: { airplane: false, dnd: false, night_light: false, energy_saver: false, keep_awake: false, desktop_icons: true },
};

function QuickTogglesTile({ data, preview }: TileProps<QuickState>) {
  const q = data ?? (preview ? SAMPLE_QUICK : null);
  const wifiOn = q?.radios.find((r) => r.kind === "wifi")?.on ?? false;
  const btOn = q?.radios.find((r) => r.kind === "bluetooth")?.on ?? false;
  const awakeOn = q?.toggles.keep_awake ?? false;
  const airplaneOn = q?.toggles.airplane ?? false;

  const toggleRadio = (kind: "wifi" | "bluetooth", on: boolean) => {
    if (preview) return;
    invoke("radio_set", { kind, on })
      .then(() => {
        refresh(quickProvider);
        statusChanged();
      })
      .catch(() => {});
  };

  const flipSetting = (kind: "keep_awake" | "airplane", on: boolean) => {
    if (preview) return;
    invoke("toggle_set", { kind, on })
      .then(() => {
        refresh(quickProvider);
        statusChanged();
      })
      .catch(() => {});
  };

  return (
    <Tile width={4.34} className="qt-tile">
      <div className={wifiOn ? "qt-pill qt-pill--on" : "qt-pill"} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="qt-pill__main" aria-label="Wi-Fi" aria-pressed={wifiOn} onClick={() => toggleRadio("wifi", !wifiOn)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="18.5" r="1.6" fill="currentColor" stroke="none" />
            <path d="M8.7 15a4.7 4.7 0 0 1 6.6 0M5.5 11.7a9.2 9.2 0 0 1 13 0" />
          </svg>
          <span>Wi-Fi</span>
        </button>
        <button type="button" className="qt-pill__chev" aria-label="Wi-Fi networks" onClick={() => !preview && goToPanel("wifi")}>
          ›
        </button>
      </div>

      <div className={btOn ? "qt-pill qt-pill--on" : "qt-pill"} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="qt-pill__main" aria-label="Bluetooth" aria-pressed={btOn} onClick={() => toggleRadio("bluetooth", !btOn)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 7.5l10 9-5 4.5v-18l5 4.5-10 9" />
          </svg>
          <span>BT</span>
        </button>
        <button type="button" className="qt-pill__chev" aria-label="Bluetooth devices" onClick={() => !preview && goToPanel("bluetooth")}>
          ›
        </button>
      </div>

      <button
        type="button"
        className={awakeOn ? "qt-round qt-round--on" : "qt-round"}
        aria-label="Keep awake"
        aria-pressed={awakeOn}
        onClick={(e) => {
          e.stopPropagation();
          flipSetting("keep_awake", !awakeOn);
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M18 8h1a3 3 0 0 1 0 6h-1M4 8h14v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8Z" />
        </svg>
      </button>

      <button
        type="button"
        className={airplaneOn ? "qt-round qt-round--on" : "qt-round"}
        aria-label="Airplane mode"
        aria-pressed={airplaneOn}
        onClick={(e) => {
          e.stopPropagation();
          flipSetting("airplane", !airplaneOn);
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 3.5 3 11l6.5 2.5M21 3.5 14 21l-4.5-7.5M21 3.5 9.5 13.5" />
        </svg>
      </button>
    </Tile>
  );
}

export default defineWidget<QuickState>({
  id: "quick-toggles",
  name: "Quick Toggles",
  description: "Wi-Fi, Bluetooth, Keep Awake, and Airplane mode toggles on the dock.",
  category: "system",
  width: 4.34,
  panel: "quick",
  isNew: true,
  sample: SAMPLE_QUICK,
  Tile: QuickTogglesTile,
  provider: quickProvider,
});
