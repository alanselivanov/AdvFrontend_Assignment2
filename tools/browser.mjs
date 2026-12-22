import { chromium } from "playwright";
export const launch = () =>
  chromium.launch({
    channel: "msedge",
    headless: true,
    args: ["--js-flags=--expose-gc"],
  });
export async function signedPage(browser, port, query = "?measure=1") {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1050 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${port}/${query}`);
  await page.getByLabel("Username", { exact: true }).fill("analyst");
  await page.getByLabel("Password", { exact: true }).fill("Analyst123!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("heading", { name: "Network log review" }).waitFor();
  await page.locator("[data-row]").first().waitFor();
  await settle(page);
  return { page, context };
}
export async function settle(page) {
  await page.evaluate(
    () =>
      new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
}
export async function sampleAction(page, kind, value = "") {
  return page.evaluate(
    async ({ kind, value }) => {
      const p = window.__perf;
      p.commits = [];
      p.rowRenders = 0;
      const start = performance.now();
      if (kind === "help")
        document.querySelector(".topbar-right button").click();
      if (kind === "search") {
        const input = document.querySelector('[aria-label="Search alerts"]');
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        ).set.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }
      if (kind === "sort" || kind === "category") {
        const label = [...document.querySelectorAll("label")].find((l) =>
          l.textContent.startsWith(
            kind === "sort" ? "Sort" : "Behavioral category",
          ),
        );
        const select = label.querySelector("select");
        select.value = value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      }
      if (kind === "select")
        document.querySelector("[data-row] button").click();
      if (kind === "close")
        [...document.querySelectorAll("button")]
          .find((b) => b.textContent === "Close details")
          ?.click();
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r)),
      );
      return {
        eventToPaintMs: performance.now() - start,
        renderMs: p.commits.reduce((s, c) => s + c.duration, 0),
        commits: p.commits.length,
        rowRenders: p.rowRenders,
        renderedRows: document.querySelectorAll("[data-row]").length,
      };
    },
    { kind, value },
  );
}
