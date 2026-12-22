import fs from "node:fs";
import { chromium } from "playwright";

fs.mkdirSync("docs/profiling", { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const variant of ["baseline", "optimized"]) {
    const page = await browser.newPage({
      viewport: { width: 1800, height: 1050 },
      acceptDownloads: true,
    });
    await page.goto(
      `http://127.0.0.1:${variant === "baseline" ? 5174 : 5175}/profiler.html`,
    );
    await page.getByText("No profiling data has been recorded.").waitFor();
    const app = page.frames().find((f) => f.url() === "about:blank");
    await app.getByLabel("Username", { exact: true }).fill("analyst");
    await app.getByLabel("Password", { exact: true }).fill("Analyst123!");
    await app.getByRole("button", { name: "Sign in", exact: true }).click();
    await app.getByRole("heading", { name: "Network log review" }).waitFor();
    await app.locator("[data-row]").first().waitFor();
    await page.waitForTimeout(1500);
    const record = page
      .locator('[data-testname="ProfilerToggleButton"]')
      .first();
    await record.click();
    await app
      .getByRole("button", { name: "Workspace help", exact: true })
      .click();
    await app.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
    await record.click();
    await page
      .getByText("No profiling data has been recorded.")
      .waitFor({ state: "hidden" });
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: `docs/profiling/react-devtools-${variant}-flamegraph.png`,
    });
    await page.getByText("Ranked", { exact: true }).click();
    await page.waitForTimeout(500);
    await page.screenshot({
      path: `docs/profiling/react-devtools-${variant}-ranked.png`,
    });
    const box = await page.locator("#devtools").boundingBox();
    await page.screenshot({
      path: `docs/profiling/react-devtools-${variant}-panel.png`,
      clip: { x: box.x, y: box.y, width: box.width, height: 520 },
    });
    const download = page.waitForEvent("download");
    await page
      .locator("button")
      .filter({ has: page.locator('path[d^="M15.82,2.14"]') })
      .click();
    await (
      await download
    ).saveAs(`docs/profiling/react-devtools-${variant}.json`);
    console.log(`${variant} React DevTools profile exported`);
    await page.close();
  }
} finally {
  await browser.close();
}
