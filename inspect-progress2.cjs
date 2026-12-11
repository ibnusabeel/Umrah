const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.addInitScript(() => {
    localStorage.setItem('ub.progress.v1', JSON.stringify({state:{tawaf:7,sai:0,stepsDone:[],hydratedAt:null},version:1}));
    localStorage.setItem('ub.prefs.v1', JSON.stringify({state:{lang:'th',theme:'system'},version:1}));
  });
  await page.goto('http://127.0.0.1:4174/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  console.log('tawafDone:', await page.getByText('ฏอวาฟเสร็จแล้ว').count());
  console.log('next:', await page.getByText(/ต่อไป:/).count());
  await browser.close();
})();
