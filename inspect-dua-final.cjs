const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.goto('http://127.0.0.1:4174/dua/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  console.log('chips', await page.getByTestId('situation-chips').getByRole('button').count());
  console.log('groups', await page.getByTestId('dua-group').count());
  const search=page.getByTestId('dua-search');
  await search.fill('ซัมซัม');
  await page.waitForTimeout(1000);
  console.log('cards', await page.getByTestId('dua-card').count());
  console.log('count', await page.getByTestId('dua-result-count').innerText());
  console.log(await page.getByTestId('dua-card').allInnerTexts());
  await browser.close();
})();
