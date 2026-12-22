import { useState } from "react";

import { useStore } from "../../app/Store";

import { canInvestigate } from "../../domain/permissions";

import { describeEvidence } from "../../domain/evidence";

import { Sparkline } from "../../shared/ui/Chart";

import type { Alert, Status } from "../../domain/types";

export default function Details({
  alert,
  onClose,
}: {
  alert: Alert;
  onClose: () => void;
}) {
  const { state, updateStatus } = useStore();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="panel modal-card"
        role="dialog"
        aria-modal="true"
        aria-label="Event evidence"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
        }}
      >
        <div className="panel-heading">
          <div>
            <span className="eyebrow">NETWORK LOG EVIDENCE</span>
            <h2>
              {alert.id} — {alert.category}
            </h2>
          </div>
          <button autoFocus className="button" onClick={onClose}>
            Close details
          </button>
        </div>
        <div className="notice">
          <strong>Observed values</strong>
          <p>{describeEvidence(alert).observation}</p>
          <strong>Candidate interpretation</strong>
          <p>{describeEvidence(alert).interpretation}</p>
        </div>
        <div className="detail-grid">
          <div>
            <h3>Source history</h3>
            <Sparkline values={alert.history} height={90} />
            <p>
              {alert.connections} prior connections; {alert.uniqueDestinations}{" "}
              destinations.
            </p>
          </div>
          <div>
            <h3>Detection evidence</h3>
            <dl>
              <dt>Source</dt>
              <dd>{alert.source}</dd>
              <dt>Score / threshold</dt>
              <dd>
                {alert.score.toFixed(3)} / {alert.threshold.toFixed(3)}
              </dd>
              <dt>Bytes</dt>
              <dd>{alert.bytes.toLocaleString()}</dd>
            </dl>
          </div>
          <div>
            <h3>Analyst disposition</h3>
            <label>
              Investigation status
              <select
                value={alert.status}
                disabled={
                  pending || !state.user || !canInvestigate(state.user.role)
                }
                onChange={async (e) => {
                  setPending(true);
                  setError("");
                  try {
                    await updateStatus(alert.id, e.target.value as Status);
                  } catch (e) {
                    setError((e as Error).message);
                  } finally {
                    setPending(false);
                  }
                }}
              >
                {["New", "Investigating", "Resolved"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            {pending && <p role="status">Saving…</p>}
            {error && <p role="alert">{error}</p>}
          </div>
        </div>
        <p className="small-note">
          Synthetic scenario. Scores and categories do not confirm compromise.
        </p>
      </section>
    </div>
  );
}
