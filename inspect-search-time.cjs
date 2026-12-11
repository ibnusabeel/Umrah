const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.addInitScript(() => { localStorage.setItem('ub.prefs.v1', JSON.stringify({state:{lang:'th',theme:'system'},version:1})); });
  await page.goto('http://127.0.0.1:4174/dua/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const search = page.getByTestId('dua-search');
  await search.fill('ซัมซัม');
  for (const t of [100,300,500,1000,2000]) { await page.waitForTimeout(t); console.log(t, await page.getByTestId('dua-card').count()); }
  console.log(await page.locator('[role=status]').allInnerTexts());
  await browser.close();
})();
