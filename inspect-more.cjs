const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  page.on('console', m => { if (m.type()==='error') console.log('CONSOLE', m.text()); });
  const res = await page.goto('http://localhost:3001/more/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  console.log('status', res.status());
  console.log((await page.locator('body').innerText()).slice(0,700));
  console.log('groups', await page.locator('[role=group]').count());
  await browser.close();
})();
