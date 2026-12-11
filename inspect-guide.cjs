const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto('http://localhost:3001/guide/?step=1', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const data = await page.evaluate(() => {
    const pick = (sel) => { const el=document.querySelector(sel); if(!el) return null; const r=el.getBoundingClientRect(); const s=getComputedStyle(el); return {sel, x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom, overflowY:s.overflowY, display:s.display, flex:s.flex, maxH:s.maxHeight, minH:s.minHeight}; };
    return {
      viewport: {w:innerWidth,h:innerHeight},
      scroll: {sh:document.documentElement.scrollHeight, ch:document.documentElement.clientHeight},
      card: pick('[data-testid="step-card"]'),
      done: pick('[data-testid="step-done"]'),
      pager: pick('[data-testid="step-pager"]'),
      scroller: pick('[data-testid="step-card"] .overflow-y-auto'),
      limitation: pick('[data-testid="audio-limitation"]'),
      progress: pick('[role="progressbar"]'),
      main: pick('#main')
    };
  });
  console.log(JSON.stringify(data,null,2));
  await browser.close();
})();
