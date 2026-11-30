import { beforeEach, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { invoke } from "../../core/tauri";
import { useTodos } from "../../core/todos";
import { fetchReviewRequests } from "../../automations/githubReviews";
import todosWidget from "../todos";

vi.mock("../../core/tauri", () => ({ invoke: vi.fn(async () => null), listen: vi.fn(async () => () => {}), emit: vi.fn(async () => {}) }));

beforeEach(() => {
  vi.mocked(invoke).mockReset();
  vi.mocked(invoke).mockResolvedValue(null);
  useTodos.setState({ items: [] });
});

it("adds, toggles, deletes, and clears todos", () => {
  const Card = todosWidget.Card!;
  render(<Card data={null} status="ready" />);
  fireEvent.change(screen.getByLabelText("New task"), { target: { value: "Write tests" } });
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  expect(useTodos.getState().items).toHaveLength(1);

  render(<todosWidget.Tile data={null} status="ready" />);
  fireEvent.click(screen.getAllByRole("button", { name: "Complete Write tests" })[0]);
  expect(useTodos.getState().items[0].done).toBe(true);

  fireEvent.click(screen.getByRole("button", { name: "Clear done" }));
  expect(useTodos.getState().items).toHaveLength(0);
});

it("fetches GitHub review requests when token exists and deduplicates them", async () => {
  vi.mocked(invoke).mockImplementation(async (cmd) => {
    if (cmd === "secret_has") return true;
    if (cmd === "http_get") {
      return {
        status: 200,
        body: JSON.stringify({
          items: [{ id: 99, number: 12, title: "Fix glass", html_url: "https://github.com/a/b/pull/12", repository_url: "https://api.github.com/repos/a/b" }],
        }),
      };
    }
    return null;
  });

  const reviews = await fetchReviewRequests();
  expect(reviews).toHaveLength(1);
  useTodos.getState().upsertGithubReviews(reviews);
  useTodos.getState().upsertGithubReviews(reviews);
  expect(useTodos.getState().items).toHaveLength(1);
  expect(useTodos.getState().items[0].text).toContain("a/b#12");
});
