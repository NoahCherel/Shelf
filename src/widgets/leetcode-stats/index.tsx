import { useState } from "react";
import { refresh } from "../../core/provider";
import { useSettings } from "../../core/settings";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Row } from "../../design/parts/Row";
import { Tile } from "../../design/parts/Tile";
import { leetcodeProvider, SAMPLE_LEETCODE, type LeetCodeData } from "../../providers/online";
import { BrandBadge } from "../_shared/FinanceParts";
import "./leetcode-stats.css";

const LeetCodeLogo = () => <BrandBadge label="LC" color="#ff9f0a" />;

export function LeetCodeTile({ data, preview }: TileProps<LeetCodeData>) {
  const v = data ?? (preview ? SAMPLE_LEETCODE : null);
  const cells = v?.grid ?? Array(39).fill(0);
  return (
    <Tile width={2.83} className="lc-tile">
      <div className="lc-tile__head">
        <span>{v ? `${v.solved} solved` : "LeetCode"}</span>
        <span className="lc-tile__streak">🔥 {v ? v.streak : 0}</span>
      </div>
      <div className="lc-tile__grid" aria-hidden="true">
        {cells.slice(0, 39).map((lvl, idx) => (
          <span key={idx} className={`lc-tile__cell ${lvl > 0 ? `lc-tile__cell--${Math.min(4, lvl)}` : ""}`} />
        ))}
      </div>
    </Tile>
  );
}

export function LeetCodeCard({ data }: TileProps<LeetCodeData>) {
  const username = useSettings((s) => s.leetcode.username);
  const update = useSettings((s) => s.update);
  const [draft, setDraft] = useState(username);
  const v = data ?? SAMPLE_LEETCODE;

  return (
    <Card logo={<LeetCodeLogo />} title={`LeetCode · ${v.username}`}>
      <Row label="Total solved" value={String(v.solved)} />
      <Row label="Easy / Medium / Hard" value={`${v.easy} / ${v.medium} / ${v.hard}`} />
      <Row label="Current streak" value={`${v.streak} days`} />
      <form
        className="lc-card__form"
        onSubmit={(e) => {
          e.preventDefault();
          update({ leetcode: { username: draft.trim() } });
          refresh(leetcodeProvider);
        }}
      >
        <input
          className="lc-card__input"
          aria-label="LeetCode username"
          placeholder="LeetCode username…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="lc-card__btn">
          Save
        </button>
      </form>
    </Card>
  );
}

export default defineWidget<LeetCodeData>({
  id: "leetcode-stats",
  name: "LeetCode Stats",
  description: "Solved problems, streak, and submission grid for your LeetCode profile.",
  category: "online-mail",
  width: 2.83,
  cardWidth: 310,
  isNew: true,
  sample: SAMPLE_LEETCODE,
  Tile: LeetCodeTile,
  Card: LeetCodeCard,
  provider: leetcodeProvider,
});
