import fs from "node:fs";
import { launch as launchChrome } from "chrome-launcher";
import { chromium } from "playwright";

const chrome = await launchChrome({
  chromePath:
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  chromeFlags: [
    "--headless=new",
    "--no-first-run",
  ],
});
let browser;
try {
  browser = await chromium.connectOverCDP(`http://127.0.0.1:${chrome.port}`);
  const context = browser.contexts()[0];
  const app = await context.newPage();
  await app.goto("http://127.0.0.1:6174/");
  const cdp = await context.newCDPSession(app);
  const { targetInfo } = await cdp.send("Target.getTargetInfo");
  const panel = await context.newPage();
  await panel.goto(
    `devtools://devtools/bundled/inspector.html?panel=timeline&ws=127.0.0.1:${chrome.port}/devtools/page/${targetInfo.targetId}`,
  );
  await panel.setViewportSize({ width: 1600, height: 1050 });
  await panel.waitForTimeout(2500);
  await panel.evaluate(async () => {
    const UI = await import("devtools://devtools/bundled/ui/legacy/legacy.js");
    UI.DockController.DockController.instance().setDockSide("undocked");
  });
  if (process.argv.includes("--inspect")) {
    console.log("BODY", await panel.locator("body").innerText());
    console.log(
      "INPUTS",
      await panel
        .locator("input")
        .evaluateAll((es) => es.map((e) => e.outerHTML)),
    );
    console.log(
      "BUTTONS",
      await panel
        .locator("button")
        .evaluateAll((es) =>
          es.map((e) => ({
            text: e.textContent,
            aria: e.getAttribute("aria-label"),
            title: e.title,
          })),
        ),
    );
  } else {
    for (const variant of ["baseline", "optimized"]) {
      const input = panel.locator('input[type="file"]');
      await input.setInputFiles(
        `docs/measurements/production-${variant}-trace.json`,
      );
      await panel.waitForTimeout(3000);
      await panel.keyboard.press("Escape");
      await panel.keyboard.press("Escape");
      await panel.waitForTimeout(200);
      await panel.screenshot({
        path: `docs/profiling/browser-devtools-${variant}.png`,
      });
      console.log(`${variant} Browser DevTools screenshot saved`);
    }
  }
} finally {
  if (browser) await browser.close().catch(() => {});
  await chrome.kill();
}

