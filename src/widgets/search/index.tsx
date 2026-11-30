import { useEffect, useRef, useState } from "react";
import { invoke } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Tile } from "../../design/parts/Tile";
import "./search.css";

interface SearchItem {
  id: string;
  name: string;
  kind: string;
  detail: string | null;
}

const isLocalPath = (q: string) => /^[a-zA-Z]:\\|^\\\\|^~/.test(q.trim());

export function SearchTile() {
  return (
    <Tile width={3.64} className="sr-tile">
      <svg className="sr-tile__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <span className="sr-tile__text">Search or open</span>
    </Tile>
  );
}

export function SearchCard(_props: TileProps<null>) {
  const [query, setQuery] = useState("");
  const [apps, setApps] = useState<SearchItem[]>([]);
  const [files, setFiles] = useState<SearchItem[]>([]);
  const ticketRef = useRef(0);
  const closeCard = () => void invoke("close_card").catch(() => {});

  useEffect(() => {
    void invoke<SearchItem[]>("search_apps")
      .then((res) => {
        if (Array.isArray(res)) setApps(res);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2 || isLocalPath(q)) {
      setFiles([]);
      return;
    }
    const t = ++ticketRef.current;
    const id = setTimeout(() => {
      void invoke<SearchItem[]>("search_files", { query: q, ticket: t })
        .then((res) => {
          if (ticketRef.current === t && Array.isArray(res)) setFiles(res.slice(0, 6));
        })
        .catch(() => {});
    }, 150);
    return () => clearTimeout(id);
  }, [query]);

  const q = query.trim().toLowerCase();
  const matchedApps = q
    ? apps.filter((a) => a.name.toLowerCase().includes(q)).slice(0, 6)
    : apps.slice(0, 6);

  const runSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = query.trim();
    if (!raw) return;
    if (isLocalPath(raw)) {
      await invoke("open_local_path", { path: raw }).catch(() => {});
      closeCard();
      return;
    }
    const first = matchedApps[0] ?? files[0];
    if (first) {
      await invoke("search_open", { id: first.id }).catch(() => {});
      closeCard();
      return;
    }
    await invoke("search_web", { query: raw }).catch(() => {});
    closeCard();
  };

  return (
    <Card title="Search">
      <div className="sr-card">
      <form className="sr-card__form" onSubmit={runSubmit}>
        <input
          className="sr-card__input"
          placeholder="Search apps, files, C:\path, or web…"
          aria-label="Search or open"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </form>
      <div className="sr-card__list">
        {query.trim() && isLocalPath(query) && (
          <button
            type="button"
            className="sr-card__item"
            onClick={() => {
              void invoke("open_local_path", { path: query.trim() }).catch(() => {});
              closeCard();
            }}
          >
            <span>Open {query.trim()}</span>
            <span className="sr-card__kind">Path</span>
          </button>
        )}
        {matchedApps.map((item) => (
          <button
            key={item.id}
            type="button"
            className="sr-card__item"
            onClick={() => {
              void invoke("search_open", { id: item.id }).catch(() => {});
              closeCard();
            }}
          >
            <span>{item.name}</span>
            <span className="sr-card__kind">App</span>
          </button>
        ))}
        {files.map((item) => (
          <button
            key={item.id}
            type="button"
            className="sr-card__item"
            onClick={() => {
              void invoke("search_open", { id: item.id }).catch(() => {});
              closeCard();
            }}
          >
            <span>{item.name}</span>
            <span className="sr-card__kind">File</span>
          </button>
        ))}
        {query.trim() && !isLocalPath(query) && (
          <button
            type="button"
            className="sr-card__item"
            onClick={() => {
              void invoke("search_web", { query: query.trim() }).catch(() => {});
              closeCard();
            }}
          >
            <span>Search web for “{query.trim()}”</span>
            <span className="sr-card__kind">Web</span>
          </button>
        )}
      </div>
      </div>
    </Card>
  );
}

export default defineWidget<null>({
  id: "search",
  name: "Search",
  description: "Search apps, files, open folder paths, or search the web.",
  category: "apps-files",
  width: 3.64,
  cardWidth: 340,
  isNew: true,
  sample: null,
  Tile: SearchTile,
  Card: SearchCard,
});
