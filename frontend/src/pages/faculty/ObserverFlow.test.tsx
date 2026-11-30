import { afterEach, beforeEach, expect, type Mock, test } from "bun:test";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../../App";
import type { FacultyState } from "../../api/observerEligibility";
import { dashboard } from "../../test/facultyDashboardFixtures";
import { fakeBackend, resetBackend, signInAs } from "../../test/fakeBackend";
import { faculty, section, signup } from "../../test/observerFixtures";

let state: FacultyState;
let sent: { path: string; body: Record<string, unknown> }[];

beforeEach(() => {
  state = structuredClone(faculty);
  sent = [];
  fakeBackend({
    "/api/observer-eligibility/faculty/1/requests/7/dates": () =>
      Response.json(["2026-11-03", "2026-11-05"]),
    "/api/observer-eligibility/faculty/1": () => Response.json(state),
    "/api/professors/1/observations": () => Response.json([]),
    "/api/professors/1/dashboard": () => Response.json(dashboard),
    "/api/observer-eligibility/faculty/1/requests/7/select": (_init, url) => {
      sent.push({ path: url.pathname, body: {} });
      if (state.outgoing[0]) state.outgoing[0].status = "CONFIRMED";
      return new Response(null, { status: 204 });
    },
    "/api/observer-eligibility/faculty/1/requests/7/schedule": (init, url) => {
      const body = JSON.parse(String(init?.body));
      sent.push({ path: url.pathname, body });
      if (state.incoming[0])
        state.incoming[0].observationDate = body.observationDate;
      return new Response(null, { status: 204 });
    },
    "/api/observer-eligibility/faculty/1/requests/7/respond": (init, url) => {
      const body = JSON.parse(String(init?.body));
      sent.push({ path: url.pathname, body });
      const r = state.incoming[0];
      if (r) {
        r.status = body.accept ? "CONFIRMED" : "DECLINED";
        r.observationDate = body.observationDate;
      }
      return new Response(null, { status: 204 });
    },
  });
  signInAs("professor", { professorId: 1, name: "Professor 1" });
});

afterEach(() => {
  cleanup();
  resetBackend();
});

function open(path: string) {
  window.history.pushState({}, "", path);
  render(<App />);
}

test("selecting an observer requires confirmation and can be cancelled", async () => {
  state.signup = { ...signup, released: true };
  state.outgoing = [
    {
      requestId: 7,
      signupId: 1,
      professorId: 2,
      observeeName: "Professor 1",
      observerName: "Professor 2",
      section,
      windowStart: "2026-11-01",
      windowEnd: "2026-11-10",
      status: "OFFERED",
      observationDate: "2026-11-03",
    },
  ];
  open("/faculty/accepted-observers");
  fireEvent.click(
    await screen.findByRole("button", { name: "Select Observer" }),
  );
  expect(screen.getByText(/This choice is final/)).toBeDefined();
  expect(sent).toEqual([]);
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(sent).toEqual([]);
  fireEvent.click(screen.getByRole("button", { name: "Select Observer" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm Selection" }));
  await screen.findByText(/Selected: Professor 2/);
  expect(sent).toHaveLength(1);
});

function pendingRequest() {
  state.incoming = [
    {
      requestId: 7,
      signupId: 2,
      professorId: 1,
      observeeName: "Professor 8",
      observerName: "Professor 1",
      section,
      windowStart: "2026-11-01",
      windowEnd: "2026-11-10",
      status: "PENDING",
    },
  ];
}

test("observer can accept a request with a date and sees it accepted", async () => {
  pendingRequest();
  open("/faculty/requests");
  fireEvent.click(await screen.findByRole("button", { name: "Accept" }));
  fireEvent.change(await screen.findByLabelText("Observation date"), {
    target: { value: "2026-11-03" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Accept & Propose Date" }),
  );

  const accepted = (
    await screen.findByRole("heading", {
      name: "Accepted / Assigned Requests (1)",
    })
  ).closest("section");
  if (!accepted) throw Error("Missing accepted section");
  expect(within(accepted).getByText(/Professor 8/)).toBeDefined();
  expect(sent).toEqual([
    {
      path: "/api/observer-eligibility/faculty/1/requests/7/respond",
      body: { accept: true, observationDate: "2026-11-03" },
    },
  ]);
});

test("observer can decline a request", async () => {
  pendingRequest();
  open("/faculty/requests");
  fireEvent.click(await screen.findByRole("button", { name: "Decline" }));
  await screen.findByRole("heading", { name: "Declined Requests (1)" });
  expect(sent[0]?.body).toEqual({ accept: false });
});

test("an AC-assigned observer chooses a date, and the request stops counting as pending", async () => {
  pendingRequest();
  const request = state.incoming[0];
  if (!request) throw Error("Missing request");
  request.status = "CONFIRMED";
  request.assignedByAc = true;
  open("/faculty");
  fireEvent.click(
    await screen.findByRole("link", { name: "Observer Requests (1 pending)" }),
  );
  await screen.findByText("Assigned by AC");
  expect(screen.queryByRole("button", { name: "Accept" })).toBeNull();

  fireEvent.click(
    screen.getByRole("button", { name: "Choose Observation Date" }),
  );
  fireEvent.change(await screen.findByLabelText("Observation date"), {
    target: { value: "2026-11-05" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Save Observation Date" }),
  );
  await screen.findByText(/Observation scheduled: 2026-11-05/);
  expect(sent).toEqual([
    {
      path: "/api/observer-eligibility/faculty/1/requests/7/schedule",
      body: { observationDate: "2026-11-05" },
    },
  ]);
  await screen.findByRole("link", { name: "Observer Requests (0 pending)" });
});

test("the dashboard lists notifications with their times", async () => {
  state.notifications = [1, 2].map((id) => ({
    notificationId: id,
    message: `Notification ${id}`,
    createdAt: "2026-10-21T10:30:00-05:00",
  }));
  open("/faculty");
  const history = await screen.findByRole("list", {
    name: "Notification history",
  });
  expect(within(history).getByText("Notification 2")).toBeDefined();
  expect(
    within(history).getAllByText("Oct 21, 2026, 10:30 AM CT"),
  ).toHaveLength(2);
});

test("generated observers stay disabled until the committee sends the list", async () => {
  state.signup = { ...signup, released: false };
  open("/faculty");
  await screen.findByText("Professor 1", { selector: "p.font-semibold" });
  expect(
    (
      screen.getByRole("button", {
        name: "View Generated Observers",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);

  cleanup();
  state.signup = { ...signup, released: true };
  open("/faculty");
  fireEvent.click(
    await screen.findByRole("link", { name: "View Generated Observers" }),
  );
  expect(window.location.pathname).toBe("/faculty/observers");
});

test("sessions without a faculty profile load nothing instead of using another professor", async () => {
  signInAs("professor", { professorId: null });
  open("/faculty/requests");
  await screen.findByText(/Your session has no faculty profile/);
  await screen.findByText(/This account has no faculty profile/);
  const observerCalls = (
    globalThis.fetch as unknown as Mock<typeof fetch>
  ).mock.calls.filter(([input]) =>
    String(input).includes("/api/observer-eligibility/"),
  );
  expect(observerCalls).toHaveLength(0);
});
