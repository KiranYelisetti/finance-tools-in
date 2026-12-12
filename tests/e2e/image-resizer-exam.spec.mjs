// Image Resizer exam presets (12 Dec 2026). Two pictures are drawn in the browser, like real uploads: a textured
// portrait photo and a signature scanned on slightly grey paper. Each preset must land inside its notice's KB range
// (inside both 1 KB = 1,000 and 1,024 bytes), keep the frame's shape, and download under the file name it asks for.
import fs from "node:fs";
import { createRequire } from "node:module";
import { test, expect } from "./fixtures.mjs";

const require = createRequire(import.meta.url);
const { presets } = require("../../src/_data/examUploads.js");

async function drawn(page, kind) {
  const b64 = await page.evaluate((kind) => {
    const c = document.createElement("canvas");
    const x = c.getContext("2d");
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    if (kind === "photo") {
      c.width = 1200; c.height = 1600;
      const g = x.createLinearGradient(0, 0, 0, 1600); g.addColorStop(0, "#dfe6ee"); g.addColorStop(1, "#b9c4cf");
      x.fillStyle = g; x.fillRect(0, 0, 1200, 1600);
      x.fillStyle = "#c58f6a"; x.beginPath(); x.ellipse(600, 650, 300, 380, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#2b3a55"; x.fillRect(150, 1150, 900, 450);
      const d = x.getImageData(0, 0, 1200, 1600);
      for (let i = 0; i < d.data.length; i += 4) { const n = (rnd() - 0.5) * 40; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
      x.putImageData(d, 0, 0);
    } else {
      c.width = 1500; c.height = 500;
      x.fillStyle = "#f4f4f2"; x.fillRect(0, 0, 1500, 500);
      x.strokeStyle = "#111"; x.lineWidth = 9; x.lineCap = "round";
      x.beginPath(); x.moveTo(150, 320);
      for (let i = 0; i < 14; i++) x.bezierCurveTo(200 + i * 85, 80 + rnd() * 60, 240 + i * 85, 420 - rnd() * 60, 260 + i * 85, 260 + rnd() * 80);
      x.stroke();
      const d = x.getImageData(0, 0, 1500, 500);
      for (let i = 0; i < d.data.length; i += 4) { const n = (rnd() - 0.5) * 18; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
      x.putImageData(d, 0, 0);
    }
    return c.toDataURL("image/png").split(",")[1];
  }, kind);
  return Buffer.from(b64, "base64");
}

async function openExam(page, kind) {
  await page.goto("/image-resizer/");
  await page.locator("#fileInput").setInputFiles({ name: kind + ".png", mimeType: "image/png", buffer: await drawn(page, kind) });
  await expect(page.locator("#editorSection")).toBeVisible();
  await page.locator("#resizeMode").selectOption("exam");
}

test.describe("Image Resizer: exam presets", () => {
  for (const p of presets) {
    test(`${p.id}: inside ${p.minKB} to ${p.maxKB} KB, right shape and file name`, async ({ page }) => {
      test.slow();
      await openExam(page, p.kind === "photo" ? "photo" : "signature");
      await page.locator("#examPreset").selectOption(p.id);
      await expect(page.locator("#examFit")).toHaveAttribute("data-status", "ok", { timeout: 20000 });
      await expect(page.locator("#examRuleText")).toContainText(p.rule);
      await expect(page.locator("#examSource")).toHaveAttribute("href", /^https:\/\//);
      const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download Resized Image" }).click()]);
      expect(dl.suggestedFilename()).toBe(p.file);
      const bytes = fs.readFileSync(await dl.path());
      expect(bytes.length).toBeGreaterThanOrEqual(p.minKB * 1024);
      expect(bytes.length).toBeLessThanOrEqual(p.maxKB * 1000);
      expect([bytes[0], bytes[1]]).toEqual([0xff, 0xd8]); // JPEG
      const size = await page.evaluate(async (b64) => {
        const bmp = await createImageBitmap(await (await fetch("data:image/jpeg;base64," + b64)).blob());
        return [bmp.width, bmp.height];
      }, bytes.toString("base64"));
      expect(Math.abs(size[0] / size[1] - p.width / p.height)).toBeLessThan(0.02);
      expect(size[0]).toBeGreaterThanOrEqual(p.width);
    });
  }

  test("the name and date strip prints under the photo, only when ticked", async ({ page }) => {
    await openExam(page, "photo");
    await page.locator("#examPreset").selectOption("upsc-photo");
    await expect(page.locator("#examFit")).toHaveAttribute("data-status", "ok", { timeout: 20000 });
    await expect(page.locator("#nameDateBox")).toBeVisible();
    // The bottom 18%: share of white pixels (the strip's paper) and of near-black ones (the printed text)
    const strip = () => page.locator("#canvas").evaluate((c) => {
      const h = Math.round(c.height * 0.18), d = c.getContext("2d").getImageData(0, c.height - h, c.width, h).data;
      let white = 0, black = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i] > 245 && d[i + 1] > 245 && d[i + 2] > 245) white++;
        if (d[i] < 30 && d[i + 1] < 30 && d[i + 2] < 30) black++;
      }
      const n = d.length / 4;
      return { white: white / n, black: black / n };
    });
    expect((await strip()).white).toBeLessThan(0.05);
    await page.locator("#nameDateName").fill("Asha Rao");
    await page.locator("#nameDateOn").check();
    await expect.poll(async () => (await strip()).white).toBeGreaterThan(0.6);
    expect((await strip()).black).toBeGreaterThan(0.01);
    await expect(page.locator("#examFit")).toHaveAttribute("data-status", "ok", { timeout: 20000 });
  });

  test("signature presets hide the name and date option, and leaving exam mode brings back format and quality", async ({ page }) => {
    await openExam(page, "signature");
    await page.locator("#examPreset").selectOption("ibps-signature");
    await expect(page.locator("#nameDateBox")).toBeHidden();
    await expect(page.locator("#outputFormat")).toBeHidden();
    await page.locator("#resizeMode").selectOption("percentage");
    await expect(page.locator("#outputFormat")).toBeVisible();
  });
});

test("a smooth photo still reaches TGPSC's 100 KB minimum, by growing the pixels", async ({ page }) => {
  await page.goto("/image-resizer/");
  const b64 = await page.evaluate(() => {
    const c = document.createElement("canvas"); c.width = 1200; c.height = 1600;
    const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, 1600); g.addColorStop(0, "#dfe6ee"); g.addColorStop(1, "#b9c4cf");
    x.fillStyle = g; x.fillRect(0, 0, 1200, 1600);
    x.fillStyle = "#c58f6a"; x.beginPath(); x.ellipse(600, 650, 300, 380, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#2b3a55"; x.fillRect(150, 1150, 900, 450);
    return c.toDataURL("image/jpeg", 0.9).split(",")[1];
  });
  await page.locator("#fileInput").setInputFiles({ name: "smooth.jpg", mimeType: "image/jpeg", buffer: Buffer.from(b64, "base64") });
  await page.locator("#resizeMode").selectOption("exam");
  await page.locator("#examPreset").selectOption("tgpsc-photo");
  await expect(page.locator("#examFit")).toHaveAttribute("data-status", "ok", { timeout: 20000 });
});
