import { Activity, ShieldAlert, Radar, Network } from "lucide-react";

import { useStore } from "../../app/Store";

import { selectAlerts, summarize } from "../../domain/analytics";

import { Sparkline } from "../../shared/ui/Chart";

export function Overview({
  onAlert,

  onViewAlerts,
}: {
  onAlert: (id: string) => void;

  onViewAlerts: () => void;
}) {
  const { state } = useStore();

  const alerts = selectAlerts(state.data.alerts, state.dataset);

  const stats = summarize(alerts);

  const cards = [
    {
      label: "Flagged flows",

      value: stats.total,

      icon: Activity,

      caption: "In the demonstration sample",
    },

    {
      label: "Open investigations",

      value: stats.open,

      icon: Radar,

      caption: "New and investigating",
    },

    {
      label: "High priority",

      value: stats.high,

      icon: ShieldAlert,

      caption: "For analyst review",
    },

    {
      label: "Distinct sources",

      value: stats.sources,

      icon: Network,

      caption: "Among flagged flows",
    },
  ];

  return (
    <>
      <div className="metrics">
        {cards.map((c, i) => (
          <article className="metric" key={c.label}>
            <div className="metric-label">
              {c.label}

              <c.icon size={19} />
            </div>

            <strong>{c.value.toLocaleString()}</strong>

            <span>{c.caption}</span>

            <div className="mini-chart">
              <Sparkline
                values={[3, 5, 4, 8, 6, 8, 7, 11, 9, 13, 12, 16].map(
                  (v) => v + (i % 2) * 3,
                )}

                color={i === 2 ? "#e7a24c" : "#13a38b"}
              />
            </div>
          </article>
        ))}
      </div>

      <div className="overview-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Connection activity</h2>

              <p>Source history in consecutive 60-second windows</p>
            </div>

            <span className="tag">Synthetic sample</span>
          </div>

          <div className="legend">
            <i /> 10.0.4.12 <i className="blue" /> 10.0.4.28
          </div>

          <div className="activity-chart">
            <div className="axis">
              <span>240</span>

              <span>160</span>

              <span>80</span>

              <span>0</span>
            </div>

            <div className="plot">
              <div className="gridlines" />

              <Sparkline
                height={180}

                values={[
                  18, 22, 16, 27, 25, 18, 30, 25, 40, 32, 45, 70, 160, 110, 170,

                  220, 140, 70, 55, 42, 60, 90, 65, 42,
                ]}
              />

              <div className="second-line">
                <Sparkline
                  height={180}

                  color="#7b8ef5"

                  values={[
                    10, 15, 20, 15, 18, 10, 12, 16, 20, 15, 25, 32, 30, 35, 50,

                    45, 70, 50, 45, 36, 40, 33, 30, 25,
                  ].map((v) => v * 3)}
                />
              </div>
            </div>
          </div>

          <div className="x-axis">
            <span>09:00</span>

            <span>09:05</span>

            <span>09:10</span>

            <span>09:15</span>

            <span>09:20 UTC</span>
          </div>
        </article>

        <article className="panel context-panel">
          <span className="eyebrow">RESEARCH CONTEXT</span>

          <h2>
            From log anomalies
            <br />
            to behavioral evidence.
          </h2>

          <p>
            Review frequency, destination diversity and transfer volume as
            potential behavioral indicators of compromise.
          </p>

          <div className="context-stat">
            <strong>4</strong>

            <span>Illustrative behavior categories</span>
          </div>

          <div className="context-stat">
            <strong>2</strong>

            <span>Detector families compared</span>
          </div>

          <span className="small-note">
            An anomaly is evidence for review, not a confirmed compromise.
          </span>
        </article>
      </div>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Priority review queue</h2>

            <p>Highest scoring flows in the selected dataset</p>
          </div>

          <button className="text-button" onClick={onViewAlerts}>
            View all alerts
          </button>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Flow / source</th>

                <th>Behavior</th>

                <th>History / 60s</th>

                <th>Anomaly score</th>

                <th>Priority</th>

                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {[...alerts]

                .sort((a, b) => b.score - a.score)

                .slice(0, 4)

                .map((a) => (
                  <tr key={a.id}>
                    <td>
                      <button
                        className="table-link"

                        onClick={() => onAlert(a.id)}
                      >
                        {a.source}
                      </button>

                      <small>{a.id}</small>
                    </td>

                    <td>{a.category}</td>

                    <td>{a.connections} connections</td>

                    <td>
                      <span className="score">{a.score.toFixed(3)}</span>
                    </td>

                    <td>
                      <span className={`badge ${a.severity.toLowerCase()}`}>
                        {a.severity}
                      </span>
                    </td>

                    <td>
                      <span className="status">{a.status}</span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </article>
    </>
  );
}
