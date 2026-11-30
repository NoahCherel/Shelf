import { useSettings } from "../core/settings";
import { invoke } from "../core/tauri";
import type { Provider } from "../core/widget";
import { ensureOk, httpGet } from "./http";

export interface SocialProfile {
  handle: string;
  primaryCount: number;
  primaryLabel: string;
  stats: { label: string; value: string }[];
}

export function formatCompactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

const hasSecret = (id: string) => invoke<boolean>("secret_has", { id });

export const X_SECRET = "x_token";
export const SAMPLE_X: SocialProfile = {
  handle: "@yourname",
  primaryCount: 14_200,
  primaryLabel: "followers",
  stats: [
    { label: "Followers", value: "14,200" },
    { label: "Following", value: "412" },
    { label: "Posts", value: "1,840" },
  ],
};

export async function fetchXProfile(): Promise<SocialProfile> {
  const handle = useSettings.getState().social.xHandle.replace(/^@/, "").trim();
  if (!handle) throw { kind: "other", message: "Enter your X username." };
  const res = await httpGet({
    url: `https://api.x.com/2/users/by/username/${encodeURIComponent(handle)}?user.fields=public_metrics`,
    secret: { id: X_SECRET, header: "Authorization", prefix: "Bearer " },
  });
  ensureOk(res, { rejected: "X rejected this OAuth token." });
  const json = JSON.parse(res.body) as {
    data?: { username?: string; public_metrics?: { followers_count?: number; following_count?: number; tweet_count?: number } };
  };
  const m = json.data?.public_metrics;
  const followers = m?.followers_count ?? 0;
  return {
    handle: `@${json.data?.username ?? handle}`,
    primaryCount: followers,
    primaryLabel: "followers",
    stats: [
      { label: "Followers", value: followers.toLocaleString() },
      { label: "Following", value: (m?.following_count ?? 0).toLocaleString() },
      { label: "Posts", value: (m?.tweet_count ?? 0).toLocaleString() },
    ],
  };
}

export const SAMPLE_TIKTOK: SocialProfile = {
  handle: "@yourname",
  primaryCount: 28_400,
  primaryLabel: "followers",
  stats: [
    { label: "Followers", value: "28,400" },
    { label: "Likes", value: "340,100" },
    { label: "Videos", value: "64" },
  ],
};

export async function fetchTikTok(): Promise<SocialProfile> {
  const handle = useSettings.getState().social.tiktokHandle.replace(/^@/, "").trim();
  if (!handle) throw { kind: "other", message: "Enter your TikTok username." };
  const res = await httpGet({ url: `https://www.tiktok.com/@${encodeURIComponent(handle)}` });
  ensureOk(res, { notfound: `TikTok user @${handle} not found.` });
  const followers = Number(/"followerCount":(\d+)/.exec(res.body)?.[1] ?? 0);
  const likes = Number(/"heartCount":(\d+)/.exec(res.body)?.[1] ?? 0);
  const videos = Number(/"videoCount":(\d+)/.exec(res.body)?.[1] ?? 0);
  return {
    handle: `@${handle}`,
    primaryCount: followers,
    primaryLabel: `followers · @${handle}`,
    stats: [
      { label: "Followers", value: followers.toLocaleString() },
      { label: "Likes", value: likes.toLocaleString() },
      { label: "Videos", value: videos.toLocaleString() },
    ],
  };
}

export const YOUTUBE_SECRET = "youtube_key";
export const SAMPLE_YOUTUBE: SocialProfile = {
  handle: "@yourchannel",
  primaryCount: 42_500,
  primaryLabel: "subscribers",
  stats: [
    { label: "Subscribers", value: "42,500" },
    { label: "Videos", value: "118" },
    { label: "Total views", value: "3,480,000" },
  ],
};

export async function fetchYouTube(): Promise<SocialProfile> {
  const handle = useSettings.getState().social.youtubeHandle.replace(/^@/, "").trim();
  if (!handle) throw { kind: "other", message: "Enter your YouTube @handle." };
  const res = await httpGet({
    url: `https://www.googleapis.com/youtube/v3/channels?part=statistics&forHandle=${encodeURIComponent(handle)}`,
    secret: { id: YOUTUBE_SECRET, queryParam: "key" },
  });
  ensureOk(res, { rejected: "YouTube rejected this API key (AIza…)." });
  const json = JSON.parse(res.body) as {
    items?: { statistics?: { subscriberCount?: string; videoCount?: string; viewCount?: string } }[];
  };
  const st = json.items?.[0]?.statistics;
  if (!st) throw { kind: "notfound", message: `YouTube channel @${handle} not found.` };
  const subs = Number(st.subscriberCount ?? 0);
  return {
    handle: `@${handle}`,
    primaryCount: subs,
    primaryLabel: `subscribers · @${handle}`,
    stats: [
      { label: "Subscribers", value: subs.toLocaleString() },
      { label: "Videos", value: Number(st.videoCount ?? 0).toLocaleString() },
      { label: "Total views", value: Number(st.viewCount ?? 0).toLocaleString() },
    ],
  };
}

export const INSTAGRAM_SECRET = "instagram_token";
export const SAMPLE_INSTAGRAM: SocialProfile = {
  handle: "@handle",
  primaryCount: 19_600,
  primaryLabel: "followers",
  stats: [
    { label: "Followers", value: "19,600" },
    { label: "Posts", value: "214" },
  ],
};

export async function fetchInstagram(): Promise<SocialProfile> {
  const handle = useSettings.getState().social.instagramHandle.replace(/^@/, "").trim();
  const res = await httpGet({
    url: "https://graph.instagram.com/me?fields=username,followers_count,media_count",
    secret: { id: INSTAGRAM_SECRET, queryParam: "access_token" },
  });
  ensureOk(res, { rejected: "Instagram rejected this API token." });
  const json = JSON.parse(res.body) as { username?: string; followers_count?: number; media_count?: number };
  const followers = json.followers_count ?? 0;
  const user = json.username || handle || "instagram";
  return {
    handle: `@${user}`,
    primaryCount: followers,
    primaryLabel: `followers · @${user}`,
    stats: [
      { label: "Followers", value: followers.toLocaleString() },
      { label: "Posts", value: (json.media_count ?? 0).toLocaleString() },
    ],
  };
}

export const xProfileProvider: Provider<SocialProfile> = {
  id: "x-profile",
  intervalMs: 15 * 60_000,
  needsSetup: async () => !(await hasSecret(X_SECRET)) || !useSettings.getState().social.xHandle,
  fetch: fetchXProfile,
};

export const tiktokProvider: Provider<SocialProfile> = {
  id: "tiktok",
  intervalMs: 60 * 60_000,
  needsSetup: async () => !useSettings.getState().social.tiktokHandle,
  fetch: fetchTikTok,
};

export const youtubeProvider: Provider<SocialProfile> = {
  id: "youtube",
  intervalMs: 15 * 60_000,
  needsSetup: async () => !(await hasSecret(YOUTUBE_SECRET)) || !useSettings.getState().social.youtubeHandle,
  fetch: fetchYouTube,
};

export const instagramProvider: Provider<SocialProfile> = {
  id: "instagram",
  intervalMs: 15 * 60_000,
  needsSetup: async () => !(await hasSecret(INSTAGRAM_SECRET)),
  fetch: fetchInstagram,
};
