import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Tile } from "../../design/parts/Tile";
import { languageProvider, switchLanguage, type KeyboardLayout } from "../../providers/hardware";
import "../_shared/system-tiles.css";

const SAMPLE_LAYOUTS: KeyboardLayout[] = [
  { hkl: "0x04090409", code: "ENG", name: "English (United States)", active: true },
  { hkl: "0x040C040C", code: "FRA", name: "French (France)", active: false },
];

function LanguageTile({ data, preview }: TileProps<KeyboardLayout[]>) {
  const list = data ?? (preview ? SAMPLE_LAYOUTS : []);
  const active = list.find((l) => l.active) ?? list[0];

  return (
    <Tile
      width={1}
      className="lang-tile"
      onClick={() => {
        if (!preview) void switchLanguage();
      }}
    >
      <span className="lang-tile__code">{active?.code ?? "ENG"}</span>
    </Tile>
  );
}

function LanguageCard({ data }: TileProps<KeyboardLayout[]>) {
  const list = data ?? [];
  return (
    <Card title="Keyboard language">
      <div className="hw-list">
        {list.map((layout) => (
          <button
            key={layout.hkl}
            type="button"
            className={layout.active ? "hw-row hw-row--on" : "hw-row"}
            onClick={() => void switchLanguage(layout.hkl)}
          >
            <span className="hw-row__code">{layout.code}</span>
            <span className="hw-row__name">{layout.name}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}

export default defineWidget<KeyboardLayout[]>({
  id: "language",
  name: "Language",
  description: "Active keyboard layout code; click to switch.",
  category: "system",
  width: 1,
  isNew: true,
  sample: SAMPLE_LAYOUTS,
  Tile: LanguageTile,
  Card: LanguageCard,
  provider: languageProvider,
});
