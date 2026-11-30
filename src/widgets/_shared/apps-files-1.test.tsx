import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { invoke } from "../../core/tauri";
import { DownloadsCard, DownloadsTile, formatBytes } from "../downloads";
import { RecentlyOpenedCard, RecentlyOpenedTile } from "../recently-opened";
import { ShowDesktopTile } from "../show-desktop";
import { StorageCard, StorageTile } from "../storage";

vi.mock("../../core/tauri", () => ({
  invoke: vi.fn(async () => []),
  listen: vi.fn(async () => () => {}),
  emit: vi.fn(async () => {}),
}));

describe("Apps & Files 5.1 widgets", () => {
  it("formats byte sizes cleanly", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1_572_864)).toBe("1.5 MB");
  });

  it("renders RecentlyOpened, Downloads, Storage and ShowDesktop tiles and invokes commands", () => {
    render(<RecentlyOpenedTile data={[{ id: "file:a", name: "notes.md", kind: "file", detail: null }]} status="ready" />);
    fireEvent.click(screen.getByTitle("notes.md"));
    expect(invoke).toHaveBeenCalledWith("search_open", { id: "file:a" });

    render(<RecentlyOpenedCard data={[{ id: "file:a", name: "notes.md", kind: "file", detail: null }]} status="ready" />);
    expect(screen.getByText("notes.md")).toBeTruthy();

    render(
      <DownloadsTile
        data={[{ name: "build.zip", path: "C:\\Downloads\\build.zip", sizeBytes: 2048, modifiedMs: 1_700_000_000_000, isDir: false }]}
        status="ready"
      />,
    );
    expect(screen.getByText("build.zip")).toBeTruthy();
    render(<DownloadsCard data={[]} status="ready" />);

    render(
      <StorageTile
        data={[{ mount: "C:\\", label: "OS", totalBytes: 100, availableBytes: 25, usedBytes: 75, usedPct: 75, fullInDays: 12 }]}
        status="ready"
      />,
    );
    expect(screen.getByText("75%")).toBeTruthy();
    expect(screen.getByText("Full in 12 days")).toBeTruthy();
    render(<StorageCard data={[{ mount: "C:\\", label: "OS", totalBytes: 100, availableBytes: 25, usedBytes: 75, usedPct: 75, fullInDays: null }]} status="ready" />);

    const sd = render(<ShowDesktopTile data={null} status="ready" />);
    fireEvent.click(sd.container.querySelector(".sd-tile")!);
    expect(invoke).toHaveBeenCalledWith("show_desktop");
  });
});
