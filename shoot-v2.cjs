// Dev-only visual audit: screenshot every route in both themes at 390x844.
// Usage: node shoot-v2.cjs [outDir] [lang]
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const OUT = process.argv[2] || "shots";
const PORT = process.env.PORT || "3005";
const BASE = `http://localhost:${PORT}`;
const ROUTES = [
  ["home", "/"],
  ["guide", "/guide/"],
  ["counter", "/counter/"],
  ["dua", "/dua/"],
  ["dua-detail", "/dua/dua-talbiyah/"],
  ["qa", "/qa/"],
  ["learn", "/learn/"],
  ["learn-detail", "/learn/lesson-1/"],
  ["places", "/places/"],
  ["rules", "/rules/"],
  ["more", "/more/"],
  ["settings", "/settings/"],
];
const LANGS = ["th", "en", "ar"];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const errors = [];
  for (const theme of ["light", "dark"]) {
    for (const lang of LANGS) {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        colorScheme: theme,
      });
      await ctx.addInitScript(
        ([t, l]) => {
          window.localStorage.setItem("umrah.prefs", JSON.stringify({ state: { lang: l, theme: t, hydrated: true }, version: 0 }));
        },
        [theme, lang],
      );
      const page = await ctx.newPage();
      page.on("pageerror", (e) => errors.push(`${lang}/${theme}: ${e.message}`));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(`${lang}/${theme}: console ${m.text()}`);
      });
      for (const [name, route] of ROUTES) {
        if (lang !== "th" && !["home", "guide", "dua-detail"].includes(name)) continue;
        await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(700);
        await page.screenshot({ path: path.join(OUT, `${theme}-${lang}-${name}.png`), fullPage: false });
      }
      await ctx.close();
    }
  }
  // desktop widths, light only
  for (const width of [768, 1280]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    for (const [name, route] of ROUTES) {
      await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(OUT, `w${width}-${name}.png`), fullPage: false });
    }
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, "errors.txt"), errors.join("\n"));
  console.log(`shots -> ${OUT} (${errors.length} console/page errors)`);
})();
