import type { Alert, Dataset } from "./types";

export function selectAlerts(
  alerts: Alert[],

  dataset: Dataset,

  query = "",

  status = "All",
) {
  const needle = query.trim().toLowerCase();

  return alerts.filter(
    (a) =>
      (dataset === "All datasets" || a.dataset === dataset) &&
      (status === "All" || a.status === status) &&
      `${a.id} ${a.source} ${a.destination} ${a.category}`

        .toLowerCase()

        .includes(needle),
  );
}

export function summarize(alerts: Alert[]) {
  return {
    total: alerts.length,

    open: alerts.filter((a) => a.status !== "Resolved").length,

    high: alerts.filter((a) => a.severity === "High").length,

    sources: new Set(alerts.map((a) => a.source)).size,
  };
}
