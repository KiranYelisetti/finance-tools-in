// QuickTools Plus is run by Dawnray Studios, Kakinada (Ravi, 28 Nov 2026). The pages an ad reviewer or a visitor reads
// must name it and link to dawnraystudios.com, and no page may show a phone number: the proprietor's mobile stays private.
import { test, expect } from "./fixtures.mjs";

const PAGES = ["/about/", "/contact/", "/privacy-policy/", "/terms-of-service/", "/disclaimer/"];
const INDIAN_MOBILE = /(?:\+91[\s-]?)?(?<!\d)[6-9]\d{4}[\s-]?\d{5}(?!\d)/;

for (const path of PAGES) {
  test(`${path} names Dawnray Studios and shows no phone number`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "checked once");
    await page.goto(path);
    const text = await page.locator("main").innerText();
    expect(text).toContain("Dawnray Studios");
    expect(text).toContain("Kakinada");
    expect(text, "no phone number").not.toMatch(INDIAN_MOBILE);
    await expect(page.locator('main a[href="https://dawnraystudios.com/"]').first()).toBeVisible();
    expect(await page.content()).not.toMatch(/href="tel:/);
  });
}

test("the footer credits Dawnray Studios on every page type", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "checked once");
  for (const path of ["/", "/number-to-words/", "/blog/"]) {
    await page.goto(path);
    await expect(page.locator('footer a[href="https://dawnraystudios.com/"]')).toHaveText("Dawnray Studios");
  }
});

test("home page structured data names the parent company", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "checked once");
  await page.goto("/");
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const site = blocks.map((s) => JSON.parse(s)).find((j) => j["@type"] === "WebSite");
  expect(site.publisher.parentOrganization.name).toBe("Dawnray Studios");
});
