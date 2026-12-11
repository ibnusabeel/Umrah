const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto('http://localhost:3001/more/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const data = await page.evaluate(() => {
    const groups = Array.from(document.querySelectorAll('[role=group]'));
    return groups.map(g => ({label:g.getAttribute('aria-label'),display:getComputedStyle(g).display,w:g.getBoundingClientRect().width, buttons:Array.from(g.querySelectorAll('button')).map(b=>{const r=b.getBoundingClientRect();return {text:b.textContent,w:r.width}})}));
  });
  console.log(JSON.stringify(data,null,2));
  await browser.close();
})();
