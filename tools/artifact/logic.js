class Component extends DCLogic {
  isMob() { return typeof window !== 'undefined' && window.innerWidth < 860; }
  still() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  el(id) { return document.getElementById(id); }
  clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  m() { return this.state.m || 1; }
  s() { return this.state.s || 0; }

  turn(d) {
    this.finish();
    if (this.isMob()) this.flipTo(this.clamp(this.m() + d, 1, 22));
    else this.flipSpread(d);
  }
  jump(s, id) {
    this.finish();
    if (this.isMob()) this.flipTo(parseInt(String(id).replace('pg', ''), 10) || 1);
    else if (s !== this.s()) {
      // A long jump lands next to the target at once, then turns the last leaf
      const d = s > this.s() ? 1 : -1;
      if (Math.abs(s - this.s()) === 1) { this.flipSpread(d); return; }
      this.setState({ s: s - d });
      requestAnimationFrame(() => requestAnimationFrame(() => this.flipSpread(d)));
    }
  }

  /* ---- phone: the sheet folds along the line halfway between its corner and the finger ---- */
  openCurl(to, low) {
    const box = this.el('topo').getBoundingClientRect(), m = this.m();
    const c = { top: Math.min(m, to), from: m, to, w: box.width, h: box.height, lift: 0, low, raf: 0 };
    c.x = to > m ? c.w : -c.w;
    this.curl = c;
    // Only the two pages of this turn show; inline styles win over the classes for its length
    [m, to].forEach((p) => { const pg = this.el('pg' + p); pg.style.display = 'block'; pg.style.visibility = 'visible'; });
    document.querySelectorAll('.fold, .fold-u').forEach((f) => { f.style.display = 'block'; });
    this.drawCurl();
  }

  // Part of the rectangle w x h on one side (sign) of the line through m with normal n.
  // With a corner, the shape also gets a shadow wedge that widens from the fold towards it.
  cut(w, h, m, n, sign, corner) {
    const r = [[0, 0], [w, 0], [w, h], [0, h]], out = [];
    const side = (q) => sign * ((q[0] - m[0]) * n[0] + (q[1] - m[1]) * n[1]);
    for (let i = 0; i < 4; i++) {
      const a = r[i], b = r[(i + 1) % 4], da = side(a), db = side(b);
      if (da >= 0) {
        if (corner === 2 && i === 2) out.push([w + 36, h]);
        out.push(a);
        if (corner === 1 && i === 1) out.push([w + 36, 0]);
      }
      if ((da >= 0) !== (db >= 0)) {
        const t = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    if (out.length < 3) return 'polygon(0 0,0 0,0 0)';
    return 'polygon(' + out.map((q) => q[0].toFixed(1) + 'px ' + q[1].toFixed(1) + 'px').join(',') + ')';
  }
  setClip(e, v) { e.style.webkitClipPath = v; e.style.clipPath = v; }

  drawCurl() {
    const c = this.curl, w = c.w, h = c.h, x = this.clamp(c.x, -w, w - 0.5), u = x / w;
    // The lift fades out at both ends, so the sheet never tears away from the spine
    const lift = c.lift * (1 - u * u);
    const ey = c.low ? h : 0, py = c.low ? h - lift : lift;
    const nx = w - x, ny = ey - py, len = Math.sqrt(nx * nx + ny * ny);
    const n = [nx / len, ny / len], m = [(w + x) / 2, (ey + py) / 2];
    const d = 2 * (m[0] * n[0] + m[1] * n[1]);
    const fold = this.el('fold');
    this.setClip(this.el('pg' + c.top), this.cut(w + 1, h + 1, m, n, -1));
    this.setClip(fold, this.cut(w, h, m, n, 1, c.low ? 2 : 1));
    fold.style.transform = 'matrix(' + [1 - 2 * n[0] * n[0], -2 * n[0] * n[1], -2 * n[0] * n[1], 1 - 2 * n[1] * n[1], d * n[0], d * n[1]].map((v) => v.toFixed(5)).join(',') + ')';
    const shade = 'translate(' + m[0] + 'px,' + (m[1] - h / 2) + 'px) rotate(' + Math.atan2(n[1], n[0]) + 'rad)';
    document.querySelectorAll('.fold-s').forEach((s) => {
      s.style.transform = shade;
      s.style.opacity = Math.min(1, (w - x) / (w * 0.25));
    });
  }

  closeCurl() {
    const c = this.curl;
    if (!c) return;
    cancelAnimationFrame(c.raf);
    this.curl = null;
    for (let p = 1; p <= 22; p++) {
      const pg = this.el('pg' + p);
      if (!pg) continue;
      pg.style.display = ''; pg.style.visibility = '';
      this.setClip(pg, '');
    }
    document.querySelectorAll('.fold, .fold-u').forEach((f) => { f.style.display = ''; });
  }

  settle(commit, ms, ease) {
    const c = this.curl, forward = c.to > c.from, x0 = c.x;
    const x1 = forward === commit ? -c.w : c.w;
    let t0 = null;
    if (commit) this.setState({ m: c.to });
    const step = (t) => {
      if (this.curl !== c) return;
      if (t0 === null) t0 = t;
      const k = Math.min(1, (t - t0) / ms);
      c.x = x0 + (x1 - x0) * ease(k);
      this.drawCurl();
      if (k < 1) c.raf = requestAnimationFrame(step); else this.closeCurl();
    };
    c.raf = requestAnimationFrame(step);
  }

  flipTo(to) {
    if (to === this.m()) return;
    if (this.still()) { this.setState({ m: to }); return; }
    this.openCurl(to, true);
    this.curl.lift = this.curl.w * 0.3;
    this.settle(true, 750, (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2));
  }

  /* ---- wide screens: the leaf bends like soft paper, showing the page on its back ---- */
  // Coordinates are the leaf's own: x = 0 at the spine, the right page from 0 to w, the left one from -w to 0.
  // Each page box maps to the sheet by x' = a * x + b (a = 1 or -1): the page on top keeps its place,
  // the one underneath is folded over along the crease.
  openSpread(dir, low) {
    const s = this.s(), leaf = this.el('leaf' + (dir > 0 ? s + 1 : s));
    const fr = leaf.querySelector('.fr'), bk = leaf.querySelector('.bk');
    const w = leaf.offsetWidth, h = leaf.offsetHeight;
    const sp = { leaf, dir, w, h, x: dir * w, lift: 0, low, raf: 0 };
    sp.top = dir > 0 ? fr : bk; sp.back = dir > 0 ? bk : fr;
    sp.ta = 1; sp.tb = dir > 0 ? 0 : -w;
    sp.fa = -1; sp.fb = dir > 0 ? w : 0;
    // The leaves lie flat and their pages already have their own layers (class nx), so starting a turn
    // changes no layers: switching them at the first touch made tablets show the page behind for a frame
    leaf.style.zIndex = 30;
    sp.top.style.transform = 'translateX(' + sp.tb + 'px)';
    sp.top.style.visibility = sp.back.style.visibility = 'visible';
    sp.back.style.transformOrigin = '0 0';
    sp.back.style.zIndex = 2; // the bent part always lies over the page on top
    // Shade on the page being uncovered, and light and shade on the bent paper
    sp.under = document.createElement('div');
    sp.under.className = 'turn-u';
    sp.under.style.left = (dir > 0 ? 0 : -w) + 'px';
    sp.under.style.width = w + 'px';
    sp.us = document.createElement('div'); sp.us.className = 'turn-s';
    sp.under.appendChild(sp.us);
    leaf.insertBefore(sp.under, leaf.firstChild);
    sp.fs = document.createElement('div'); sp.fs.className = 'turn-s';
    sp.back.appendChild(sp.fs);
    this.spread = sp;
    this.drawSpread();
  }

  // Part of the sheet's rectangle on one side (sign) of the crease, in a page box's own coordinates
  cutSheet(sp, m, n, sign, a, b) {
    const x0 = sp.dir > 0 ? 0 : -sp.w, r = [[x0, 0], [x0 + sp.w, 0], [x0 + sp.w, sp.h], [x0, sp.h]], out = [];
    const side = (q) => sign * ((q[0] - m[0]) * n[0] + (q[1] - m[1]) * n[1]);
    for (let i = 0; i < 4; i++) {
      const p = r[i], q = r[(i + 1) % 4], dp = side(p), dq = side(q);
      if (dp >= 0) out.push(p);
      if ((dp >= 0) !== (dq >= 0)) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
    if (out.length < 3) return 'polygon(0 0,0 0,0 0)';
    return 'polygon(' + out.map((q) => (a * (q[0] - b)).toFixed(1) + 'px ' + q[1].toFixed(1) + 'px').join(',') + ')';
  }

  drawSpread() {
    const sp = this.spread, w = sp.w, h = sp.h, d = sp.dir;
    const x = d > 0 ? this.clamp(sp.x, -w, w - 0.5) : this.clamp(sp.x, -w + 0.5, w), u = x / w;
    const lift = sp.lift * (1 - u * u);
    const ex = d * w, ey = sp.low ? h : 0, py = sp.low ? h - lift : lift;
    const nx = ex - x, ny = ey - py, len = Math.sqrt(nx * nx + ny * ny);
    const n = [nx / len, ny / len], m = [(ex + x) / 2, (ey + py) / 2], k = m[0] * n[0] + m[1] * n[1];
    this.setClip(sp.top, this.cutSheet(sp, m, n, -1, sp.ta, sp.tb));
    this.setClip(sp.back, this.cutSheet(sp, m, n, 1, sp.fa, sp.fb));
    // Back page: box -> sheet (x' = fa * x + fb), then mirrored across the crease
    const r11 = 1 - 2 * n[0] * n[0], r12 = -2 * n[0] * n[1], r22 = 1 - 2 * n[1] * n[1];
    const a = sp.fa, b = sp.fb;
    const tx = r11 * b + 2 * k * n[0], ty = r12 * b + 2 * k * n[1];
    sp.back.style.transform = 'matrix(' + [r11 * a, r12 * a, r12, r22, tx, ty].map((v) => v.toFixed(5)).join(',') + ')';
    const ang = Math.atan2(n[1], n[0]), fade = Math.min(1, Math.abs(ex - x) / (w * 0.25));
    const ux = d > 0 ? 0 : -w;
    sp.us.style.transform = 'translate(' + (m[0] - ux) + 'px,' + (m[1] - h / 2) + 'px) rotate(' + ang + 'rad)';
    sp.fs.style.transform = 'translate(' + (a * (m[0] - b)) + 'px,' + (m[1] - h / 2) + 'px) rotate(' + Math.atan2(n[1], a * n[0]) + 'rad)';
    sp.us.style.opacity = sp.fs.style.opacity = fade;
  }

  closeSpread() {
    const sp = this.spread;
    if (!sp) return;
    cancelAnimationFrame(sp.raf);
    this.spread = null;
    [sp.top, sp.back].forEach((e) => { e.style.transform = ''; e.style.transformOrigin = ''; e.style.zIndex = ''; e.style.visibility = ''; this.setClip(e, ''); });
    sp.under.remove(); sp.fs.remove();
    sp.leaf.style.zIndex = '';
  }

  settleSpread(commit, ms, ease) {
    const sp = this.spread, x0 = sp.x, x1 = commit ? -sp.dir * sp.w : sp.dir * sp.w;
    let t0 = null;
    if (commit) this.setState({ s: this.s() + sp.dir });
    const step = (t) => {
      if (this.spread !== sp) return;
      if (t0 === null) t0 = t;
      const k = Math.min(1, (t - t0) / ms);
      sp.x = x0 + (x1 - x0) * ease(k);
      this.drawSpread();
      if (k < 1) sp.raf = requestAnimationFrame(step); else this.closeSpread();
    };
    sp.raf = requestAnimationFrame(step);
  }

  flipSpread(d) {
    const to = this.clamp(this.s() + d, 0, 11);
    if (to === this.s()) return;
    if (this.still()) { this.setState({ s: to }); return; }
    this.openSpread(d, true);
    this.spread.lift = this.spread.w * 0.3;
    this.settleSpread(true, 900, (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2));
  }

  /* ---- finger ---- */
  finish() {
    this.drag = null;
    if (this.curl) this.closeCurl();
    if (this.spread) this.closeSpread();
  }

  down(e) {
    if (e.pointerType === 'mouse') return;
    if (!e.isPrimary) return; // a palm or a second finger must not stop the turn
    this.finish();
    this.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dir: 0, lx: e.clientX, lt: e.timeStamp, v: 0 };
  }

  move(e) {
    const g = this.drag;
    if (!g || e.pointerId !== g.id) return;
    let dx = e.clientX - g.x0;
    const dy = e.clientY - g.y0;
    if (!g.dir) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
      const dir = dx < 0 ? 1 : -1, r = this.el('topo').getBoundingClientRect();
      g.mob = this.isMob();
      const m = this.m(), s = this.s();
      if (g.mob ? (m + dir < 1 || m + dir > 22) : (s + dir < 0 || s + dir > 11)) { this.drag = null; return; }
      g.dir = dir;
      g.x0 = e.clientX; dx = 0;
      if (g.mob) {
        g.left = r.left; g.w = r.width;
        this.openCurl(m + dir, g.y0 - r.top > r.height / 2);
      } else {
        g.left = r.left + r.width / 2; g.w = r.width / 2;
        this.openSpread(dir, g.y0 - r.top > r.height / 2);
      }
    }
    if (e.timeStamp > g.lt) {
      g.v = g.v * 0.4 + 0.6 * (e.clientX - g.lx) / (e.timeStamp - g.lt);
      g.lx = e.clientX; g.lt = e.timeStamp;
    }
    // The edge of the sheet catches up with the finger, then stays right under it
    g.dist = Math.max(0, -dx * g.dir);
    let k = Math.min(1, g.dist / (g.w * 0.3)); k = k * k * (3 - 2 * k);
    const rest = g.dir * g.w;
    const x = this.clamp(rest + (e.clientX - g.left - rest) * k, -g.w, g.w);
    if (g.mob) {
      const c = this.curl;
      c.x = x;
      c.lift = this.clamp(g.w * 0.22 + (c.low ? -dy : dy) * 0.8, 0, g.w * 0.8);
      if (!g.raf) g.raf = requestAnimationFrame(() => { g.raf = 0; if (this.curl && this.drag === g) this.drawCurl(); });
    } else {
      const sp = this.spread;
      sp.x = x;
      sp.lift = this.clamp(g.w * 0.22 + (sp.low ? -dy : dy) * 0.8, 0, g.w * 0.8);
      if (!g.raf) g.raf = requestAnimationFrame(() => { g.raf = 0; if (this.spread && this.drag === g) this.drawSpread(); });
    }
  }

  up(e, cancelled) {
    const g = this.drag;
    if (!g || (!cancelled && e.pointerId !== g.id)) return;
    this.drag = null;
    if (!g.dir) return;
    this.swallow = Date.now();
    const v = e.timeStamp - g.lt > 90 ? 0 : -g.v * g.dir; // px/ms towards the turn
    const commit = !cancelled && (v > 0.3 || (v > -0.3 && g.dist > g.w * 0.28));
    if (!g.mob) {
      if (this.still()) { if (commit) this.setState({ s: this.s() + g.dir }); this.closeSpread(); return; }
      const rest = Math.abs(commit ? this.spread.x + g.dir * g.w : g.dir * g.w - this.spread.x);
      this.settleSpread(commit, this.clamp(rest / Math.max(Math.abs(v), 0.9) * 1.6, 220, 700), (k) => 1 - Math.pow(1 - k, 3));
      return;
    }
    if (this.still()) { if (commit) this.setState({ m: this.curl.to }); this.closeCurl(); return; }
    const c = this.curl;
    const left = Math.abs((g.dir > 0) === commit ? c.x + g.w : g.w - c.x);
    this.settle(commit, this.clamp(left / Math.max(Math.abs(v), 0.9) * 1.6, 180, 620), (k) => 1 - Math.pow(1 - k, 3));
  }

  componentDidMount() {
    const book = this.el('topo');
    this.h = {
      down: (e) => this.down(e),
      move: (e) => this.move(e),
      up: (e) => this.up(e, false),
      cancel: (e) => { if (this.drag && e.pointerId === this.drag.id) this.up(e, true); },
      // A drag that starts on a link or button must not also open it
      click: (e) => { if (Date.now() - (this.swallow || 0) < 350) { e.preventDefault(); e.stopPropagation(); } },
      resize: () => {
        // Phones fire resize when the address bar hides; keep the turn unless the book changed size
        if (this.curl && this.isMob() && Math.abs(book.getBoundingClientRect().width - this.curl.w) < 1) return;
        this.finish();
        this.forceUpdate();
      }
    };
    book.addEventListener('pointerdown', this.h.down);
    book.addEventListener('pointermove', this.h.move);
    book.addEventListener('pointerup', this.h.up);
    book.addEventListener('pointercancel', this.h.cancel);
    book.addEventListener('click', this.h.click, true);
    window.addEventListener('resize', this.h.resize);
  }

  componentWillUnmount() {
    const book = this.el('topo');
    this.finish();
    if (book) {
      book.removeEventListener('pointerdown', this.h.down);
      book.removeEventListener('pointermove', this.h.move);
      book.removeEventListener('pointerup', this.h.up);
      book.removeEventListener('pointercancel', this.h.cancel);
      book.removeEventListener('click', this.h.click, true);
    }
    window.removeEventListener('resize', this.h.resize);
  }

  renderVals() {
    const s = this.s(), m = this.m(), mob = this.isMob();
    const label = mob ? (m === 1 ? 'Capa' : m === 22 ? 'Contracapa' : 'Página ' + m + ' de 22') : (s === 0 ? 'Capa' : s === 11 ? 'Contracapa' : 'Páginas ' + (2 * s) + '–' + (2 * s + 1) + ' de 22');
    const v = {
      label,
      bookCls: s === 0 ? 'cl' : (s === 11 ? 'en' : ''),
      // No arrow where there is no page left to turn
      atStart: mob ? m === 1 : s === 0,
      atEnd: mob ? m === 22 : s === 11,
      ce: this.state.sel === 'e' ? 'sel' : '',
      cw: this.state.sel === 'w' ? 'sel' : '',
      ci: this.state.sel === 'i' ? 'sel' : '',
      pe: () => this.setState({ sel: 'e' }),
      pw: () => this.setState({ sel: 'w' }),
      pi: () => this.setState({ sel: 'i' }),
      next: () => this.turn(1),
      prev: () => this.turn(-1),
      goToc: () => this.jump(1, 'pg2'),
/*GOS*/
    };
    for (let k = 1; k <= 11; k++) v['f' + k] = (s >= k ? 'on' : '') + (k >= s - 1 && k <= s + 2 ? ' nx' : '');
    // Neighbours stay laid out but invisible, ready for the next turn
    for (let p = 1; p <= 22; p++) v['g' + p] = (p !== m ? 'gone' : '') + (Math.abs(p - m) > 1 ? ' hid' : '');
    return v;
  }
}
