import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SAMPLE_GITHUB_NOTIFICATIONS, SAMPLE_GITHUB_OVERVIEW } from "../../providers/github";
import { SAMPLE_GMAIL } from "../../providers/gmail";
import { GithubOverviewTile } from "../github-overview";
import { GithubTile } from "../github";
import { GmailCard, GmailTile } from "../gmail";

vi.mock("../../core/tauri", () => ({
  invoke: vi.fn(async () => false),
  listen: vi.fn(async () => () => {}),
  emit: vi.fn(async () => {}),
}));

describe("Online & Mail 8.2 widgets", () => {
  it("renders Gmail tile and filters messages in card", () => {
    render(<GmailTile data={SAMPLE_GMAIL} status="ready" preview />);
    expect(screen.getByText("14")).toBeTruthy();

    render(<GmailCard data={SAMPLE_GMAIL} status="ready" />);
    expect(screen.getByText("Your Stripe payout is on the way")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Starred" }));
    expect(screen.getByText("API Credentials")).toBeTruthy();
  });

  it("renders GitHub notifications and GitHub Overview tiles", () => {
    render(<GithubTile data={SAMPLE_GITHUB_NOTIFICATIONS} status="ready" preview />);
    render(<GithubOverviewTile data={SAMPLE_GITHUB_OVERVIEW} status="ready" preview />);
    expect(screen.getByText(/Unread · octocat/)).toBeTruthy();
    expect(screen.getByText("428")).toBeTruthy();
  });
});
