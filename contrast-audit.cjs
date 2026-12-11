const { chromium } = require("playwright");
const parse = (c) => ((c && c.match(/[\d.]+/g)) || []).map(Number);
const lum = (rgb) => rgb.slice(0,3).map(v => { v/=255; return v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055,2.4); }).reduce((a,v,i)=>a+v*[0.2126,0.7152,0.0722][i],0);
const over = (fg, bg) => { const a = fg.length > 3 ? fg[3] : 1; return [0,1,2].map(i => fg[i]*a + bg[i]*(1-a)); };
const ratio = (a,b) => { const [l1,l2] = [lum(a),lum(b)].sort((x,y)=>y-x); return (l1+0.05)/(l2+0.05); };
// Audit EVERY text node on the page against its nearest opaque ancestor background.
const AUDIT = () => {
  const out = [];
  const els = [...document.querySelectorAll("p,span,h1,h2,h3,h4,a,button,li,label,mark,bdi,time,small,strong,input")];
  for (const e of els) {
    const direct = [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim().length > 1);
    if (direct.length === 0) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const cs = getComputedStyle(e);
    if (cs.visibility === "hidden" || cs.opacity === "0" || parseFloat(cs.opacity) < 0.5) continue;
    if (e.closest("[aria-hidden=true]") && !e.closest("[role=status]")) { /* decorative text still counts if visible */ }
    let node = e, bg = null;
    while (node) { const bc = getComputedStyle(node).backgroundColor; if (bc && bc !== "rgba(0, 0, 0, 0)") { bg = bc; break; } node = node.parentElement; }
    if (!bg) bg = getComputedStyle(document.body).backgroundColor;
    out.push({ text: e.textContent.trim().slice(0, 26), fg: cs.color, bg, size: parseFloat(cs.fontSize), weight: parseInt(cs.fontWeight), tag: e.tagName });
  }
  return out;
};
// Point at the built export (BASE=http://127.0.0.1:4173 after `npm run build`) or a dev server.
const BASE = process.env.BASE || "http://localhost:3005";
(async () => {
  const b = await chromium.launch();
  const ROUTES = ["/", "/guide/", "/counter/", "/dua/", "/dua/dua-talbiyah/", "/qa/", "/learn/", "/places/", "/rules/", "/more/", "/settings/"];
  let totalFail = 0;
  for (const theme of ["light","dark"]) {
    for (const route of ROUTES) {
      const p = await b.newPage({ viewport: { width: 390, height: 844 } });
      await p.goto(BASE + route, { waitUntil: "domcontentloaded" });
      await p.waitForTimeout(600);
      await p.evaluate((t) => localStorage.setItem("ub.prefs.v1", JSON.stringify({ state: { lang: "th", theme: t }, version: 1 })), theme);
      await p.reload({ waitUntil: "domcontentloaded" });
      await p.waitForTimeout(1800);
      const items = await p.evaluate(AUDIT);
      const fails = [];
      for (const it of items) {
        const bgR = parse(it.bg); const bgC = bgR.length > 3 ? over(bgR, [253,247,238]) : bgR;
        const r = ratio(over(parse(it.fg), bgC), bgC);
        const large = it.size >= 24 || (it.size >= 18.66 && it.weight >= 700);
        const need = large ? 3 : 4.5;
        if (r < need) fails.push(`${it.tag} "${it.text}" ${r.toFixed(2)}<${need} size=${it.size} fg=${it.fg} bg=${it.bg}`);
      }
      totalFail += fails.length;
      if (fails.length) { console.log(`FAIL ${theme} ${route}`); fails.slice(0,6).forEach(f => console.log("   " + f)); }
      await p.close();
    }
  }
  console.log("TOTAL CONTRAST FAILURES: " + totalFail);
  await b.close();
})();
