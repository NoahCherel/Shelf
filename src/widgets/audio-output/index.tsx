import { useMemo, useState, type WheelEvent } from "react";
import { coalesced } from "../../core/coalesced";
import { refresh } from "../../core/provider";
import { invoke } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { SoundCard } from "../../panels/sound/SoundCard";
import { audioProvider, type AudioState } from "../../providers/audio";
import "../_shared/media-widgets.css";

const SAMPLE_AUDIO: AudioState = {
  volume: 64,
  muted: false,
  device: "Headphones",
  devices: [{ id: "1", name: "Headphones", active: true }],
  apps: [],
};

function SpeakerGlyph({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none" />
      {muted ? (
        <path d="M22 9l-6 6M16 9l6 6" />
      ) : (
        <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
      )}
    </svg>
  );
}

function AudioOutputTile({ data, preview }: TileProps<AudioState>) {
  const state = data ?? (preview ? SAMPLE_AUDIO : null);
  const [draft, setDraft] = useState<number | null>(null);
  const volume = draft ?? state?.volume ?? 0;
  const muted = state?.muted ?? false;

  const sendVolume = useMemo(
    () =>
      coalesced((percent: number) => {
        invoke("audio_set_volume", { percent })
          .then(() => {
            setDraft(null);
            refresh(audioProvider);
          })
          .catch(() => {});
      }, 120),
    [],
  );

  const toggleMute = () => {
    invoke("audio_set_mute", { muted: !muted })
      .then(() => refresh(audioProvider))
      .catch(() => {});
  };

  const onWheel = (e: WheelEvent) => {
    if (preview) return;
    e.stopPropagation();
    const next = Math.min(100, Math.max(0, volume + (e.deltaY < 0 ? 4 : -4)));
    setDraft(next);
    sendVolume(next);
  };

  return (
    <Tile width={3.57} className="ao-tile">
      <div className="ao-tile__inner" onWheel={onWheel}>
        <button
          type="button"
          className="ao-tile__mute"
          aria-label={muted ? "Unmute" : "Mute"}
          onClick={(e) => {
            e.stopPropagation();
            if (!preview) toggleMute();
          }}
        >
          <SpeakerGlyph muted={muted} />
        </button>
        <div className="ao-tile__body" onClick={(e) => e.stopPropagation()}>
          <div className="ao-tile__top">
            <span className="ao-tile__name">{state?.device ?? "Audio Output"}</span>
            <span className="ao-tile__pct">{muted ? "Muted" : `${volume}%`}</span>
          </div>
          <input
            type="range"
            className="ao-tile__slider"
            aria-label="Output volume"
            min={0}
            max={100}
            value={volume}
            onChange={(e) => {
              if (preview) return;
              const next = Number(e.target.value);
              setDraft(next);
              sendVolume(next);
            }}
          />
        </div>
      </div>
    </Tile>
  );
}

export default defineWidget<AudioState>({
  id: "audio-output",
  name: "Audio Output",
  description: "Output device volume slider, mute toggle, and full mixer card.",
  category: "media-audio",
  width: 3.57,
  isNew: true,
  sample: SAMPLE_AUDIO,
  Tile: AudioOutputTile,
  Card: SoundCard,
  provider: audioProvider,
});
