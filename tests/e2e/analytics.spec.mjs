// Google Analytics loads on the live site and never on a local test server. On 6 Nov 2026 local test runs of the
// sister site were counted as 4,600 visitors, so the tag now checks the host, and this test holds it to that.
// Against the live site (BASE_URL) the tag request is still stubbed by the fixtures, so no visit is counted.
import { createRequire } from "node:module";
import { test, expect } from "./fixtures.mjs";

const tools = createRequire(import.meta.url)("../../src/_data/tools.js").flatMap((g) => g.tools);
const TAG = /googletagmanager\.com\/gtag|google-analytics\.com|analytics\.google\.com/;

test("analytics runs on the live site only", async ({ page, baseURL }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "checked once");
  const hits = [];
  page.on("request", (r) => {
    if (TAG.test(r.url())) hits.push(r.url());
  });
  for (const path of ["/", "/number-to-words/"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  if (/(^|\.)quicktoolsplus\.com$/.test(new URL(baseURL).hostname)) {
    expect(hits.length, "the Google tag loads on the live site").toBeGreaterThan(0);
  } else {
    expect(hits, "no analytics request from a local server").toEqual([]);
  }
});

// Hub D-300, 3 Dec 2026: 5 of 21 tools sent no tool_usage, and the rest sent one per Calculate press with the typed
// amount as an INR value. Every tool now sends one per visit, named from _data/tools.js, and no amount.
// gtag() always queues into window.dataLayer, so this runs on a local server too without sending anything.
test("every tool sends one tool_usage per visit, with its name and no amount", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "checked once");
  test.setTimeout(180_000);
  const usage = () =>
    page.evaluate(() =>
      (window.dataLayer || []).filter((e) => e && e[0] === "event" && e[1] === "tool_usage").map((e) => ({ ...e[2] })));
  for (const tool of tools) {
    await page.goto(tool.url);
    await expect(page.locator("body"), `${tool.url} is marked as a tool page`).toHaveAttribute("data-tool", tool.name);
    expect(await usage(), `${tool.url} sends nothing before use`).toEqual([]);
    // Use the tool the way a person would: type into its first field, or pick a file, or press its first button.
    const field = page.locator("main input:not([type=hidden]):not([type=file]):visible, main textarea:visible").first();
    const file = page.locator("main input[type=file]").first();
    if (await field.count()) {
      await field.click();
      await field.press("1");
      await field.press("2");
    } else if (await file.count()) {
      // A person taps the "Choose" label, then picks a file. (Files set by a script fire untrusted events, which never count.)
      const pdf = /pdf/.test((await file.getAttribute("accept")) || "");
      const [chooser] = await Promise.all([
        page.waitForEvent("filechooser"),
        page.locator(`main label[for="${await file.getAttribute("id")}"], main [onclick*="click()"]`).first().click(),
      ]);
      await chooser.setFiles({ name: pdf ? "a.pdf" : "a.png", mimeType: pdf ? "application/pdf" : "image/png", buffer: Buffer.from("x") });
    } else {
      await page.locator("main button:visible").first().click();
    }
    // A second use in the same visit must not send a second event
    const button = page.locator("main button:visible:not([disabled])").first();
    if (await button.count()) await button.click({ timeout: 3000, noWaitAfter: true }).catch(() => {});
    const sent = await usage();
    expect(sent, `${tool.url} sends exactly one tool_usage`).toHaveLength(1);
    expect(sent[0], `${tool.url} names the tool and sends no amount`).toEqual({ tool_name: tool.name });
  }
});

test("pages that are not tools carry no tool marker", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "checked once");
  for (const path of ["/", "/about/", "/blog/"]) {
    await page.goto(path);
    expect(await page.locator("body").getAttribute("data-tool"), path).toBeNull();
  }
});
