const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.addInitScript(() => { localStorage.setItem('ub.prefs.v1', JSON.stringify({state:{lang:'th',theme:'system'},version:1})); });
  await page.goto('http://127.0.0.1:4174/dua/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  const search=page.getByTestId('dua-search');
  await search.fill('ซัมซัม');
  await page.waitForTimeout(1000);
  console.log('count', await page.getByTestId('dua-card').count());
  console.log(await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid="dua-card"]')).map(x => x.outerHTML.slice(0,300))));
  console.log('groups', await page.evaluate(() => Array.from(document.querySelectorAll('section[data-testid="dua-group"]')).map(x => x.getAttribute('data-situation'))));
  await browser.close();
})();
