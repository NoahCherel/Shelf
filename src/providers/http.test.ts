import { vi } from "vitest";
import { invoke } from "../core/tauri";
import { httpGet, httpPost, httpRequest } from "./http";

vi.mock("../core/tauri", () => ({ invoke: vi.fn() }));

it("names an untrusted certificate in plain words", async () => {
  vi.mocked(invoke).mockRejectedValue("certificate");
  await expect(httpGet({ url: "https://api.example.com" })).rejects.toEqual({
    kind: "other",
    message: "Your network checks secure connections, and Windows doesn't trust it. Your IT team can add its certificate.",
  });
});

it("a dropped connection is offline", async () => {
  vi.mocked(invoke).mockRejectedValue("offline");
  await expect(httpGet({ url: "https://api.example.com" })).rejects.toMatchObject({ kind: "offline" });
});

it("httpRequest and httpPost invoke http_request and map errors", async () => {
  vi.mocked(invoke).mockResolvedValueOnce({ status: 200, body: "ok" });
  const res = await httpPost({ url: "https://api.example.com/v1", body: "{\"a\":1}" });
  expect(res).toEqual({ status: 200, body: "ok" });
  expect(invoke).toHaveBeenCalledWith("http_request", {
    req: { url: "https://api.example.com/v1", body: "{\"a\":1}", method: "POST" },
  });

  vi.mocked(invoke).mockRejectedValueOnce("offline");
  await expect(httpRequest({ url: "https://api.example.com/v1", method: "DELETE" })).rejects.toMatchObject({ kind: "offline" });
});
