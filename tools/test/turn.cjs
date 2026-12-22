// Turns pages on the two-page spread (tablet width, touch) and prints where each step lands.
// Expected: a 6–7, b 8–9, c 10–11, d 8–9, e 8–9; errs empty; clean all zero.
// Screenshots mid-turn go to tools/test/out/.
const fs = require('fs'), path = require('path');
const { page, wait, launch } = require('./common.cjs');
const out = path.join(__dirname, 'out'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await launch(), g = await b.newPage(), o = { errs: [] };
  g.on('pageerror', (e) => o.errs.push(e.message));
  const L = () => g.$eval('#lbl', (e) => e.textContent), shot = (n) => g.screenshot({ path: path.join(out, n) });
  await g.setViewport({ width: 1180, height: 820, isMobile: true, hasTouch: true });
  await g.goto(page(), { waitUntil: 'networkidle2' });
  await g.evaluate(() => jump(3, 'pg1')); await wait(1500); o.a = await L();
  const r = await g.$eval('#book', (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
  const sx = r[0] + r[2] * 0.95, sy = r[1] + r[3] * 0.85, lx = r[0] + r[2] * 0.05;
  // forward drag from the bottom right corner
  await g.touchscreen.touchStart(sx, sy);
  for (let i = 1; i <= 14; i++) { await g.touchscreen.touchMove(sx - i * 28, sy - i * 6); await wait(16); }
  await wait(60); await shot('drag-1.png');
  for (let i = 15; i <= 26; i++) { await g.touchscreen.touchMove(sx - i * 28, sy - i * 6); await wait(16); }
  await wait(60); await shot('drag-2.png');
  await g.touchscreen.touchEnd(); await wait(1000); o.b = await L();
  // arrow click, caught mid-turn
  await g.$eval('#arR', (e) => e.click()); await wait(380); await shot('click.png'); await wait(900); o.c = await L();
  // backward drag from the left
  await g.touchscreen.touchStart(lx, sy);
  for (let i = 1; i <= 14; i++) { await g.touchscreen.touchMove(lx + i * 28, sy - i * 4); await wait(16); }
  await wait(60); await shot('back.png');
  await g.touchscreen.touchEnd(); await wait(1000); o.d = await L();
  // short slow drag: the page falls back
  await g.touchscreen.touchStart(sx, sy);
  for (let i = 1; i <= 5; i++) { await g.touchscreen.touchMove(sx - i * 20, sy); await wait(40); }
  await wait(200); await g.touchscreen.touchEnd(); await wait(1000); o.e = await L();
  // long jumps (contents, contact) and quick arrow clicks
  await g.evaluate(() => jump(10, 'pg21')); await wait(1600); o.contato = await L();
  await g.evaluate(() => jump(0, 'pg1')); await wait(1600);
  for (let i = 0; i < 4; i++) { await g.$eval('#arR', (e) => e.click()); await wait(150); }
  await wait(1400); o.rapid = await L();
  o.clean = await g.evaluate(() => [
    document.querySelectorAll('.turn-u,.turn-s').length,
    [...document.querySelectorAll('.leaf,.pg')].filter((e) => (e.getAttribute('style') || '').trim()).length,
  ]);
  console.log(JSON.stringify(o));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
