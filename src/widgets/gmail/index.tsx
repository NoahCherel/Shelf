import { useEffect, useState } from "react";
import { refresh } from "../../core/provider";
import { invoke } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { ConnectCard } from "../../design/parts/ConnectCard";
import { Tile } from "../../design/parts/Tile";
import { fetchGmail, GMAIL_SECRET, gmailProvider, SAMPLE_GMAIL, type GmailData } from "../../providers/gmail";
import { BrandLogo } from "../_shared/BrandLogo";
import "../_shared/stat-tiles.css";
import "./gmail.css";

const GmailLogo = () => <BrandLogo brand="gmail" />;

function shortCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

export function GmailTile({ data, preview }: TileProps<GmailData>) {
  const v = data ?? (preview ? SAMPLE_GMAIL : null);
  return (
    <Tile width={2.83} className="st">
      <div className="st__logo">
        <GmailLogo />
      </div>
      <span className="st__amount">{v ? shortCount(v.unread) : "–"}</span>
      <span className="st__label">{v ? `unread · +${v.todayAdded} today` : "Gmail"}</span>
    </Tile>
  );
}

export function GmailCard({ data, status, error }: TileProps<GmailData>) {
  const [connected, setConnected] = useState(status !== "sample");
  const [tab, setTab] = useState<"unread" | "inbox" | "starred">("unread");
  const [search, setSearch] = useState("");
  useEffect(() => setConnected(status !== "sample"), [status]);

  const disconnect = () => {
    void invoke("secret_delete", { id: GMAIL_SECRET }).then(() => {
      setConnected(false);
      refresh(gmailProvider);
    });
  };

  if (!connected || !data) {
    if (status === "error" && error) {
      return (
        <Card
          logo={<GmailLogo />}
          title="Gmail"
          footer={error.message}
          action={{ label: "Disconnect", onClick: disconnect, danger: true }}
        />
      );
    }
    return (
      <Card logo={<GmailLogo />} title="Gmail">
        <ConnectCard
          guide="Paste a read-only Gmail OAuth access token (gmail.readonly) to view Unread, Inbox, and Starred."
          fields={[{ id: GMAIL_SECRET, label: "OAuth access token", placeholder: "ya29.…", secret: true }]}
          onConnect={async () => {
            await fetchGmail();
            refresh(gmailProvider);
          }}
        />
      </Card>
    );
  }

  const list = tab === "unread" ? data.unreadList : tab === "inbox" ? data.inboxList : data.starredList;
  const q = search.trim().toLowerCase();
  const filtered = q ? list.filter((m) => m.subject.toLowerCase().includes(q) || m.from.toLowerCase().includes(q)) : list;

  return (
    <Card
      logo={<GmailLogo />}
      title="Gmail"
      action={{ label: "Compose", onClick: () => void invoke("open_https_url", { url: "https://mail.google.com/mail/?view=cm" }).catch(() => {}) }}
      footer={`${data.unread} unread`}
    >
      <div className="gm-card__tabs">
        {(["unread", "inbox", "starred"] as const).map((t) => (
          <button
            key={t}
            type="button"
            className={`gm-card__tab ${tab === t ? "gm-card__tab--on" : ""}`}
            onClick={() => setTab(t)}
          >
            {t === "unread" ? "Unread" : t === "inbox" ? "Inbox" : "Starred"}
          </button>
        ))}
      </div>
      <input
        className="gm-card__search"
        aria-label="Search mail"
        placeholder="Search messages…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="gm-card__list">
        {filtered.map((m) => (
          <button
            key={m.id}
            type="button"
            className="gm-card__msg"
            onClick={() => void invoke("open_https_url", { url: `https://mail.google.com/mail/u/0/#inbox/${m.id}` }).catch(() => {})}
          >
            <span className="gm-card__from">{m.from}</span>
            <span className="gm-card__subj">{m.subject}</span>
          </button>
        ))}
      </div>
      <div style={{ marginTop: 8, textAlign: "right" }}>
        <button type="button" className="gm-card__tab" onClick={disconnect}>
          Disconnect
        </button>
      </div>
    </Card>
  );
}

export default defineWidget<GmailData>({
  id: "gmail",
  name: "Gmail",
  description: "Unread mail count and Unread/Inbox/Starred message list from Gmail.",
  category: "online-mail",
  width: 2.83,
  cardWidth: 330,
  isNew: true,
  sample: SAMPLE_GMAIL,
  Tile: GmailTile,
  Card: GmailCard,
  provider: gmailProvider,
});
