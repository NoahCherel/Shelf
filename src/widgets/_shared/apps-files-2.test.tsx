import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { invoke } from "../../core/tauri";
import { RecycleBinTile, RecycleCard, SAMPLE_RECYCLE } from "../recycle-bin";
import { TrashTile } from "../trash";

vi.mock("../../core/tauri", () => ({
  invoke: vi.fn(async () => null),
  listen: vi.fn(async () => () => {}),
  emit: vi.fn(async () => {}),
}));

describe("Apps & Files 5.2 Recycle Bin & Trash", () => {
  it("renders Recycle Bin badge when full and empties via card", () => {
    render(<RecycleBinTile data={SAMPLE_RECYCLE} status="ready" />);
    expect(screen.getByText("4")).toBeTruthy();

    render(<TrashTile data={SAMPLE_RECYCLE} status="ready" />);
    expect(screen.getByText("Trash")).toBeTruthy();

    render(<RecycleCard data={SAMPLE_RECYCLE} status="ready" />);
    fireEvent.click(screen.getByRole("button", { name: "Empty" }));
    expect(invoke).toHaveBeenCalledWith("recycle_empty");
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(invoke).toHaveBeenCalledWith("recycle_open");
  });
});
