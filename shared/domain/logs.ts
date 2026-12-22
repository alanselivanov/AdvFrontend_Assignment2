import type { Alert } from "./types";
export interface Filters {
  query: string;
  dataset: string;
  status: string;
  category: string;
  sort: string;
}
export function filterLogs(alerts: Alert[], f: Filters) {
  const q = f.query.trim().toLowerCase();
  return alerts
    .filter(
      (a) =>
        (f.dataset === "All datasets" || a.dataset === f.dataset) &&
        (f.status === "All" || a.status === f.status) &&
        (f.category === "All" || a.category === f.category) &&
        `${a.id} ${a.source} ${a.destination} ${a.category}`
          .toLowerCase()
          .includes(q),
    )
    .sort((a, b) =>
      f.sort === "score" ? b.score - a.score : a.id.localeCompare(b.id),
    );
}
