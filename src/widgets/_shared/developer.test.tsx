import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { SAMPLE_LINEAR, SAMPLE_RESEND, SAMPLE_SUPABASE } from "../../providers/developer";
import { LinearTile } from "../linear";
import { ResendTile } from "../resend";
import { SupabaseTile } from "../supabase";

vi.mock("../../core/tauri", () => ({
  invoke: vi.fn(async () => false),
  listen: vi.fn(async () => () => {}),
  emit: vi.fn(async () => {}),
}));

describe("Developer 7.2 widgets", () => {
  it("renders Resend, Linear, and Supabase tiles", () => {
    render(<ResendTile data={SAMPLE_RESEND} status="ready" preview />);
    render(<LinearTile data={SAMPLE_LINEAR} status="ready" preview />);
    render(<SupabaseTile data={SAMPLE_SUPABASE} status="ready" preview />);
    expect(screen.getByText(/emails · 7 days/)).toBeTruthy();
    expect(screen.getByText(/assigned · 2 in progress/)).toBeTruthy();
    expect(screen.getByText(/API requests · 24 hours/)).toBeTruthy();
  });
});
