const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.addInitScript(() => { localStorage.setItem('ub.prefs.v1', JSON.stringify({state:{lang:'th',theme:'system'},version:1})); });
  await page.goto('http://127.0.0.1:4174/dua/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.getByTestId('dua-search').fill('ซัมซัม');
  await page.waitForTimeout(600);
  const countText = await page.getByTestId('dua-result-count').innerText();
  console.log('TH', JSON.stringify(countText), countText === 'พบ 1 รายการ');
  await page.getByRole('button', {name:'ล้างคำค้นหา'}).click();
  await page.getByTestId('dua-search').fill('zamzam');
  await page.waitForTimeout(600);
  console.log('EN cards', await page.getByTestId('dua-card').count());
  console.log('mark', await page.locator('mark').allInnerTexts());
  await browser.close();
})();
