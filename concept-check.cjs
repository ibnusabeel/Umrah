const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 440, height: 900 } });
  page.on('console', m => console.log('CONSOLE', m.type(), m.text()));
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.goto('file:///C:/Users/ibnus/code/umrah/concept.html');
  await page.waitForTimeout(1000);
  console.log(await page.locator('#phone').innerHTML());
  await browser.close();
})();
