const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.goto('http://127.0.0.1:4174/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const data = await page.evaluate(() => {
    const f=document.querySelector('header');
    const g=f.querySelector('[role=group]');
    return {header:[...f.children].map(e=>{const r=e.getBoundingClientRect();return {w:r.width,text:e.textContent}}), group:g&&g.getBoundingClientRect().width, doc:document.documentElement.scrollWidth, view:innerWidth};
  });
  console.log(data);
  await browser.close();
})();
