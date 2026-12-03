import { apiFetchBlob } from "./client";

/** One scheduled observation as a calendar entry, as the backend's CalendarEvent. Instants are UTC ISO strings. */
export interface CalendarEvent {
  observationId: number;
  title: string;
  description: string | null;
  location: string | null;
  allDay: boolean;
  /** "2026-11-04", set only for an all-day event. */
  date: string | null;
  /** "2026-11-04T14:30:00Z", set only for a timed event. */
  start: string | null;
  end: string | null;
}

export const calendarEventPath = (observationId: number) =>
  `/api/observations/${observationId}/calendar-event`;
export const observationIcsPath = (observationId: number) =>
  `/api/observations/${observationId}/calendar.ics`;
export const professorIcsPath = (professorId: number) =>
  `/api/professors/${professorId}/calendar.ics`;

/** "2026-11-04T14:30:00.000Z" → "20261104T143000Z", the form Google Calendar expects. */
const compactInstant = (instant: string) =>
  new Date(instant).toISOString().replace(/[-:]|\.\d{3}/g, "");

/** "2026-11-04" plus a number of days → "20261105". Done in UTC so no time zone can move the day. */
function compactDay(date: string, plusDays = 0) {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + plusDays))
    .toISOString()
    .slice(0, 10)
    .replaceAll("-", "");
}

/** A link that opens Google Calendar's "new event" page with this event filled in. */
export function googleCalendarUrl(event: CalendarEvent) {
  const dates =
    event.allDay && event.date
      ? `${compactDay(event.date)}/${compactDay(event.date, 1)}`
      : `${compactInstant(event.start ?? "")}/${compactInstant(event.end ?? "")}`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates,
  });
  if (event.description) params.set("details", event.description);
  if (event.location) params.set("location", event.location);
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** A link that opens Outlook on the web's "new event" page with this event filled in. */
export function outlookCalendarUrl(event: CalendarEvent) {
  const params = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: event.title,
  });
  if (event.allDay && event.date) {
    params.set("startdt", event.date);
    params.set(
      "enddt",
      compactDay(event.date, 1).replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3"),
    );
    params.set("allday", "true");
  } else {
    params.set("startdt", new Date(event.start ?? "").toISOString());
    params.set("enddt", new Date(event.end ?? "").toISOString());
  }
  if (event.description) params.set("body", event.description);
  if (event.location) params.set("location", event.location);
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params}`;
}

/** Fetches an .ics file with the signed-in session, then hands it to the browser as a download. */
export async function downloadIcs(path: string, filename: string) {
  const blob = await apiFetchBlob(path);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
