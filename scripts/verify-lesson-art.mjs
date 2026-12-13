import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const PORT = 4189;
const BASE = "http://127.0.0.1:" + PORT;
const OUT = "shots/v3";
const IDS = ["lesson-ihram","lesson-tawaf","lesson-heart-before-feet","lesson-niyyah-witness","lesson-stop-not-end","lesson-clothes-of-simplicity","lesson-haram-gentleness","lesson-forgiveness-not-permission","lesson-return-dua-heart","lesson-crowd-silence","lesson-after-the-deeds","lesson-leave-a-mark","lesson-first-sight","lesson-talbiyah","lesson-sai","lesson-zamzam","lesson-halal-provision","lesson-body-trust","lesson-waiting","lesson-anger-heat","lesson-parents-dua","lesson-phone-presence"];

const waitForServer = async () => {
  for (let i = 0; i < 120; i += 1) {
    try { const res = await fetch(BASE + "/"); if (res.ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("static server did not come up");
};

const server = spawn(process.execPath, ["tests/e2e/support/static-server.mjs", "out", String(PORT)], { stdio: "ignore" });
try {
  await mkdir(OUT, { recursive: true });
  await waitForServer();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "th-TH", reducedMotion: "no-preference" });
  const page = await ctx.newPage();

  await page.goto(BASE + "/learn/", { waitUntil: "networkidle" });
  const svgReport = await page.evaluate(async (ids) => {
    const out = [];
    for (const id of ids) {
      const res = await fetch("/illustrations/lessons/" + id + ".svg");
      const text = await res.text();
      const doc = new DOMParser().parseFromString(text, "image/svg+xml");
      const err = doc.querySelector("parsererror");
      out.push({ id, ok: res.ok, nodes: doc.documentElement.querySelectorAll("*").length, parseError: err ? err.textContent.slice(0, 120) : null });
    }
    return out;
  }, IDS);
  console.log("SVG REPORT", JSON.stringify(svgReport));

  await page.waitForTimeout(1200);
  const list = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('[data-testid="lesson-card"]'));
    return cards.map((card) => {
      const img = card.querySelector("img");
      const frame = card.querySelector('[data-testid="illustration-frame"]');
      const r = frame ? frame.getBoundingClientRect() : null;
      return {
        lesson: card.getAttribute("data-lesson"),
        src: img ? img.getAttribute("src") : null,
        natural: img ? img.naturalWidth + "x" + img.naturalHeight : null,
        w: r ? Math.round(r.width) : null,
        h: r ? Math.round(r.height) : null,
      };
    });
  });
  console.log("CARDS", JSON.stringify(list, null, 0));
  console.log("HSCROLL", await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth));
  await page.screenshot({ path: OUT + "/phone-learn-art.png", fullPage: false });
  await page.screenshot({ path: OUT + "/phone-learn-art-full.png", fullPage: true });

  await page.goto(BASE + "/learn/lesson-ihram/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  const reader = await page.evaluate(() => {
    const img = document.querySelector('[data-testid="illustration-frame"] img');
    const frame = document.querySelector('[data-testid="illustration-frame"]');
    const r = frame ? frame.getBoundingClientRect() : null;
    return { src: img ? img.getAttribute("src") : null, natural: img ? img.naturalWidth + "x" + img.naturalHeight : null, w: r ? Math.round(r.width) : null, h: r ? Math.round(r.height) : null };
  });
  console.log("READER", JSON.stringify(reader));
  await page.screenshot({ path: OUT + "/phone-lesson-art.png", fullPage: false });

  await ctx.close();
  await browser.close();
} finally {
  server.kill();
}
