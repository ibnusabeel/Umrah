const { chromium } = require("playwright");
// Point at the built export (BASE=http://127.0.0.1:4173 after `npm run build`) or a dev server.
const BASE = process.env.BASE || "http://localhost:3005";
(async () => {
  const b = await chromium.launch();
  const ROUTES = ["/", "/guide/", "/counter/", "/dua/", "/dua/dua-talbiyah/", "/qa/", "/learn/", "/learn/lesson-ihram/", "/places/", "/rules/", "/more/", "/settings/", "/more/offline/", "/more/offline/prepare/", "/more/about/disclaimer/"];
  const LANGS = ["th", "en", "ar"];
  let issues = 0;
  for (const w of [320, 390, 768, 1280]) {
    for (const route of ROUTES) {
      const p = await b.newPage({ viewport: { width: w, height: 844 } });
      await p.goto(BASE + route, { waitUntil: "domcontentloaded" });
      await p.waitForTimeout(1500);
      const o = await p.evaluate(() => ({
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
        wide: [...document.querySelectorAll("body *")].filter(e => e.getBoundingClientRect().right > window.innerWidth + 1 && !e.closest("[aria-hidden=true]")).slice(0,3).map(e => e.tagName + "." + (e.className||"").toString().slice(0,60) + " right=" + Math.round(e.getBoundingClientRect().right)),
      }));
      if (o.overflowX > 1) { issues++; console.log(`OVERFLOW ${w}px ${route}: +${o.overflowX}px`); o.wide.forEach(x => console.log("    " + x)); }
      await p.close();
    }
  }
  console.log("horizontal overflow issues: " + issues);
  // language pass at 390
  for (const lang of LANGS) {
    for (const route of ["/", "/guide/", "/dua/", "/dua/dua-talbiyah/", "/settings/"]) {
      const p = await b.newPage({ viewport: { width: 390, height: 844 } });
      await p.goto(BASE + route, { waitUntil: "domcontentloaded" });
      await p.waitForTimeout(600);
      await p.evaluate((l) => localStorage.setItem("ub.prefs.v1", JSON.stringify({ state: { lang: l, theme: "light" }, version: 1 })), lang);
      await p.reload({ waitUntil: "domcontentloaded" });
      await p.waitForTimeout(1800);
      const o = await p.evaluate(() => {
        const ar = [...document.querySelectorAll(".arabic")].filter(e => e.getBoundingClientRect().width > 0);
        return {
          lang: document.documentElement.lang, dir: document.documentElement.dir,
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
          arText: ar.length,
          arFont: ar[0] ? getComputedStyle(ar[0]).fontFamily.split(",")[0] : null,
          // `arClip` counts only genuinely truncated runs: a two-line clamp on a list row is a
          // deliberate design limit (the "read in full" control expands it), not a defect.
          arClip: ar.filter(e => getComputedStyle(e).webkitLineClamp === "none" && e.scrollHeight > e.clientHeight + 2).length,
          translit: /\u0e16\u0e2d\u0e14\u0e40\u0e2a\u0e35\u0e22\u0e07|transliteration|\u062a\u0631\u062c\u0645\u0629 \u0635\u0648\u062a\u064a\u0629/i.test(document.body.innerText),
        };
      });
      const bad = o.overflowX > 1 || o.arClip > 0 || o.translit || o.lang !== lang;
      if (bad) { issues++; console.log(`LANG ISSUE ${lang} ${route}: ${JSON.stringify(o)}`); }
      await p.close();
    }
  }
  console.log("TOTAL ISSUES: " + issues);
  await b.close();
})();
