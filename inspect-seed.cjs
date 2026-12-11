const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.addInitScript(() => {
    localStorage.setItem('ub.progress.v1', JSON.stringify({state:{tawaf:3,sai:0,stepsDone:[],hydratedAt:null},version:1}));
    localStorage.setItem('ub.prefs.v1', JSON.stringify({state:{lang:'th',theme:'system'},version:1}));
  });
  await page.goto('http://127.0.0.1:4174/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  console.log((await page.locator('body').innerText()).slice(0,1800));
  console.log('progress card text:', await page.getByTestId('progress-card').innerText());
  console.log('lis:', await page.getByTestId('progress-card').locator('li').allInnerTexts());
  await browser.close();
})();
