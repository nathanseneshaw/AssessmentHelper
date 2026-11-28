import { useEffect, useRef, useState } from "react";
import {
  type FacultyState,
  observerButton,
  observerChanged,
  postObserver,
  useObserverData,
} from "../../api/observerEligibility";
import { useAuth } from "../../auth/AuthContext";
import { Modal } from "../../components/Modal";

export function FacultyAcceptedObservers() {
  const { user } = useAuth();
  const id = user?.professorId;
  const { data, error } = useObserverData<FacultyState>(
    id ? `/faculty/${id}` : null,
  );
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const confirmHeading = useRef<HTMLHeadingElement>(null);
  const requests =
    data?.outgoing?.filter((r) => r.signupId === data.signup?.signupId) ?? [];
  const selected = requests.find((r) => r.status === "CONFIRMED");
  const offers = requests.filter((r) => r.status === "OFFERED");
  const confirming = offers.find((r) => r.requestId === confirmId);
  const confirmingId = confirming?.requestId;
  useEffect(() => {
    if (confirmingId !== undefined) confirmHeading.current?.focus();
  }, [confirmingId]);
  async function select(requestId: number) {
    if (!id || busy) return;
    setBusy(true);
    setFailure("");
    try {
      await postObserver(`/faculty/${id}/requests/${requestId}/select`);
      setConfirmId(null);
      observerChanged();
    } catch (cause) {
      setFailure(
        cause instanceof Error ? cause.message : "Unable to select observer.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title="Accepted Observers"
      subtitle="Select one observer. Your choice is final."
    >
      {(error || failure) && (
        <p role="alert" className="text-brand-red">
          {failure || error}
        </p>
      )}
      {!data ? (
        <p>Loading accepted observers...</p>
      ) : selected ? (
        <p>
          Selected: {selected.observerName} — {selected.observationDate} at{" "}
          {selected.section.startTime.slice(0, 5)}
        </p>
      ) : confirming ? (
        <section
          aria-labelledby="confirm-observer-heading"
          className="space-y-4 rounded-lg border border-line bg-mist p-4"
        >
          <h3
            id="confirm-observer-heading"
            ref={confirmHeading}
            tabIndex={-1}
            className="font-semibold"
          >
            Confirm observer selection
          </h3>
          <p>
            Select {confirming.observerName} for {confirming.observationDate} at{" "}
            {confirming.section.startTime.slice(0, 5)}? This choice is final.
            Other offers and pending requests will be closed.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              disabled={busy}
              className={observerButton}
              onClick={() => void select(confirming.requestId)}
            >
              {busy ? "Confirming..." : "Confirm Selection"}
            </button>
            <button
              type="button"
              disabled={busy}
              className="rounded-lg border border-line px-5 py-3 text-sm"
              onClick={() => setConfirmId(null)}
            >
              Cancel
            </button>
          </div>
        </section>
      ) : offers.length === 0 ? (
        <p>No accepted offers are available.</p>
      ) : (
        <div className="space-y-3">
          {offers.map((offer) => (
            <div
              key={offer.requestId}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line p-4"
            >
              <p>
                {offer.observerName} — {offer.observationDate} at{" "}
                {offer.section.startTime.slice(0, 5)}
              </p>
              <button
                type="button"
                disabled={busy}
                className={observerButton}
                onClick={() => {
                  setFailure("");
                  setConfirmId(offer.requestId);
                }}
              >
                Select Observer
              </button>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
