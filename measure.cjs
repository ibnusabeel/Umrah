const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const sizes = [[375,667],[375,812],[667,375],[390,844],[1280,900]];
  for (const [w,h] of sizes) {
    const page = await browser.newPage({ viewport: { width:w, height:h } });
    await page.goto('http://localhost:3001/guide/?step=1', { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    const data = await page.evaluate(() => {
      const card=document.querySelector('[data-testid="step-card"]')?.getBoundingClientRect();
      const done=document.querySelector('[data-testid="step-done"]')?.getBoundingClientRect();
      const pager=document.querySelector('[data-testid="step-pager"]')?.getBoundingClientRect();
      const nav=document.querySelector('nav:not([aria-label="Umrah Buddy"])')?.getBoundingClientRect();
      return {scroll: document.documentElement.scrollHeight, client: document.documentElement.clientHeight, scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, card:card&&{y:card.y,bottom:card.bottom,h:card.height},done:done&&{y:done.y,bottom:done.bottom},pager:pager&&{y:pager.y,bottom:pager.bottom},nav:nav&&{y:nav.y,bottom:nav.bottom}, bodyText:document.body.innerText.slice(0,80)};
    });
    console.log(w+'x'+h, JSON.stringify(data));
    await page.close();
  }
  await browser.close();
})();
