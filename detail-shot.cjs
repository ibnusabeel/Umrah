const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const routes = [['dua-detail','/dua/dua-black-stone/'],['lesson','/learn/lesson-ihram/'],['lesson-quiz','/learn/lesson-ihram/quiz/'],['place','/places/place-safa/'],['offline','/more/offline/'],['prepare','/more/offline/prepare/'],['disclaimer','/more/about/disclaimer/']];
  for (const [name, path] of routes) {
    await page.goto('http://localhost:3001' + path, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `C:/Users/ibnus/code/umrah/detail-${name}.png` });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const [name,path] of [['home','/'],['guide','/guide/?step=1'],['counter','/counter/'],['more','/more/']]) {
    await page.goto('http://localhost:3001' + path, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `C:/Users/ibnus/code/umrah/desktop-${name}.png` });
  }
  await browser.close();
})();
