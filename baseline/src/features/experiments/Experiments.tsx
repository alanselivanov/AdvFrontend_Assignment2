import { useState } from "react";

import { useStore } from "../../app/Store";

export function Experiments() {
  const { state } = useStore();

  const [model, setModel] = useState("All");

  const rows = state.data.experiments.filter(
    (r) =>
      (state.dataset === "All datasets" || r.dataset === state.dataset) &&
      (model === "All" || r.model === model),
  );

  return (
    <>
      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Anomaly detection methods and representations</h2>

            <p>Saved experiment results · five seeds · percentage metrics</p>
          </div>

          <label className="select-label">
            Model
            <select value={model} onChange={(e) => setModel(e.target.value)}>
              <option>All</option>

              <option>Isolation Forest</option>

              <option>Autoencoder</option>
            </select>
          </label>
        </div>

        <div className="experiment-bars">
          {rows.map((r) => (
            <div className="experiment-row" key={r.model + r.representation}>
              <div>
                <strong>{r.model}</strong>

                <span>{r.representation}</span>
              </div>

              <div className="bar-track">
                <div style={{ width: `${r.recall}%` }} />
              </div>

              <strong>
                {r.recall.toFixed(2)}%<small>Recall</small>
              </strong>
            </div>
          ))}
        </div>
      </article>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Representation comparison</h2>

            <p>Flow features, connection history, and their combination</p>
          </div>

          <span className="tag">Research export</span>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Model</th>

                <th>Representation</th>

                <th>FPR %</th>

                <th>Recall %</th>

                <th>Precision %</th>

                <th>F1 %</th>

                <th>AP %</th>
              </tr>
            </thead>

            <tbody>
              {rows.map((r) => (
                <tr key={r.model + r.representation}>
                  <td>{r.model}</td>

                  <td>{r.representation}</td>

                  <td>{r.fpr.toFixed(2)}</td>

                  <td>{r.recall.toFixed(2)}</td>

                  <td>{r.precision.toFixed(2)}</td>

                  <td>{r.f1.toFixed(2)}</td>

                  <td>{r.ap.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      <div className="notice">
        Source: NIRM/conference/results/history_ablation. Metrics are saved
        research results, not computed from the synthetic alert sample. Scores
        and thresholds across detector families are not directly comparable. See
        the README data provenance section for the exact export.
      </div>
    </>
  );
}
