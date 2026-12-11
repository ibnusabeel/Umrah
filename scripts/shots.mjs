/**
 * Visual review shots for the Noor v3 redesign (three.js + GSAP). Not part of the test suite:
 * run it by hand (node scripts/shots.mjs) to eyeball every screen at phone + desktop widths.
 * Writes PNGs into shots/v3/ (gitignored, regenerable).
 */
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const PORT = 4188;
const BASE = "http://127.0.0.1:" + PORT;
const OUT = "shots/v3";

const PAGES = [
  ["home", "/"],
  ["guide", "/guide/"],
  ["counter", "/counter/"],
  ["dua", "/dua/"],
  ["dua-detail", "/dua/dua-talbiyah/"],
  ["qa", "/qa/"],
  ["learn", "/learn/"],
  ["lesson", "/learn/lesson-tawaf/"],
  ["places", "/places/"],
  ["place", "/places/place-black-stone/"],
  ["rules", "/rules/"],
  ["janazah", "/janazah/"],
  ["more", "/more/"],
  ["offline", "/more/offline/"],
];

const waitForServer = async () => {
  for (let i = 0; i < 120; i += 1) {
    try {
      const res = await fetch(BASE + "/");
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("static server did not come up");
};

const server = spawn(process.execPath, ["tests/e2e/support/static-server.mjs", "out", String(PORT)], {
  stdio: "ignore",
});
try {
  await mkdir(OUT, { recursive: true });
  await waitForServer();
  const browser = await chromium.launch();

  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale: "th-TH",
    timezoneId: "Asia/Bangkok",
    reducedMotion: "no-preference",
  });
  for (const [name, path] of PAGES) {
    const page = await phone.newPage();
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    await page.waitForTimeout(1600);
    await page.screenshot({ path: OUT + "/phone-" + name + ".png", fullPage: false });
    await page.close();
    console.log("shot phone", name);
  }
  await phone.close();

  const desktop = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    locale: "th-TH",
    timezoneId: "Asia/Bangkok",
  });
  const dpage = await desktop.newPage();
  await dpage.goto(BASE + "/", { waitUntil: "networkidle" });
  await dpage.waitForTimeout(1600);
  await dpage.screenshot({ path: OUT + "/desktop-home.png", fullPage: false });
  await desktop.close();
  await browser.close();
} finally {
  server.kill();
}
