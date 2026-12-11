const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.addInitScript(() => {
    localStorage.setItem('ub.progress.v1', JSON.stringify({state:{tawaf:3,sai:0,stepsDone:[],hydratedAt:null},version:1}));
    localStorage.setItem('ub.prefs.v1', JSON.stringify({state:{lang:'th',theme:'system'},version:1}));
  });
  await page.goto('http://127.0.0.1:4174/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  console.log('text tawaf(3):', await page.getByText('คุณทำฏอวาฟไปแล้ว 3/7 รอบ').count());
  console.log('li:', await page.getByTestId('progress-card').locator('li').allInnerTexts());
  console.log('progress:', await page.getByTestId('progress-card').innerText());
  await browser.close();
})();
