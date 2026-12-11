const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.goto('http://127.0.0.1:4174/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const small = await page.evaluate(() => Array.from(document.querySelectorAll('main a, main button, nav a, nav button, [role=tab]')).filter(el => {const s=getComputedStyle(el); const b=el.getBoundingClientRect(); return s.display!=='none'&&s.visibility!=='hidden'&&b.width>0&&b.height>0;}).map(el=>{const b=el.getBoundingClientRect(); return {label:(el.getAttribute('aria-label')??el.textContent??'').trim().slice(0,40), w:Math.round(b.width),h:Math.round(b.height)}}).filter(e=>e.w<44||e.h<44));
  console.log(small);
  await browser.close();
})();
