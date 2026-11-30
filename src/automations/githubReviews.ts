import { invoke } from "../core/tauri";
import { ensureOk, httpGet } from "../providers/http";

export interface ReviewTodo {
  id: string;
  text: string;
  url: string;
}

export async function fetchReviewRequests(): Promise<ReviewTodo[]> {
  const hasToken = await invoke<boolean>("secret_has", { id: "github" }).catch(() => false);
  if (!hasToken) return [];
  const res = await httpGet({
    url: "https://api.github.com/search/issues?q=is:pr+is:open+review-requested:@me&per_page=20",
    headers: { Accept: "application/vnd.github+json" },
    secret: { id: "github", header: "Authorization", prefix: "Bearer " },
  });
  ensureOk(res, {});
  const body = JSON.parse(res.body) as {
    items?: { id: number; number: number; title: string; html_url: string; repository_url?: string }[];
  };
  return (body.items ?? []).map((pr) => {
    const repo = pr.repository_url?.split("/").slice(-2).join("/") ?? "";
    return {
      id: String(pr.id),
      text: repo ? `Review ${repo}#${pr.number}: ${pr.title}` : `Review #${pr.number}: ${pr.title}`,
      url: pr.html_url,
    };
  });
}
