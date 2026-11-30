import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { micProvider, toggleMicMute, type MicState } from "../../providers/hardware";
import "../_shared/system-tiles.css";

function MicrophoneTile({ data, preview }: TileProps<MicState>) {
  const mic = data ?? { available: true, muted: false, device: "Microphone" };
  const muted = mic.muted;

  return (
    <Tile
      width={1}
      className={muted ? "mic-tile mic-tile--muted" : "mic-tile"}
      onClick={() => {
        if (!preview && mic.available) void toggleMicMute(!muted);
      }}
    >
      <svg viewBox="0 0 24 24" className="mic-tile__svg" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" />
        {muted && <path d="M4 4l16 16" stroke="var(--error)" strokeWidth="2.4" />}
      </svg>
    </Tile>
  );
}

export default defineWidget<MicState>({
  id: "microphone",
  name: "Microphone",
  description: "Mute or unmute the default microphone.",
  category: "system",
  width: 1,
  isNew: true,
  sample: { available: true, muted: false, device: "Microphone" },
  Tile: MicrophoneTile,
  provider: micProvider,
});
