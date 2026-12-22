// Compares every spread (1180 wide) and every phone page (390 wide) at rest between two copies of the page.
//   node tools/test/compare.cjs <before.html> [after.html]
// Paths are relative to docs/ (default after: index.html). Get "before" with:
//   git show HEAD:docs/index.html > docs/before.html   (delete it afterwards)
// Prints the number of differing pixels per view; 0 means identical.
const { page, wait, launch } = require('./common.cjs');
const [before, after = 'index.html'] = process.argv.slice(2);
if (!before) { console.error('usage: node tools/test/compare.cjs <before.html> [after.html]'); process.exit(1); }
(async () => {
  const b = await launch();
  async function shots(file, vw, vh, mob) {
    const g = await b.newPage(), errs = [];
    g.on('pageerror', (e) => errs.push(e.message));
    await g.setViewport({ width: vw, height: vh, isMobile: true, hasTouch: true });
    await g.goto(page(file), { waitUntil: 'networkidle2' });
    await g.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
    const still = () => g.evaluate(() => document.querySelectorAll('video').forEach((v) => { v.pause(); v.currentTime = 0; }));
    const out = [];
    for (let i = 0; i < (mob ? 22 : 12); i++) {
      await g.evaluate((i, mob) => (mob ? jump(0, 'pg' + (i + 1)) : jump(i, 'pg1')), i, mob);
      await wait(1400); await still(); await wait(150);
      out.push(await g.screenshot({ encoding: 'base64' }));
    }
    await g.close();
    return { out, errs };
  }
  const cmp = await b.newPage();
  const diff = (a, c) => cmp.evaluate(async (a, c) => {
    const ld = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
    const A = await ld(a), C = await ld(c), cv = document.createElement('canvas');
    cv.width = A.width; cv.height = A.height;
    const x = cv.getContext('2d');
    x.drawImage(A, 0, 0); const da = x.getImageData(0, 0, A.width, A.height).data;
    x.drawImage(C, 0, 0); const dc = x.getImageData(0, 0, A.width, A.height).data;
    let n = 0;
    for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - dc[i]) + Math.abs(da[i + 1] - dc[i + 1]) + Math.abs(da[i + 2] - dc[i + 2]) > 30) n++;
    return n;
  }, a, c);
  for (const [vw, vh, mob] of [[1180, 820, false], [390, 844, true]]) {
    const o = await shots(before, vw, vh, mob), n = await shots(after, vw, vh, mob), d = [];
    for (let i = 0; i < o.out.length; i++) d.push(await diff(o.out[i], n.out[i]));
    console.log(vw + 'px', 'errors', o.errs.length, n.errs.length, 'diff', d.join(','));
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
