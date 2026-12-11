const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.addInitScript(() => { localStorage.setItem('ub.prefs.v1', JSON.stringify({state:{lang:'th',theme:'system'},version:1})); });
  await page.goto('http://127.0.0.1:4174/dua/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  console.log('chips', await page.getByTestId('situation-chips').getByRole('button').count());
  console.log('groups', await page.getByTestId('dua-group').count());
  console.log((await page.getByTestId('dua-group').allInnerTexts()).map(x=>x.split('\n')[0]));
  await page.getByTestId('dua-search').fill('ซัมซัม');
  await page.waitForTimeout(700);
  console.log('cards', await page.getByTestId('dua-card').count());
  console.log(await page.getByTestId('dua-card').allInnerTexts());
  await browser.close();
})();
