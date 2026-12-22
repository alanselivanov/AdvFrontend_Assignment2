import fs from "node:fs";

const median = (values) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const stats = (values) => ({
  median: median(values),
  min: Math.min(...values),
  max: Math.max(...values),
  n: values.length,
});
const summary = {};
for (const mode of ["development", "production"]) {
  const raw = JSON.parse(
    fs.readFileSync(`docs/measurements/${mode}-interactions.json`),
  );
  summary[mode] = {};
  for (const row of raw.results) {
    const group = (summary[mode][row.scenario] ??= {});
    const variant = (group[row.variant] ??= {});
    for (const [key, value] of Object.entries(row)) {
      if (typeof value === "number" && key !== "run")
        (variant[key] ??= []).push(value);
    }
  }
  for (const group of Object.values(summary[mode]))
    for (const variant of Object.values(group)) {
      for (const [metric, values] of Object.entries(variant))
        variant[metric] = stats(values);
    }
}
summary.lighthouse = {};
const lh = JSON.parse(fs.readFileSync("docs/measurements/lighthouse.json"));
if (lh.results.length !== 10)
  throw Error("All ten Lighthouse runs are required");
for (const variant of ["baseline", "optimized"]) {
  const rows = lh.results.filter((r) => r.variant === variant);
  summary.lighthouse[variant] = Object.fromEntries(
    ["score", "fcpMs", "lcpMs", "tbtMs", "speedIndexMs", "cls"].map((key) => [
      key,
      stats(rows.map((r) => r[key])),
    ]),
  );
}
summary.bundles = {};
for (const variant of ["baseline", "optimized"]) {
  const chunks = JSON.parse(fs.readFileSync(`docs/bundles/${variant}.json`));
  const byFile = new Map(chunks.map((c) => [c.file, c]));
  const initial = new Set();
  const visit = (file) => {
    if (initial.has(file)) return;
    initial.add(file);
    for (const dep of byFile.get(file)?.imports ?? []) visit(dep);
  };
  chunks.filter((c) => c.entry).forEach((c) => visit(c.file));
  const sum = (cs, key) => cs.reduce((s, c) => s + c[key], 0);
  summary.bundles[variant] = {
    initialBytes: sum(
      chunks.filter((c) => initial.has(c.file)),
      "bytes",
    ),
    initialGzip: sum(
      chunks.filter((c) => initial.has(c.file)),
      "gzip",
    ),
    totalBytes: sum(chunks, "bytes"),
    totalGzip: sum(chunks, "gzip"),
    chunks: chunks.length,
  };
}
const delta = (before, after) =>
  before === 0 ? null : ((before - after) / before) * 100;
const rows = [];
for (const mode of ["development", "production"]) {
  for (const [scenario, group] of Object.entries(summary[mode])) {
    for (const metric of Object.keys(group.baseline)) {
      if (mode === "production" && ["renderMs", "commits"].includes(metric))
        continue;
      const before = group.baseline[metric].median,
        after = group.optimized[metric].median;
      rows.push([
        mode,
        scenario,
        metric,
        before,
        group.memo[metric]?.median ?? "",
        after,
        delta(before, after) ?? "n/a",
      ]);
    }
  }
}
for (const metric of [
  "score",
  "fcpMs",
  "lcpMs",
  "tbtMs",
  "speedIndexMs",
  "cls",
]) {
  const before = summary.lighthouse.baseline[metric].median,
    after = summary.lighthouse.optimized[metric].median;
  rows.push([
    "lighthouse",
    "authenticated cold load",
    metric,
    before,
    "",
    after,
    metric === "score"
      ? `${after - before} score points`
      : (delta(before, after) ?? "n/a"),
  ]);
}
for (const metric of Object.keys(summary.bundles.baseline)) {
  const before = summary.bundles.baseline[metric],
    after = summary.bundles.optimized[metric];
  rows.push([
    "bundle",
    "JavaScript",
    metric,
    before,
    "",
    after,
    delta(before, after) ?? "n/a",
  ]);
}
fs.writeFileSync(
  "docs/measurements/comparison.csv",
  "mode,scenario,metric,baseline_median,memo_median,optimized_median,reduction_percent\n" +
    rows.map((row) => row.join(",")).join("\n") +
    "\n",
);
fs.writeFileSync(
  "docs/measurements/summary.json",
  JSON.stringify(summary, null, 2),
);
console.log("Comparison table and median/min/max summaries written");
