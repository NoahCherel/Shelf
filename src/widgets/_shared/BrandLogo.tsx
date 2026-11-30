import type { ReactNode } from "react";
import "./brand-logo.css";

/**
 * Provider logos, redrawn simply in the Stripe badge's form: the brand's colour in a circle with a
 * white mark. It fills whatever box holds it, like StripeLogo.
 */
export type Brand =
  | "polar"
  | "dodo"
  | "gumroad"
  | "lemon-squeezy"
  | "paddle"
  | "shopify"
  | "revenue"
  | "datafast"
  | "dub"
  | "gsc"
  | "plausible"
  | "linear"
  | "resend"
  | "supabase"
  | "instagram"
  | "tiktok"
  | "x"
  | "youtube"
  | "github"
  | "gmail"
  | "leetcode"
  | "bitcoin"
  | "stock";

const letter = (text: string, color = "#fff", size = 11) => (
  <text x="10" y="10.5" fill={color} fontSize={size} fontWeight="800" textAnchor="middle" dominantBaseline="central" fontFamily="var(--font)">
    {text}
  </text>
);

const MARKS: Record<Brand, { bg: string; mark: ReactNode; ring?: boolean }> = {
  polar: {
    bg: "#0062ff",
    mark: (
      <g fill="none" stroke="#fff" strokeWidth="1.5">
        <circle cx="10" cy="10" r="5.6" />
        <ellipse cx="10" cy="10" rx="2.3" ry="5.6" />
      </g>
    ),
  },
  dodo: { bg: "#111", ring: true, mark: letter("D") },
  gumroad: { bg: "#ff90e8", mark: letter("G", "#111") },
  "lemon-squeezy": {
    bg: "#ffc233",
    mark: <ellipse cx="10" cy="10" rx="5.4" ry="4" transform="rotate(-35 10 10)" fill="none" stroke="#1d1d1f" strokeWidth="1.6" />,
  },
  paddle: { bg: "#1d1d1f", ring: true, mark: letter("P", "#ffd60a") },
  shopify: {
    bg: "#95bf47",
    mark: (
      <g fill="none" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round">
        <path d="M5.8 7.2h8.4l-.9 8.3H6.7z" fill="#fff" />
        <path d="M8 7.2V6a2 2 0 0 1 4 0v1.2" />
      </g>
    ),
  },
  revenue: { bg: "#30d158", mark: letter("$") },
  datafast: {
    bg: "#ff6b2c",
    mark: <path d="M5.5 14.5V11M10 14.5V6M14.5 14.5V8.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />,
  },
  dub: { bg: "#111", ring: true, mark: letter("d", "#fff", 12) },
  gsc: {
    bg: "#fff",
    mark: (
      <g fill="none" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="9" cy="9" r="3.8" stroke="#4285f4" />
        <path d="M11.8 11.8 15 15" stroke="#34a853" />
      </g>
    ),
  },
  plausible: {
    bg: "#5850ec",
    mark: <path d="M6 14.5c1.5-4 3-6.5 4.5-6.5s2 2.5 3.5 2.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />,
  },
  linear: {
    bg: "#5e6ad2",
    mark: (
      <g fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round">
        <circle cx="10" cy="10" r="5.4" />
        <path d="M6.2 11.6l2.2 2.2M5.6 8.9l5.5 5.5M7 6.6l6.4 6.4M9.4 5.4l5.2 5.2" />
      </g>
    ),
  },
  resend: { bg: "#111", ring: true, mark: letter("R") },
  supabase: { bg: "#1c1c1c", ring: true, mark: <path d="M11 3.5 5 11.2h5l-.9 5.3 6-7.7h-5z" fill="#3ecf8e" /> },
  instagram: {
    bg: "linear-gradient(45deg, #f9ce34, #ee2a7b 55%, #6228d7)",
    mark: (
      <g fill="none" stroke="#fff" strokeWidth="1.5">
        <rect x="4.6" y="4.6" width="10.8" height="10.8" rx="3.4" />
        <circle cx="10" cy="10" r="2.6" />
        <circle cx="13.3" cy="6.7" r=".6" fill="#fff" stroke="none" />
      </g>
    ),
  },
  tiktok: {
    bg: "#111",
    ring: true,
    mark: (
      <g fill="none" strokeWidth="1.7" strokeLinecap="round">
        <path d="M10.6 4.5v7.6a2.4 2.4 0 1 1-2.4-2.4M10.6 4.5c.3 1.8 1.6 3 3.4 3.1" stroke="#25f4ee" transform="translate(-.5 -.4)" />
        <path d="M10.6 4.5v7.6a2.4 2.4 0 1 1-2.4-2.4M10.6 4.5c.3 1.8 1.6 3 3.4 3.1" stroke="#fe2c55" transform="translate(.5 .4)" />
        <path d="M10.6 4.5v7.6a2.4 2.4 0 1 1-2.4-2.4M10.6 4.5c.3 1.8 1.6 3 3.4 3.1" stroke="#fff" />
      </g>
    ),
  },
  x: { bg: "#111", ring: true, mark: <path d="M5.5 5h2.4l6.6 10h-2.4zM14.4 5l-8.8 10" stroke="#fff" strokeWidth="1.3" fill="#fff" strokeLinejoin="round" /> },
  youtube: {
    bg: "#ff0033",
    mark: <path d="M8.3 6.8v6.4L13.5 10z" fill="#fff" />,
  },
  github: {
    bg: "#1f2328",
    ring: true,
    mark: (
      <path
        fill="#fff"
        transform="translate(4 4) scale(.75)"
        d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
      />
    ),
  },
  gmail: {
    bg: "#fff",
    mark: (
      <g fill="none" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
        <path d="M5 13.8V7.2" stroke="#4285f4" />
        <path d="M15 13.8V7.2" stroke="#34a853" />
        <path d="M5 7.2l5 3.8 5-3.8" stroke="#ea4335" />
      </g>
    ),
  },
  leetcode: {
    bg: "#1d1d1f",
    ring: true,
    mark: (
      <g fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11.5 4.5 6.8 9.4a1 1 0 0 0 0 1.4l3.6 3.6a1 1 0 0 0 1.4 0l1.2-1.2" stroke="#ffa116" />
        <path d="M9 10.1h5.2" stroke="#b3b3b3" />
      </g>
    ),
  },
  bitcoin: { bg: "#f7931a", mark: letter("₿", "#fff", 11.5) },
  stock: { bg: "#30d158", mark: <path d="M5 13.5l3.4-3.4 2.4 2.4L15 8.3M11.8 8.3H15v3.2" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /> },
};

export function BrandLogo({ brand }: { brand: Brand }) {
  const { bg, mark, ring } = MARKS[brand];
  return (
    <span className={ring ? "brand-logo brand-logo--ring" : "brand-logo"} style={{ background: bg }} aria-hidden="true">
      <svg viewBox="0 0 20 20">{mark}</svg>
    </span>
  );
}
