import { invoke } from "../core/tauri";
import type { ProviderError } from "../core/widget";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface HttpRequest {
  url: string;
  method?: HttpMethod;
  headers?: Record<string, string>;
  body?: string;
  /** Filled in by Rust, so the key never reaches this page. */
  secret?: { id: string; header?: string; prefix?: string; queryParam?: string };
}

export interface HttpResponse {
  status: number;
  body: string;
}

const CERTIFICATE = "Your network checks secure connections, and Windows doesn't trust it. Your IT team can add its certificate.";

function mapInvokeError(e: unknown): never {
  const offline: ProviderError = { kind: "offline", message: "Can't reach the service. Check your connection." };
  if (e === "offline") throw offline;
  // A company network that inspects secure connections, with a certificate Windows doesn't trust. Retrying won't help.
  if (e === "certificate") throw { kind: "other", message: CERTIFICATE } satisfies ProviderError;
  throw { kind: "other", message: String(e) } satisfies ProviderError;
}

/** Network failures become an `offline` error. Status codes are left to the caller. */
export async function httpGet(req: HttpRequest): Promise<HttpResponse> {
  try {
    return await invoke<HttpResponse>("http_get", { req });
  } catch (e) {
    mapInvokeError(e);
  }
}

export async function httpRequest(req: HttpRequest): Promise<HttpResponse> {
  try {
    return await invoke<HttpResponse>("http_request", { req });
  } catch (e) {
    mapInvokeError(e);
  }
}

export function httpPost(req: Omit<HttpRequest, "method">): Promise<HttpResponse> {
  return httpRequest({ ...req, method: "POST" });
}

export function ensureOk(res: HttpResponse, messages: Partial<Record<ProviderError["kind"], string>>): void {
  if (res.status < 400) return;
  const kind: ProviderError["kind"] =
    res.status === 401 ? "rejected" : res.status === 403 ? "forbidden" : res.status === 404 ? "notfound" : "other";
  throw { kind, message: messages[kind] ?? `The service answered with an error (${res.status}).` } satisfies ProviderError;
}
