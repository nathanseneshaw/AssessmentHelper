import { afterEach, expect, test } from "bun:test";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../../App";
import { fakeBackend, resetBackend, signInAs } from "../../test/fakeBackend";

afterEach(() => {
  cleanup();
  resetBackend();
});

test("shows rating distributions, comments and searchable individual responses", async () => {
  fakeBackend({
    "/api/ac-feedback": () =>
      Response.json([
        {
          professorId: 1,
          name: "Alex Example",
          submittedDate: "2026-11-16",
          clarityRating: 5,
          schedulingRating: 4,
          communicationRating: 3,
          organizationRating: 2,
          usefulnessRating: 1,
          overallRating: 5,
          comments: "Helpful process",
        },
        {
          professorId: 2,
          name: "Blair Example",
          submittedDate: "2026-11-17",
          clarityRating: 3,
          schedulingRating: 4,
          communicationRating: 3,
          organizationRating: 2,
          usefulnessRating: 1,
          overallRating: 4,
          comments: null,
        },
      ]),
  });
  signInAs("ac");
  window.history.pushState({}, "", "/ac/feedback");
  render(<App />);
  expect(
    await screen.findByText(
      "2 submitted surveys. Ratings use a 1–5 scale, from strongly disagree to strongly agree.",
    ),
  ).toBeDefined();
  const graph = screen.getByLabelText(
    "Rating distribution for The observation process was clearly explained.",
  );
  expect(within(graph).getAllByText("1 (50%)")).toHaveLength(2);
  expect(screen.getAllByText("Helpful process")).toHaveLength(2);
  fireEvent.change(screen.getByLabelText("Search faculty"), {
    target: { value: "Blair" },
  });
  expect(screen.getByText("Blair Example")).toBeDefined();
  expect(
    screen.queryByText("Alex Example", { selector: "summary" }),
  ).toBeNull();
});

test("explains when the selected cycle has no submissions", async () => {
  fakeBackend({ "/api/ac-feedback": () => Response.json([]) });
  signInAs("ac");
  window.history.pushState({}, "", "/ac/feedback");
  render(<App />);
  expect(
    await screen.findByText(
      "No feedback surveys have been submitted for this cycle.",
    ),
  ).toBeDefined();
});
