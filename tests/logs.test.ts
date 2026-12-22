import { expect, it } from "vitest";
import fs from "node:fs";
import { filterLogs } from "../shared/domain/logs";
import type { Alert } from "../shared/domain/types";
const logs = JSON.parse(fs.readFileSync("data/alerts.json", "utf8")) as Alert[];
const all = {
  dataset: "All datasets",
  status: "All",
  category: "All",
  query: "",
  sort: "id",
};
it("retains 5000 unique records and both full 2500-row groups", () => {
  expect(logs).toHaveLength(5000);
  expect(new Set(logs.map((a) => a.id)).size).toBe(5000);
  expect(filterLogs(logs, { ...all, dataset: "CICIDS2017" })).toHaveLength(
    2500,
  );
  expect(filterLogs(logs, all).at(-1)?.id).toBe("FL-14999");
});
it("intersects filters and preserves the original array when sorting", () => {
  const before = logs.map((a) => a.id);
  const rows = filterLogs(logs, {
    ...all,
    status: "New",
    category: "Destination diversity",
    sort: "score",
  });
  expect(rows.length).toBeGreaterThan(0);
  expect(
    rows.every(
      (a) => a.status === "New" && a.category === "Destination diversity",
    ),
  ).toBe(true);
  expect(rows.every((a, i) => !i || rows[i - 1].score >= a.score)).toBe(true);
  expect(logs.map((a) => a.id)).toEqual(before);
});
it("handles empty results and exact record lookup", () => {
  expect(filterLogs(logs, { ...all, query: "absent-address" })).toHaveLength(0);
  expect(
    filterLogs(logs, { ...all, query: "FL-14999" }).map((a) => a.id),
  ).toEqual(["FL-14999"]);
});
