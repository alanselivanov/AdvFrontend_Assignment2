import assert from "node:assert/strict";
import { launch, signedPage, settle } from "./browser.mjs";
const browser = await launch();
try {
  for (const port of [5174, 5175]) {
    const { page, context } = await signedPage(browser, port);
    assert.equal(
      await page.getByTestId("result-count").textContent(),
      "5,000 matching records",
    );
    const count = await page.locator("[data-row]").count();
    assert(port === 5174 ? count === 5000 : count > 0 && count < 100);
    await page.getByLabel("Search alerts").fill("FL-14999");
    await page.getByRole("button", { name: "FL-14999", exact: true }).waitFor();
    await page.getByRole("button", { name: "FL-14999", exact: true }).click();
    await page.getByRole("dialog").waitFor();
    await page.getByLabel("Investigation status").selectOption("Resolved");
    await page.getByText("Saving…").waitFor({ state: "hidden" });
    assert.equal(
      await page.getByLabel("Investigation status").inputValue(),
      "Resolved",
    );
    await page.getByRole("button", { name: "Close details" }).click();
    await page.getByLabel("Search alerts").fill("missing-record");
    await page.getByText("No records match these filters.").waitFor();
    await page.getByLabel("Search alerts").fill("");
    await page
      .getByTestId("log-scroll")
      .evaluate((e) => (e.scrollTop = e.scrollHeight));
    await page.getByRole("button", { name: "FL-14999", exact: true }).waitFor();
    await page.getByTestId("log-scroll").evaluate((e) => (e.scrollTop = 0));
    await page.getByLabel("Search alerts").fill("FL-100");
    await settle(page);
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export JSON" }).click();
    const dl = await download;
    const fs = await import("node:fs");
    assert.equal(
      JSON.parse(fs.readFileSync(await dl.path(), "utf8")).length,
      100,
    );
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page.getByRole("heading", { name: "Analyst profile" }).waitFor();
    await page.getByRole("button", { name: "Demonstrate API error" }).click();
    await page
      .getByRole("heading", { name: "Unable to load workspace" })
      .waitFor();
    await page.getByRole("button", { name: "Retry", exact: true }).click();
    await page.getByRole("heading", { name: "Analyst profile" }).waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await context.close();
    console.log(`Functional checks passed on ${port}`);
  }
} finally {
  await browser.close();
}
