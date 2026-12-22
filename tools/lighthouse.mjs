import fs from "node:fs";
import lighthouse from "lighthouse";
import desktopConfig from "lighthouse/core/config/desktop-config.js";
import { launch as launchChrome } from "chrome-launcher";
import { chromium } from "playwright";

// A fresh browser per run; authentication is retained while the HTTP cache is cleared.
fs.mkdirSync("docs/lighthouse", { recursive: true });
const results = [];
for (let run = 0; run < 5; run++) {
  for (const variant of run % 2
    ? ["optimized", "baseline"]
    : ["baseline", "optimized"]) {
    const port = variant === "baseline" ? 6174 : 6175;
    const url = `http://127.0.0.1:${port}/`;
    const chrome = await launchChrome({
      chromePath:
        "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
      chromeFlags: ["--headless=new", "--no-first-run", "--disable-extensions"],
    });
    let browser;
    try {
      browser = await chromium.connectOverCDP(
        `http://127.0.0.1:${chrome.port}`,
      );
      const context = browser.contexts()[0];
      const page = await context.newPage();
      await page.goto(url);
      await page.getByLabel("Username", { exact: true }).fill("analyst");
      await page.getByLabel("Password", { exact: true }).fill("Analyst123!");
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      await page.getByRole("heading", { name: "Network log review" }).waitFor();
      await page.locator("[data-row]").first().waitFor();
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.clearBrowserCache");
      await page.goto("about:blank");
      const output = await lighthouse(
        url,
        {
          port: chrome.port,
          output: ["html", "json"],
          logLevel: "error",
          onlyCategories: ["performance"],
          disableStorageReset: true,
        },
        {
          ...desktopConfig,
          settings: {
            ...desktopConfig.settings,
            onlyCategories: ["performance"],
            disableStorageReset: true,
            screenEmulation: {
              mobile: false,
              width: 1440,
              height: 1050,
              deviceScaleFactor: 1,
              disabled: false,
            },
          },
        },
      );
      if (!output || output.lhr.runtimeError)
        throw Error(JSON.stringify(output?.lhr.runtimeError));
      const { lhr, report } = output;
      fs.writeFileSync(`docs/lighthouse/${variant}-${run + 1}.html`, report[0]);
      fs.writeFileSync(`docs/lighthouse/${variant}-${run + 1}.json`, report[1]);
      results.push({
        variant,
        run,
        score: lhr.categories.performance.score * 100,
        fcpMs: lhr.audits["first-contentful-paint"].numericValue,
        lcpMs: lhr.audits["largest-contentful-paint"].numericValue,
        tbtMs: lhr.audits["total-blocking-time"].numericValue,
        speedIndexMs: lhr.audits["speed-index"].numericValue,
        cls: lhr.audits["cumulative-layout-shift"].numericValue,
        lighthouseVersion: lhr.lighthouseVersion,
        settings: lhr.configSettings,
      });
      // Lighthouse authenticates with a browser cookie; no credentials are saved in its reports.
      fs.writeFileSync(
        "docs/measurements/lighthouse.json",
        JSON.stringify(
          {
            scenario:
              "Cold HTTP cache, authenticated Alerts route, production build, 5000 records",
            repeats: 5,
            order: "alternating",
            results,
          },
          null,
          2,
        ),
      );
      console.log(
        `Lighthouse ${variant} ${run + 1}/5: ${results.at(-1).score}`,
      );
    } finally {
      if (browser) await browser.close().catch(() => {});
      await chrome.kill();
    }
  }
}
