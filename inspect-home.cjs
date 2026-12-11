const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto('http://localhost:3001/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const data = await page.evaluate(() => {
    const header=document.querySelector('header'); const r=header.getBoundingClientRect();
    const brand=document.querySelector('header h1'); const br=brand.getBoundingClientRect();
    const lang=document.querySelector('[role=group]'); const lr=lang.getBoundingClientRect();
    return {header:{x:r.x,w:r.width,h:r.height},brand:{x:br.x,w:br.width,text:brand.textContent},lang:{x:lr.x,w:lr.width}};
  });
  console.log(JSON.stringify(data,null,2));
  await browser.close();
})();
