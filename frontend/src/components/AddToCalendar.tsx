import { useState } from "react";
import {
  type CalendarEvent,
  calendarEventPath,
  downloadIcs,
  googleCalendarUrl,
  observationIcsPath,
  outlookCalendarUrl,
  professorIcsPath,
} from "../api/calendar";
import { useApiResource } from "../api/observations";

const buttonClass =
  "inline-flex items-center rounded-lg border border-line bg-white px-3 py-1.5 font-medium text-sm hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

/** Runs a download and reports a failure, so a click is never silently ignored. */
function useDownload(path: string, filename: string) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run() {
    setBusy(true);
    setError("");
    try {
      await downloadIcs(path, filename);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not download the calendar file.",
      );
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run };
}

function Links({ event, context }: { event: CalendarEvent; context: string }) {
  const ics = useDownload(
    observationIcsPath(event.observationId),
    `observation-${event.observationId}.ics`,
  );
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <a
        className={buttonClass}
        href={googleCalendarUrl(event)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Add ${context} to Google Calendar`}
      >
        Google Calendar
      </a>
      <a
        className={buttonClass}
        href={outlookCalendarUrl(event)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Add ${context} to Outlook`}
      >
        Outlook
      </a>
      <button
        type="button"
        className={buttonClass}
        disabled={ics.busy}
        aria-label={`Download ${context} as an .ics file`}
        onClick={ics.run}
      >
        {ics.busy ? "Downloading…" : "Apple / other (.ics)"}
      </button>
      {ics.error && (
        <p role="alert" className="w-full text-brand-red text-sm">
          {ics.error}
        </p>
      )}
    </div>
  );
}

/**
 * "Add to calendar" for one scheduled observation. The entry is only fetched once the menu is opened, so a list of
 * observations does not make a request per row.
 */
export function AddToCalendar({
  observationId,
  context,
}: {
  observationId: number;
  /** What the observation is, for screen readers: "the CS 1337.001 observation of Ada Lovelace". */
  context: string;
}) {
  const [open, setOpen] = useState(false);
  const { data, error, reload } = useApiResource<CalendarEvent>(
    open ? calendarEventPath(observationId) : null,
  );
  return (
    <div className="mt-2">
      <button
        type="button"
        className={buttonClass}
        aria-expanded={open}
        aria-label={`Add ${context} to your calendar`}
        onClick={() => setOpen((o) => !o)}
      >
        Add to calendar
      </button>
      {open &&
        (error ? (
          <p role="alert" className="mt-2 text-brand-red text-sm">
            {error}{" "}
            <button type="button" className="underline" onClick={reload}>
              Retry
            </button>
          </p>
        ) : !data ? (
          <p role="status" className="mt-2 text-sm">
            Loading calendar entry...
          </p>
        ) : (
          <Links event={data} context={context} />
        ))}
    </div>
  );
}

/** One button that downloads every scheduled, uncompleted observation of this professor as a single .ics file. */
export function DownloadAllCalendar({ professorId }: { professorId: number }) {
  const ics = useDownload(
    professorIcsPath(professorId),
    "assessment-helper-observations.ics",
  );
  return (
    <div className="mb-4">
      <button
        type="button"
        className={buttonClass}
        disabled={ics.busy}
        onClick={ics.run}
      >
        {ics.busy ? "Downloading…" : "Download all as calendar file (.ics)"}
      </button>
      {ics.error && (
        <p role="alert" className="mt-2 text-brand-red text-sm">
          {ics.error}
        </p>
      )}
    </div>
  );
}
