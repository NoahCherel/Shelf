import { useMemo, useState } from "react";
import { coalesced } from "../../core/coalesced";
import { refresh } from "../../core/provider";
import { invoke } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Slider } from "../../design/parts/Slider";
import { Tile } from "../../design/parts/Tile";
import { quickProvider, type QuickState } from "../../providers/quick";
import { SunIcon } from "../theme-toggle";
import "../_shared/system-tiles.css";

const SAMPLE_BRIGHTNESS: QuickState = {
  radios: [],
  brightness: 72,
  toggles: {},
};

const DISPLAY_MODES = [
  { id: "internal", label: "PC screen only" },
  { id: "clone", label: "Duplicate" },
  { id: "extend", label: "Extend" },
  { id: "external", label: "Second screen only" },
];

function BrightnessTile({ data, preview }: TileProps<QuickState>) {
  const q = data ?? (preview ? SAMPLE_BRIGHTNESS : null);
  const [draft, setDraft] = useState<number | null>(null);
  const val = draft ?? q?.brightness ?? 70;

  const send = useMemo(
    () =>
      coalesced((percent: number) => {
        invoke("brightness_set", { percent })
          .then(() => {
            setDraft(null);
            refresh(quickProvider);
          })
          .catch(() => {});
      }, 150),
    [],
  );

  return (
    <Tile width={3.57} className="ao-tile">
      <div className="ao-tile__inner">
        <span className="br-tile__icon">
          <SunIcon />
        </span>
        <div className="ao-tile__body" onClick={(e) => e.stopPropagation()}>
          <div className="ao-tile__top">
            <span className="ao-tile__name">Brightness</span>
            <span className="ao-tile__pct">{q?.brightness != null ? `${val}%` : "N/A"}</span>
          </div>
          <input
            type="range"
            className="ao-tile__slider"
            aria-label="Screen brightness"
            min={0}
            max={100}
            value={val}
            onChange={(e) => {
              if (preview) return;
              const next = Number(e.target.value);
              setDraft(next);
              send(next);
            }}
          />
        </div>
      </div>
    </Tile>
  );
}

function BrightnessCard({ data }: TileProps<QuickState>) {
  const send = useMemo(
    () =>
      coalesced((percent: number) => {
        invoke("brightness_set", { percent }).catch(() => {});
      }, 150),
    [],
  );

  return (
    <Card title="Display & Brightness" pill={data?.brightness != null ? `${data.brightness}%` : undefined}>
      {data?.brightness != null ? (
        <div className="br-card__slider">
          <Slider value={data.brightness} label="Brightness" onChange={send} />
        </div>
      ) : (
        <p className="hw-empty">External monitor brightness isn't exposed by Windows.</p>
      )}
      <div className="br-card__modes">
        {DISPLAY_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            className="hw-row"
            onClick={() => void invoke("display_mode_set", { mode: m.id }).catch(() => {})}
          >
            <span className="hw-row__name">{m.label}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}

export default defineWidget<QuickState>({
  id: "brightness",
  name: "Brightness",
  description: "Display brightness slider and multi-display mode switcher.",
  category: "system",
  width: 3.57,
  isNew: true,
  sample: SAMPLE_BRIGHTNESS,
  Tile: BrightnessTile,
  Card: BrightnessCard,
  provider: quickProvider,
});
