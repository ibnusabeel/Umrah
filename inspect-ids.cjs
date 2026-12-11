const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.addInitScript(() => { localStorage.setItem('ub.prefs.v1', JSON.stringify({state:{lang:'th',theme:'system'},version:1})); });
  await page.goto('http://127.0.0.1:4174/dua/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await page.getByTestId('dua-search').fill('ซัมซัม');
  await page.waitForTimeout(1000);
  const cards=page.getByTestId('dua-card');
  console.log('count', await cards.count());
  console.log('ids', await cards.evaluateAll(els=>els.map(e=>e.getAttribute('data-dua'))));
  console.log('countText', await page.getByTestId('dua-result-count').innerText());
  await browser.close();
})();
