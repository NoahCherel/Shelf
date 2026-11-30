import { invoke } from "../core/tauri";
import type { Provider } from "../core/widget";
import { ensureOk, httpGet } from "./http";

export const GMAIL_SECRET = "gmail";

export interface GmailMessageItem {
  id: string;
  subject: string;
  from: string;
  snippet: string;
  unread: boolean;
}

export interface GmailData {
  unread: number;
  todayAdded: number;
  unreadList: GmailMessageItem[];
  inboxList: GmailMessageItem[];
  starredList: GmailMessageItem[];
}

export const SAMPLE_GMAIL: GmailData = {
  unread: 14,
  todayAdded: 4,
  unreadList: [
    { id: "1", subject: "Your Stripe payout is on the way", from: "Stripe", snippet: "$1,420.00 deposited to your bank account", unread: true },
    { id: "2", subject: "Review requested: feat/calendar", from: "GitHub", snippet: "Noah requested your review on #42", unread: true },
  ],
  inboxList: [
    { id: "1", subject: "Your Stripe payout is on the way", from: "Stripe", snippet: "$1,420.00 deposited to your bank account", unread: true },
    { id: "3", subject: "Weekly digest", from: "Linear", snippet: "4 issues completed this week", unread: false },
  ],
  starredList: [
    { id: "4", subject: "API Credentials", from: "Cloud Console", snippet: "Keep your client secret secure", unread: false },
  ],
};

async function listMessages(q: string): Promise<GmailMessageItem[]> {
  const secret = { id: GMAIL_SECRET, header: "Authorization", prefix: "Bearer " };
  const listRes = await httpGet({
    url: `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=6&q=${encodeURIComponent(q)}`,
    secret,
  });
  ensureOk(listRes, { rejected: "Gmail rejected this OAuth access token." });
  const ids = ((JSON.parse(listRes.body) as { messages?: { id: string }[] }).messages ?? []).map((m) => m.id);
  const details = await Promise.all(
    ids.map(async (id) => {
      const mRes = await httpGet({
        url: `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From`,
        secret,
      });
      if (mRes.status >= 400) return null;
      const m = JSON.parse(mRes.body) as {
        id: string;
        snippet?: string;
        labelIds?: string[];
        payload?: { headers?: { name: string; value: string }[] };
      };
      const hdrs = m.payload?.headers ?? [];
      const subject = hdrs.find((h) => h.name === "Subject")?.value ?? "(No subject)";
      const from = hdrs.find((h) => h.name === "From")?.value?.replace(/<[^>]+>/g, "").trim() ?? "";
      return {
        id: m.id,
        subject,
        from,
        snippet: m.snippet ?? "",
        unread: m.labelIds?.includes("UNREAD") ?? false,
      };
    }),
  );
  return details.filter((x): x is GmailMessageItem => x !== null);
}

export async function fetchGmail(): Promise<GmailData> {
  const secret = { id: GMAIL_SECRET, header: "Authorization", prefix: "Bearer " };
  const labelRes = await httpGet({
    url: "https://gmail.googleapis.com/gmail/v1/users/me/labels/UNREAD",
    secret,
  });
  ensureOk(labelRes, { rejected: "Gmail rejected this OAuth access token." });
  const label = JSON.parse(labelRes.body) as { messagesUnread?: number };
  const [unreadList, inboxList, starredList] = await Promise.all([
    listMessages("is:unread"),
    listMessages("in:inbox"),
    listMessages("is:starred"),
  ]);
  return {
    unread: label.messagesUnread ?? unreadList.length,
    todayAdded: unreadList.length,
    unreadList,
    inboxList,
    starredList,
  };
}

export const gmailProvider: Provider<GmailData> = {
  id: "gmail",
  intervalMs: 5 * 60_000,
  needsSetup: async () => !(await invoke<boolean>("secret_has", { id: GMAIL_SECRET })),
  fetch: fetchGmail,
};
