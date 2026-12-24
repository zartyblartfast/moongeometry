import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';
const base = process.argv[2] || 'http://127.0.0.1:5197';
const browser = await chromium.launch();
async function checkActive(page, name) {
  const links = page.getByRole('navigation', {name:'Workspaces'}).getByRole('link');
  const states = await links.evaluateAll(items => items.map(a => {
    const css = getComputedStyle(a);
    return {name:a.textContent.trim(), current:a.getAttribute('aria-current') === 'page',
      underlined:css.textDecorationLine.includes('underline') || parseFloat(css.borderBottomWidth) > 0};
  }));
  assert.deepEqual(states.filter(s => s.current).map(s => s.name), [name]);
  assert.deepEqual(states.filter(s => s.underlined).map(s => s.name), [name]);
}
try {
  for (const options of [devices['Pixel 7'], {viewport:{width:1280,height:800}}]) {
    const page = await browser.newPage(options); page.setDefaultTimeout(6500);
    const errors=[]; page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+'/?lat=28&lon=45&date=2026-11-04&time=09:15');
    await page.waitForFunction(()=>document.querySelector('input[type=date]')?.value==='2026-11-04');
    await checkActive(page, 'Moon Geometry');
    await page.getByRole('link',{name:'Sun & Moon Paths',exact:true}).click();
    await page.waitForURL(u=>u.pathname==='/sun-moon-paths/'&&u.searchParams.get('time')==='09:15');
    await page.waitForFunction(()=>document.querySelector('input[type=date]')?.value==='2026-11-04');
    await checkActive(page,'Sun & Moon Paths');
    await page.locator('[data-local-horizon] canvas').waitFor();
    await page.getByRole('link',{name:'Lunar Parallax',exact:true}).click();
    await page.locator('#leftDynamic .sight').first().waitFor();
    assert.equal(new URL(page.url()).pathname,'/lunar-parallax/');
    await checkActive(page, 'Lunar Parallax');
    await page.locator('#stepForward').click();assert.match(await page.locator('#utcReadout').innerText(),/22:29/);
    await page.getByRole('link',{name:'Moon Geometry',exact:true}).click();
    const q=new URL(page.url()).searchParams;assert.equal(+q.get('lat'),28);assert.equal(+q.get('lon'),45);assert.equal(q.get('date'),'2026-11-04');assert.equal(q.get('time'),'09:15');
    await page.goBack();await page.locator('#triangleSvg .sight').first().waitFor();
    await page.goto(base+'/lunar-parallax/');await page.locator('#leftDynamic .sight').first().waitFor();
    assert.deepEqual(errors,[]);await page.close();
  }
  console.log('PASS: three workspaces, direct route, live geometry, return place/time and Back on Pixel and desktop.');
} finally {await browser.close();}