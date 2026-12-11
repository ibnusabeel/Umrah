const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.goto('http://127.0.0.1:4174/dua/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.getByTestId('dua-search').fill('zamzam');
  await page.waitForTimeout(600);
  const cards = page.getByTestId('dua-card');
  console.log('count', await cards.count());
  for (let i=0;i<await cards.count();i++) console.log(await cards.nth(i).innerText());
  await browser.close();
})();
