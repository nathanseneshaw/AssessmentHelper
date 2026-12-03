import { expect, test } from "bun:test";
import {
  type CalendarEvent,
  googleCalendarUrl,
  outlookCalendarUrl,
} from "./calendar";

const timed: CalendarEvent = {
  observationId: 7,
  title: "Observe Ada Lovelace: CS 1337.001",
  description: "Intro to Programming\nYour role: Observer",
  location: "ECSS 2.201",
  allDay: false,
  date: null,
  start: "2026-11-04T14:30:00Z",
  end: "2026-11-04T15:45:00Z",
};
const allDay: CalendarEvent = {
  ...timed,
  allDay: true,
  date: "2026-12-31",
  start: null,
  end: null,
};

test("the Google link carries the title, UTC times and location", () => {
  const url = new URL(googleCalendarUrl(timed));
  expect(url.origin + url.pathname).toBe(
    "https://calendar.google.com/calendar/render",
  );
  expect(url.searchParams.get("action")).toBe("TEMPLATE");
  expect(url.searchParams.get("text")).toBe(timed.title);
  expect(url.searchParams.get("dates")).toBe(
    "20261104T143000Z/20261104T154500Z",
  );
  expect(url.searchParams.get("location")).toBe("ECSS 2.201");
});

test("an all-day Google event ends the next day, across a year end", () => {
  const url = new URL(googleCalendarUrl(allDay));
  expect(url.searchParams.get("dates")).toBe("20261231/20270101");
});

test("the Outlook link carries ISO instants and leaves out a missing location", () => {
  const url = new URL(outlookCalendarUrl({ ...timed, location: null }));
  expect(url.searchParams.get("startdt")).toBe("2026-11-04T14:30:00.000Z");
  expect(url.searchParams.get("enddt")).toBe("2026-11-04T15:45:00.000Z");
  expect(url.searchParams.has("location")).toBe(false);
});

test("an all-day Outlook event uses dates and the allday flag", () => {
  const url = new URL(outlookCalendarUrl(allDay));
  expect(url.searchParams.get("startdt")).toBe("2026-12-31");
  expect(url.searchParams.get("enddt")).toBe("2027-01-01");
  expect(url.searchParams.get("allday")).toBe("true");
});
