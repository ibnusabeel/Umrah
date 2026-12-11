const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  for (const [w,h] of [[375,667],[375,812],[667,375]]) {
    const page = await browser.newPage({ viewport: { width:w, height:h } });
    await page.goto('http://localhost:3001/guide/?step=1', { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    const data = await page.evaluate(() => {
      const q=(s)=>{const e=document.querySelector(s); if(!e)return null; const r=e.getBoundingClientRect(); return {y:+r.y.toFixed(1),b:+r.bottom.toFixed(1),h:+r.height.toFixed(1)}};
      return {scroll:document.documentElement.scrollHeight,client:document.documentElement.clientHeight, appbar:q('header'), progress:q('[role=progressbar]'), notice:q('[data-testid=audio-limitation]'), card:q('[data-testid=step-card]'), done:q('[data-testid=step-done]'), pager:q('[data-testid=step-pager]')};
    });
    console.log(w+'x'+h,JSON.stringify(data));
    await page.close();
  }
  await browser.close();
})();
