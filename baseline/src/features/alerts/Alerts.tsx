import { useState } from "react";

import { useStore } from "../../app/Store";

import { filterLogs } from "../../../../shared/domain/logs";

import { LogRow } from "./LogRow";

import Details from "./Details";

export function Alerts({
  selected,
  onSelect,
}: {
  selected: string | null;
  onSelect: (id: string | null) => void;
}) {
  const { state } = useStore();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("id");

  const rows = filterLogs(state.data.alerts, {
    query,
    dataset: state.dataset,
    status,
    category,
    sort,
  });

  const categories = [...new Set(state.data.alerts.map((a) => a.category))];

  const alert = state.data.alerts.find((a) => a.id === selected);

  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "filtered-network-logs.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Network log review</h2>
            <p>5,000 synthetic records · search, filter and investigate</p>
          </div>
          <button className="button" onClick={download}>
            Export JSON
          </button>
        </div>
        <div className="log-toolbar">
          <label className="search">
            <input
              aria-label="Search alerts"
              placeholder="Search IP, behavior or flow ID"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label className="select-label">
            Status
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {["All", "New", "Investigating", "Resolved"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="select-label">
            Behavioral category
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option>All</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="select-label">
            Sort
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="id">Event ID</option>
              <option value="score">Anomaly score</option>
            </select>
          </label>
        </div>
        <div
          role="table"
          aria-label="Network logs"
          aria-rowcount={rows.length + 1}
        >
          <div role="row" className="log-head">
            {[
              "Event ID",
              "Source",
              "Destination",
              "Behavioral category",
              "Score",
              "Priority",
              "Status",
            ].map((h) => (
              <div role="columnheader" key={h}>
                {h}
              </div>
            ))}
          </div>
          <div className="log-scroll" data-testid="log-scroll">
            {rows.map((a) => (
              <LogRow
                key={a.id}
                alert={a}
                selected={a.id === selected}
                onSelect={(id) => onSelect(id)}
              />
            ))}
          </div>
        </div>
        {!rows.length && (
          <div className="empty">No records match these filters.</div>
        )}
        <div className="log-count">
          <span data-testid="result-count">
            {rows.length.toLocaleString()} matching records
          </span>
          <span>{rows.length} rendered rows</span>
        </div>
      </article>
      {alert && <Details alert={alert} onClose={() => onSelect(null)} />}
    </>
  );
}
