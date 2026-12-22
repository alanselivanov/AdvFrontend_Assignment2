import fs from "node:fs";
import os from "node:os";
import crypto from "node:crypto";
import { launch, signedPage, sampleAction, settle } from "./browser.mjs";
const args = process.argv.slice(2);
const production = args.includes("--production");
const repeats = 5;
fs.mkdirSync("docs/measurements", { recursive: true });
fs.mkdirSync("docs/profiling", { recursive: true });
const browser = await launch();
const results = [];
try {
  for (let run = 0; run < repeats; run++) {
    const variants =
      run % 2
        ? ["optimized", "memo", "baseline"]
        : ["baseline", "memo", "optimized"];
    for (const variant of variants) {
      const port =
        (variant === "baseline" ? 5174 : 5175) + (production ? 1000 : 0);
      const { page, context } = await signedPage(
        browser,
        port,
        `?measure=1${variant === "memo" ? "&stage=memo" : ""}`,
      );
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const cdp = await context.newCDPSession(page);
      await cdp.send("Performance.enable");
      await cdp.send("HeapProfiler.collectGarbage");
      const metrics = (await cdp.send("Performance.getMetrics")).metrics;
      results.push({
        variant,
        run,
        scenario: "table_ready",
        renderedRows: await page.locator("[data-row]").count(),
        heapBytes: metrics.find((m) => m.name === "JSHeapUsedSize")?.value,
        domNodes: metrics.find((m) => m.name === "Nodes")?.value,
      });
      for (const [scenario, kind, value] of [
        ["unrelated_update", "help", ""],
        ["search", "search", "FL-100"],
      ])
        results.push({
          variant,
          run,
          scenario,
          ...(await sampleAction(page, kind, value)),
        });
      if (
        !(await page
          .locator('[data-testid="result-count"]')
          .textContent()
          .then((s) => s.startsWith("100 ")))
      )
        throw Error("Search result must contain all 100 matching records");
      await sampleAction(page, "search", "");
      results.push({
        variant,
        run,
        scenario: "category_filter",
        ...(await sampleAction(page, "category", "Destination diversity")),
      });
      await sampleAction(page, "category", "All");
      results.push({
        variant,
        run,
        scenario: "sort",
        ...(await sampleAction(page, "sort", "score")),
      });
      await sampleAction(page, "sort", "id");
      const long = await page.evaluate(async () => {
        const entries = [];
        const obs = new PerformanceObserver((list) =>
          entries.push(...list.getEntries().map((e) => e.duration)),
        );
        obs.observe({ type: "longtask", buffered: false });
        const scroll = document.querySelector('[data-testid="log-scroll"]');
        const t = performance.now();
        for (let i = 0; i < 20; i++) {
          scroll.scrollTop =
            ((scroll.scrollHeight - scroll.clientHeight) * i) / 19;
          await new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r)),
          );
        }
        await new Promise((r) => setTimeout(r, 50));
        obs.disconnect();
        return {
          scrollMs: performance.now() - t,
          longTasks: entries.length,
          longTaskMs: entries.reduce((a, b) => a + b, 0),
        };
      });
      results.push({ variant, run, scenario: "scroll", ...long });
      await page
        .locator('[data-testid="log-scroll"]')
        .evaluate((e) => (e.scrollTop = 0));
      await settle(page);
      const start = performance.now();
      await page.locator("[data-row] button").first().click();
      await page.getByRole("dialog").waitFor();
      await settle(page);
      results.push({
        variant,
        run,
        scenario: "first_details",
        actionMs: performance.now() - start,
      });
      if (run === 0 && variant !== "memo") {
        await page.screenshot({
          path: `docs/profiling/${production ? "production" : "development"}-${variant}-details.png`,
          fullPage: true,
        });
      }
      await page
        .getByRole("button", { name: "Close details", exact: true })
        .click();
      await settle(page);
      if (run === 0 && variant !== "memo") {
        await page.screenshot({
          path: `docs/profiling/${production ? "production" : "development"}-${variant}-table.png`,
          fullPage: true,
        });
        await cdp.send("Tracing.start", {
          categories:
            "devtools.timeline,v8,blink.user_timing,disabled-by-default-devtools.timeline",
          transferMode: "ReturnAsStream",
        });
        await sampleAction(page, "sort", "score");
        await page
          .locator('[data-testid="log-scroll"]')
          .evaluate((e) => (e.scrollTop = 10000));
        await settle(page);
        const done = new Promise((resolve) =>
          cdp.once("Tracing.tracingComplete", resolve),
        );
        await cdp.send("Tracing.end");
        const { stream } = await done;
        let trace = "";
        for (;;) {
          const part = await cdp.send("IO.read", { handle: stream });
          trace += part.data;
          if (part.eof) break;
        }
        await cdp.send("IO.close", { handle: stream });
        fs.writeFileSync(
          `docs/measurements/${production ? "production" : "development"}-${variant}-trace.json`,
          trace,
        );
      }
      if (errors.length) throw Error(errors.join("\n"));
      await context.close();
      console.log(
        `${production ? "production" : "development"} ${variant} run ${run + 1}/${repeats}`,
      );
    }
  }
  const meta = {
    mode: production ? "production" : "development",
    repeats,
    viewport: "1440x1050",
    browser: browser.version(),
    cpu: os.cpus()[0]?.model,
    platform: os.platform(),
    node: process.version,
    throttling: "none for interactions",
    dataSha256: crypto
      .createHash("sha256")
      .update(fs.readFileSync("data/alerts.json"))
      .digest("hex"),
    apiDelayMs: 50,
    measurement:
      "event to second requestAnimationFrame; React durations available only in development",
    results,
  };
  fs.writeFileSync(
    `docs/measurements/${production ? "production" : "development"}-interactions.json`,
    JSON.stringify(meta, null, 2),
  );
} finally {
  await browser.close();
}
