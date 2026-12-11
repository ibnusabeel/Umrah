const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  for (const [name,path] of [['more','/more/'],['home','/'],['guide','/guide/?step=1'],['counter','/counter/'],['dua','/dua/'],['learn','/learn/'],['places','/places/']]) {
    await page.goto('http://localhost:3001' + path, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `C:/Users/ibnus/code/umrah/check-${name}.png` });
  }
  await browser.close();
})();
