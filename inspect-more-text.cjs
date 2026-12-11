const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.goto('http://127.0.0.1:4174/more/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const els = await page.getByText('ยังไม่พร้อม').all();
  console.log('count', els.length);
  for (const el of els) console.log(await el.evaluate(e=>({visible:!!(e.offsetWidth||e.offsetHeight), rect:e.getBoundingClientRect().toJSON(), tag:e.tagName, cls:e.className})));
  await browser.close();
})();
