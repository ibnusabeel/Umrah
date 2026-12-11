const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  for (const [name, path] of [['home','/'],['guide','/guide/?step=1'],['counter','/counter/'],['more','/more/']]) {
    await phone.goto('http://127.0.0.1:4174' + path, { waitUntil: 'networkidle' });
    await phone.waitForTimeout(500);
    await phone.screenshot({ path: `design-reference/final-${name}-390.png`, fullPage: false });
  }
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  await desktop.goto('http://127.0.0.1:4174/', { waitUntil: 'networkidle' });
  await desktop.waitForTimeout(500);
  await desktop.screenshot({ path: 'design-reference/final-home-1440.png', fullPage: false });
  await browser.close();
})();
