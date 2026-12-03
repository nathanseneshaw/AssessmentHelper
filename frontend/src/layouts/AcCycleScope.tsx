import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { apiFetch } from "../api/client";
import { setSelectedCycle } from "../api/cycleSelection";
import {
  type CycleDates,
  CycleDatesDialog,
} from "../pages/ac/CycleDatesDialog";
import { CycleFilesDialog } from "../pages/ac/CycleFilesDialog";
import { CycleSetupDialog } from "../pages/ac/CycleSetupDialog";
import { CycleReadOnlyContext } from "./CycleAccess";

interface CycleOption extends CycleDates {
  period: "PAST" | "CURRENT" | "UPCOMING" | "UNAVAILABLE";
}

const PERIOD_BADGES: Record<
  CycleOption["period"],
  { label: string; className: string }
> = {
  CURRENT: { label: "Current", className: "bg-mist text-brand-green" },
  UPCOMING: { label: "Upcoming", className: "bg-peach text-brand-orange" },
  PAST: { label: "Past", className: "bg-btn-light text-ink/70" },
  UNAVAILABLE: { label: "Unavailable", className: "bg-red-50 text-brand-red" },
};

function PeriodBadge({ period }: { period: CycleOption["period"] }) {
  const badge = PERIOD_BADGES[period];
  return (
    <span
      className={`rounded-full px-2 py-0.5 font-medium text-xs ${badge.className}`}
    >
      {badge.label}
    </span>
  );
}

export function AcCycleScope({
  children,
  pickerSlot,
}: {
  children: ReactNode;
  pickerSlot?: HTMLElement | null;
}) {
  const [cycles, setCycles] = useState<CycleOption[] | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [setupOpen, setSetupOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  const [revision, setRevision] = useState(0);
  const menu = useRef<HTMLDetailsElement>(null);
  const [readiness, setReadiness] = useState<{
    cycleId: number;
    period: CycleOption["period"];
    state: string;
    reason: string | null;
  } | null>(null);

  const load = useCallback(async (preferred?: number) => {
    try {
      const result = await apiFetch<CycleOption[]>("/api/ac/cycles");
      setCycles(result);
      setSelectedId(
        preferred && result.some((cycle) => cycle.cycleId === preferred)
          ? preferred
          : (result.find((cycle) => cycle.period === "CURRENT")?.cycleId ??
              null),
      );
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not load evaluation cycles.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    return () => setSelectedCycle(null);
  }, [load]);

  useEffect(() => {
    const refresh = () => void load(selectedId ?? undefined);
    window.addEventListener("focus", refresh);
    const timer = window.setInterval(refresh, 60000);
    return () => {
      window.removeEventListener("focus", refresh);
      window.clearInterval(timer);
    };
  }, [selectedId, load]);

  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      const details = menu.current;
      if (details?.open && !details.contains(event.target as Node)) {
        details.open = false;
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      const details = menu.current;
      if (details?.open && event.key === "Escape") {
        details.open = false;
        details.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const selected =
    cycles?.find((cycle) => cycle.cycleId === selectedId) ?? null;
  const selectedPeriod = selected?.period;
  // Revision reloads readiness after editing the selected cycle.
  // biome-ignore lint/correctness/useExhaustiveDependencies: revision triggers a refresh.
  useEffect(() => {
    setReadiness(null);
    if (selectedId === null || !selectedPeriod) return;
    const controller = new AbortController();
    apiFetch<{ state: string; reason: string | null }>(
      `/api/ac/cycles/${selectedId}/readiness`,
      { signal: controller.signal },
    )
      .then((result) =>
        setReadiness({
          cycleId: selectedId,
          period: selectedPeriod,
          ...result,
        }),
      )
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setReadiness({
            cycleId: selectedId,
            period: selectedPeriod,
            state: "ERROR",
            reason:
              cause instanceof Error
                ? cause.message
                : "Could not check cycle readiness.",
          });
      });
    return () => controller.abort();
  }, [selectedId, revision, selectedPeriod]);

  const checked =
    readiness?.cycleId === selectedId && readiness?.period === selected?.period
      ? readiness
      : null;
  setSelectedCycle(
    selected
      ? {
          cycleId: selected.cycleId,
          period: checked?.state === "FAILED" ? "PAST" : selected.period,
        }
      : null,
  );

  const closeMenu = () => {
    if (menu.current) menu.current.open = false;
  };
  const menuItem = "block w-full rounded px-3 py-2 text-left hover:bg-mist";
  const bannerButton =
    "rounded-md border border-line bg-white px-3 py-1 text-ink hover:bg-mist";
  const current = cycles?.find((cycle) => cycle.period === "CURRENT");

  if (loading) return <p role="status">Loading evaluation cycles…</p>;
  const picker = (
    <details ref={menu} className="group relative text-sm">
      <summary
        aria-label="Evaluation cycle"
        className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-ink hover:bg-mist [&::-webkit-details-marker]:hidden"
      >
        {selected ? (
          <>
            {selected.term} {selected.year}{" "}
            <PeriodBadge period={selected.period} />
          </>
        ) : (
          "No current evaluation cycle"
        )}
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4 text-muted transition-transform group-open:rotate-180"
        >
          <path d="m5 8 5 5 5-5" />
        </svg>
      </summary>
      <div className="absolute left-0 z-20 mt-1 w-max min-w-full rounded-lg border border-line bg-white p-1 text-ink shadow-lg">
        {cycles?.map((cycle) => (
          <button
            key={cycle.cycleId}
            type="button"
            aria-pressed={selectedId === cycle.cycleId}
            className={`${menuItem} flex items-center justify-between gap-6 aria-pressed:bg-mist aria-pressed:font-medium`}
            onClick={() => {
              setSelectedId(cycle.cycleId);
              closeMenu();
            }}
          >
            {cycle.term} {cycle.year} <PeriodBadge period={cycle.period} />
          </button>
        ))}
        <div className="mt-1 border-line border-t pt-1">
          <button
            type="button"
            className={`${menuItem} text-brand-green`}
            onClick={() => {
              closeMenu();
              setSetupOpen(true);
            }}
          >
            + Create New Upcoming Cycle
          </button>
        </div>
      </div>
    </details>
  );

  return (
    <>
      {pickerSlot ? createPortal(picker, pickerSlot) : picker}
      {error && (
        <p role="alert" className="mb-4 text-brand-red">
          {error}
        </p>
      )}
      {(selected?.period === "PAST" || selected?.period === "UPCOMING") && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-peach px-4 py-3 text-sm">
          <p>
            <span className="font-semibold">
              {selected.term} {selected.year}
            </span>{" "}
            {selected.period === "PAST"
              ? "is a past cycle."
              : "begins in a future semester."}
          </p>
          <div className="flex flex-wrap gap-2">
            {selected.period === "UPCOMING" && (
              <>
                <button
                  type="button"
                  className={bannerButton}
                  onClick={() => setEditOpen(true)}
                >
                  Edit Cycle Dates
                </button>
                <button
                  type="button"
                  className={bannerButton}
                  onClick={() => setFilesOpen(true)}
                >
                  Replace Cycle Files
                </button>
              </>
            )}
            {current && (
              <button
                type="button"
                className={bannerButton}
                onClick={() => setSelectedId(current.cycleId)}
              >
                Back to {current.term} {current.year}
              </button>
            )}
          </div>
        </div>
      )}
      {checked?.reason && (
        <p role="alert" className="mb-4 text-sm text-brand-red">
          {checked.state === "FAILED"
            ? "This cycle failed readiness and cannot open. "
            : "Cycle needs attention: "}
          {checked.reason}
        </p>
      )}
      {selected && !checked ? (
        <p role="status">Checking cycle readiness…</p>
      ) : selected &&
        checked &&
        !["FAILED", "ERROR"].includes(checked.state) ? (
        <CycleReadOnlyContext.Provider value={selected.period !== "CURRENT"}>
          <div key={`${selected.cycleId}-${revision}`}>{children}</div>
        </CycleReadOnlyContext.Provider>
      ) : selected ? null : (
        <p>
          No current evaluation cycle. Select an existing cycle or create an
          upcoming one.
        </p>
      )}
      {setupOpen && (
        <CycleSetupDialog
          onClose={() => setSetupOpen(false)}
          onCreated={(id) => {
            setSetupOpen(false);
            void load(id);
          }}
        />
      )}
      {editOpen && selected && (
        <CycleDatesDialog
          cycle={selected}
          onClose={() => setEditOpen(false)}
          onSaved={() => {
            setEditOpen(false);
            setRevision((value) => value + 1);
            void load(selected.cycleId);
          }}
        />
      )}
      {filesOpen && selected && (
        <CycleFilesDialog
          cycleId={selected.cycleId}
          label={`${selected.term} ${selected.year}`}
          onClose={() => setFilesOpen(false)}
          onSaved={() => {
            setFilesOpen(false);
            setRevision((value) => value + 1);
            void load(selected.cycleId);
          }}
        />
      )}
    </>
  );
}
