import { useState, useMemo, useCallback, useRef, lazy, Suspense } from "react";

import { useVirtualizer } from "@tanstack/react-virtual";

import { useStore } from "../../app/Store";

import { filterLogs } from "../../../../shared/domain/logs";

import { LogRow } from "./LogRow";

const Details = lazy(() => import("./Details"));

const virtualEnabled =
  new URLSearchParams(location.search).get("stage") !== "memo";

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

  const rows = useMemo(
    () =>
      filterLogs(state.data.alerts, {
        query,
        dataset: state.dataset,
        status,
        category,
        sort,
      }),
    [state.data.alerts, query, state.dataset, status, category, sort],
  );

  const categories = useMemo(
    () => [...new Set(state.data.alerts.map((a) => a.category))],
    [state.data.alerts],
  );

  const onRow = useCallback((id: string) => onSelect(id), [onSelect]);

  const scroll = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scroll.current,
    estimateSize: () => 48,
    overscan: 8,
    getItemKey: useCallback((index: number) => rows[index].id, [rows]),
    enabled: virtualEnabled,
  });

  const items = virtualizer.getVirtualItems();
  const positions = useMemo(
    () =>
      new Map(
        items.map((item) => [
          item.key,
          {
            position: "absolute" as const,
            top: 0,
            left: 0,
            width: "100%",
            transform: `translateY(${item.start}px)`,
          },
        ]),
      ),
    [items],
  );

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
          <div ref={scroll} className="log-scroll" data-testid="log-scroll">
            {virtualEnabled ? (
              <div
                style={{
                  height: virtualizer.getTotalSize(),
                  position: "relative",
                }}
              >
                {items.map((item) => {
                  const a = rows[item.index];
                  return (
                    <LogRow
                      key={a.id}
                      alert={a}
                      selected={a.id === selected}
                      onSelect={onRow}
                      style={positions.get(item.key)}
                    />
                  );
                })}
              </div>
            ) : (
              rows.map((a) => (
                <LogRow
                  key={a.id}
                  alert={a}
                  selected={a.id === selected}
                  onSelect={onRow}
                />
              ))
            )}
          </div>
        </div>
        {!rows.length && (
          <div className="empty">No records match these filters.</div>
        )}
        <div className="log-count">
          <span data-testid="result-count">
            {rows.length.toLocaleString()} matching records
          </span>
          <span>
            {virtualEnabled ? items.length : rows.length} rendered rows
          </span>
        </div>
      </article>
      {alert && (
        <Suspense fallback={<div role="status">Loading event evidence…</div>}>
          <Details alert={alert} onClose={() => onSelect(null)} />
        </Suspense>
      )}
    </>
  );
}
