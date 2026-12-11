const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.addInitScript(() => { localStorage.setItem('ub.prefs.v1', JSON.stringify({state:{lang:'th',theme:'system'},version:1})); });
  await page.goto('http://127.0.0.1:4174/dua/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.getByTestId('dua-search').fill('ซัมซัม');
  await page.waitForTimeout(500);
  console.log('cards', await page.getByTestId('dua-card').count());
  await browser.close();
})();
