import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { invoke } from "../../core/tauri";
import { CommandsCard, CommandsTile } from "../commands";
import { SearchCard, SearchTile } from "../search";

vi.mock("../../core/tauri", () => ({
  invoke: vi.fn(async (cmd: string) => {
    if (cmd === "search_apps") return [{ id: "app:notepad", name: "Notepad", kind: "app", detail: null }];
    return [];
  }),
  listen: vi.fn(async () => () => {}),
  emit: vi.fn(async () => {}),
}));

describe("Apps & Files 5.4 Search & Commands", () => {
  it("renders Search tile and searches web or opens local path", () => {
    render(<SearchTile />);
    expect(screen.getByText("Search or open")).toBeTruthy();

    render(<SearchCard data={null} status="ready" />);
    const input = screen.getByLabelText("Search or open");
    fireEvent.change(input, { target: { value: "C:\\Users" } });
    fireEvent.submit(input.closest("form")!);
    expect(invoke).toHaveBeenCalledWith("open_local_path", { path: "C:\\Users" });

    fireEvent.change(input, { target: { value: "tauri docs" } });
    fireEvent.submit(input.closest("form")!);
    expect(invoke).toHaveBeenCalledWith("search_web", { query: "tauri docs" });
  });

  it("renders Commands tile and runs built-in command", () => {
    render(<CommandsTile />);
    expect(screen.getByText("Run a command")).toBeTruthy();

    render(<CommandsCard data={null} status="ready" />);
    const input = screen.getByLabelText("Run command");
    fireEvent.change(input, { target: { value: "desktop" } });
    fireEvent.submit(input.closest("form")!);
    expect(invoke).toHaveBeenCalledWith("show_desktop");
  });
});
