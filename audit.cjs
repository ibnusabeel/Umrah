const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await page.goto('http://localhost:3001', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'C:/Users/ibnus/code/umrah/audit-home.png' });
  for (const [name, path] of [
    ['counter','/counter/'],
    ['guide','/guide/'],
    ['more','/more/'],
    ['dua','/dua/'],
    ['learn','/learn/'],
    ['places','/places/'],
    ['qa','/qa/'],
    ['rules','/rules/']
  ]) {
    await page.goto('http://localhost:3001' + path, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `C:/Users/ibnus/code/umrah/audit-${name}.png` });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('http://localhost:3001', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'C:/Users/ibnus/code/umrah/audit-home-desktop.png' });
  await browser.close();
})();
