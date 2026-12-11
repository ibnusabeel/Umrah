const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  for (const [name, path] of [['home','/'],['counter','/counter/'],['guide','/guide/?step=1'],['more','/more/'],['dua','/dua/'],['learn','/learn/'],['places','/places/'],['qa','/qa/'],['rules','/rules/']]) {
    await page.goto('http://localhost:3001' + path, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `C:/Users/ibnus/code/umrah/pass3-${name}.png`, fullPage: false });
  }
  await browser.close();
})();
