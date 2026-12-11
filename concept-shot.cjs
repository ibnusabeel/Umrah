const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 440, height: 900 }, deviceScaleFactor: 2 });
  for (const s of ['home','counter','guide']) {
    await page.goto('file:///C:/Users/ibnus/code/umrah/concept.html?screen=' + s);
    await page.waitForTimeout(400);
    await page.locator('#phone').screenshot({ path: `C:/Users/ibnus/code/umrah/concept-${s}.png` });
  }
  await browser.close();
})();
