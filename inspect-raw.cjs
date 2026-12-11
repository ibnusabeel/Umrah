const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.goto('http://127.0.0.1:4174/dua/', { waitUntil: 'networkidle' });
  console.log('has search2', await page.getByTestId('dua-search').count());
  console.log('prefs', await page.evaluate(() => localStorage.getItem('ub.prefs.v1')));
  await browser.close();
})();
