/* Screens: every capture, filtered by facets whose counts answer "how many
   would I get", sorted, and drawn in a virtual grid.

   The grid keeps only the rows near the viewport in the page and recycles
   the rest, so 1,576 tiles scroll like forty. A tile asks for its picture
   when it is drawn; the queue in js-core serves the visible ones first.
   With an entry filter on, each tile shows where that entry is on the
   screen, which is how a gallery of "screens with a date picker" reads as
   date pickers rather than as pages. */
(() => {
  const A = (window.DPD = window.DPD || {});
  const esc = (s) => A.esc(s);
  const D = A.D;
  const root = () => A.part('screens');

  const SORTS = {
    'newest-first': (a, b) => b.id - a.id,
    'oldest-first': (a, b) => a.id - b.id,
    'least-agreement-first': (a, b) => (a.alpha ?? 9) - (b.alpha ?? 9) || b.id - a.id,
    'most-regions-first': (a, b) => b.nl - a.nl || b.id - a.id,
    'most-unclassified-first': (a, b) => b.nu - a.nu || b.id - a.id,
    'most-proposals-first': (a, b) => b.np - a.np || b.id - a.id,
  };
  const AL = { low: [0, 0.4], middle: [0.4, 0.8], high: [0.8, 1.01] };
  const inAl = (s, k) => (k === 'any' ? true : k === 'none' ? s.alpha == null : s.alpha != null && s.alpha >= AL[k][0] && s.alpha < AL[k][1]);
  const inShow = (s, k) => k === 'all-screens' || (k === 'in-the-export' ? s.exported : !s.exported);
  let F = {}; // the gallery's own values, as its part holds them
  let list = [];

  const entrySets = new Map();
  const entriesOf = (s) => {
    if (!entrySets.has(s.i)) entrySets.set(s.i, new Set((D.labels?.[s.i] || []).map((r) => r[0])));
    return entrySets.get(s.i);
  };
  // each facet is a test; a facet's own counts ignore its own test
  function tests() {
    const w = F.search.toLowerCase().split(/\s+/).filter(Boolean);
    const eIdx = F.contains.map((id) => D.byEntry.get(id)?.i).filter((x) => x != null);
    const from = F['alpha-from'], to = F['alpha-to'] ?? 1;
    return {
      q: (s) => !w.length || w.every((x) => (s._text ||= `${s.title} ${s.repo} ${s.route} ${s.topic} ${s.source ? s.source[1] + ' ' + s.source[2] : ''} ${s.id}`.toLowerCase()).includes(x)),
      show: (s) => inShow(s, F.show),
      from: (s) => !F.from.length || F.from.includes(A.originKey(s.origin)),
      rated: (s) => F.rated === 'any' || (F.rated === 'rated' ? s.rated : !s.rated),
      e: (s) => !eIdx.length || (D.labels && eIdx.every((e) => entriesOf(s).has(e))),
      unclassified: (s) => !F.unclassified || s.nu > 0,
      range: (s) => from == null || (s.alpha != null && s.alpha >= from && s.alpha < to + (to >= 1 ? 0.01 : 0)),
      agreement: (s) => inAl(s, F.agreement),
      topic: (s) => !F.topic || s.topic === F.topic,
      batch: (s) => !F.batch || String(D.batches[s.batch].t) === F.batch,
    };
  }
  function compute() {
    const T = tests();
    const keys = Object.keys(T);
    const counts = {}, topic = {}, batch = {}, from = {};
    const up = (o, k) => { o[k] = (o[k] || 0) + 1; };
    list = [];
    for (const s of D.screens) {
      const fail = keys.filter((k) => !T[k](s));
      if (!fail.length) list.push(s);
      if (fail.length > 1) continue;
      const free = (facet) => !fail.length || fail[0] === facet;
      if (free('show')) for (const k of ['in-the-export', 'all-screens', 'not-in-the-export']) if (inShow(s, k)) up(counts, 'show ' + k);
      if (free('from')) up(from, A.originKey(s.origin));
      if (free('rated')) { up(counts, 'rated any'); up(counts, s.rated ? 'rated rated' : 'rated not-yet'); }
      if (free('unclassified') && s.nu > 0) up(counts, 'unclassified');
      if (free('agreement')) for (const k of ['any', 'low', 'middle', 'high', 'none']) if (inAl(s, k)) up(counts, 'agreement ' + k);
      if (free('topic')) up(topic, s.topic);
      if (free('batch')) up(batch, D.batches[s.batch].t);
    }
    list.sort(SORTS[F.order]);
    return { counts, topic, batch, from };
  }

  // ---- what the rail draws from the data, around its own controls
  function rail(c) {
    const el = root();
    const zero = Object.fromEntries([...el.querySelectorAll('.srail [data-count]')].map((x) => [x.dataset.count, 0]));
    A.counts('screens', { ...zero, ...c.counts });
    const off = (act, data, inner) => `<button class="chip" aria-pressed="true" data-act="${act}" ${data}>${inner}<span class="x">${A.icon('x')}</span></button>`;
    el.querySelector('.d-from').innerHTML = D.core.origins.map((o, i) => { const k = A.originKey(i); return `<button class="chip" data-act="sc-from" data-k="${k}" aria-pressed="${F.from.includes(k)}">${esc(o)}<span class="cn">${A.n(c.from[k] || 0)}</span></button>`; }).join('');
    el.querySelector('.d-contains').innerHTML = F.contains.map((id) => { const b = D.byEntry.get(id); return off('sc-entry-off', `data-e="${esc(id)}"`, `<span class="lv" data-l="${b?.level ?? 3}"></span>${esc(b?.name ?? id)}`); }).join('');
    el.querySelector('.d-alpha').innerHTML = F['alpha-from'] != null ? off('sc-al-range', '', `α ${A.a2(F['alpha-from'])} to ${A.a2(Math.min(1, F['alpha-to'] ?? 1))}`) : '';
    const add = el.querySelector('[data-in="sc-entry"]');
    add.disabled = !D.labels;
    const dl = el.querySelector('#dpd-entries');
    if (!dl.children.length) dl.innerHTML = D.book.map((b) => `<option value="${esc(b.name)}">${A.LEVELS[b.level]}</option>`).join('');
    const topics = Object.entries(c.topic).sort((a, b) => b[1] - a[1]);
    if (F.topic && !c.topic[F.topic]) topics.push([F.topic, 0]);
    A.options(el.querySelector('[data-marble-field="topic"]'), `<option value="">Any topic</option>${topics.map(([t, n]) => `<option value="${esc(t)}">${esc(t || '(none)')} · ${n}</option>`).join('')}`, F.topic);
    A.options(el.querySelector('[data-marble-field="batch"]'), `<option value="">Any batch</option>${D.batches.slice().reverse().map((b) => `<option value="${b.t}">${A.batchDate(b.i)} · ${esc(b.kind)} · ${c.batch[b.t] || 0}</option>`).join('')}`, F.batch);
    const blank = A.blank('screens');
    const on = Object.keys(blank).filter((k) => k !== 'order' && k !== 'alpha-to' && (Array.isArray(F[k]) ? F[k].length : String(F[k] ?? '') !== String(blank[k] ?? ''))).length;
    el.querySelector('.d-clear').innerHTML = on ? '<button class="btn quiet clear" data-act="sc-clear">Clear every filter</button>' : '';
    el.querySelector('.rcount').textContent = A.plural(list.length, 'screen');
  }

  // ---- the grid
  const G = { cols: 4, tw: 240, th: 220, gap: 14, rows: 0, els: new Map(), cursor: 0 };
  function layout() {
    if (A.view() !== 'screens') return;
    const sc = root().querySelector('.gscroll');
    if (!sc) return;
    const w = sc.clientWidth - 2 * 20;
    const min = { small: 170, medium: 236, large: 340 }[F.tiles];
    G.cols = Math.max(1, Math.floor((w + G.gap) / (min + G.gap)));
    G.tw = Math.floor((w - (G.cols - 1) * G.gap) / G.cols);
    G.th = Math.round(G.tw * 0.625) + (F.tiles === 'small' ? 46 : 62);
    G.rows = Math.ceil(list.length / G.cols);
    G.padding = parseFloat(getComputedStyle(sc).paddingTop);
    const sizer = sc.querySelector('.gsizer');
    sizer.style.height = `${G.rows * (G.th + G.gap) + 40}px`;
    sizer.style.setProperty('--tw', G.tw + 'px');
    sizer.style.setProperty('--th', G.th + 'px');
    for (const el of G.els.values()) el.remove();
    G.els.clear();
    render();
  }
  function hl(s) {
    if (!D.labels?.[s.i]) return '';
    const regions = A.regions(s.i);
    if (F.contains.length) {
      const want = new Set(F.contains.map((id) => D.byEntry.get(id)?.i));
      return A.overlay(regions, { only: new Set(regions.filter((r) => want.has(r.e)).map((r) => r.k)), cls: 'hl' });
    }
    if (F.unclassified) return A.overlay(regions, { only: new Set(regions.filter((r) => r.e < 0).map((r) => r.k)), cls: 'hl' });
    if (F.outlines === 'all') return A.overlay(regions, { cls: 'all' });
    return '';
  }
  function render() {
    if (A.view() !== 'screens') return;
    const sc = root().querySelector('.gscroll');
    if (!sc || !G.rows) return A.galleryImages([]);
    const top = sc.scrollTop - G.padding, h = sc.clientHeight;
    const r0 = Math.max(0, Math.floor(top / (G.th + G.gap)) - 2);
    const r1 = Math.min(G.rows - 1, Math.ceil((top + h) / (G.th + G.gap)) + 2);
    const lo = r0 * G.cols, hi = Math.min(list.length - 1, (r1 + 1) * G.cols - 1);
    for (const [i, el] of G.els) if (i < lo || i > hi) { el.remove(); G.els.delete(i); }
    const sizer = sc.querySelector('.gsizer');
    let frag = '';
    for (let i = lo; i <= hi; i++) {
      if (G.els.has(i)) continue;
      const s = list[i];
      frag += A.tile(s, { overlay: hl(s), extra: ` data-n="${i}" style="--c:#${s.color || 'ddd'};transform:translate(${(i % G.cols) * (G.tw + G.gap)}px,${Math.floor(i / G.cols) * (G.th + G.gap)}px)"${G.kbd && i === G.cursor ? ' data-hot=""' : ''}` });
    }
    if (frag) {
      const tmp = document.createElement('div');
      tmp.innerHTML = frag;
      for (const el of [...tmp.children]) {
        const i = +el.dataset.n;
        G.els.set(i, el);
        sizer.append(el);
      }
    }
    // A retained overscan row can become visible without creating a tile.
    const tiles = [];
    for (const [i, el] of G.els) {
      const y = Math.floor(i / G.cols) * (G.th + G.gap);
      const visible = y + G.th > top && y < top + h;
      tiles.push({ img: el.querySelector('img'), s: list[i], prio: visible ? 3 : 1 });
    }
    A.galleryImages(tiles);
  }
  let raf = 0;
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };

  function paint() {
    rail(compute());
    const sc = root().querySelector('.gscroll');
    G.cursor = Math.min(G.cursor, Math.max(0, list.length - 1));
    sc.querySelector('.gempty')?.remove();
    if (!list.length) sc.insertAdjacentHTML('afterbegin', `<p class="gempty empty">No screens match these filters.</p>`);
    layout();
  }
  function build() {
    const sc = root().querySelector('.gscroll');
    sc.addEventListener('scroll', onScroll, { passive: true });
    new ResizeObserver(() => layout()).observe(sc);
    // regions on hover: drawn the first time the pointer rests on a tile
    sc.addEventListener('mouseover', (e) => {
      if (F.outlines !== 'hover' || F.contains.length || F.unclassified) return;
      const t = e.target.closest('.tile');
      if (!t || t.querySelector('svg.ov') || !D.labels) return;
      const s = D.screens[+t.dataset.s];
      t.querySelector('.shot').insertAdjacentHTML('beforeend', A.overlay(A.regions(s.i), { cls: 'hov' }));
    });
  }
  // ---- presses on what is drawn
  A.act['sc-filters'] = () => root().querySelector('.split.screens').toggleAttribute('data-filters');
  A.inp['sc-entry'] = (el) => {
    const b = D.book.find((x) => x.name.toLowerCase() === el.value.trim().toLowerCase());
    if (!b) return;
    el.value = '';
    if (!F.contains.includes(b.id)) A.set({ contains: [...F.contains, b.id] });
  };
  A.act['sc-from'] = (el) => { const k = el.dataset.k; A.set({ from: F.from.includes(k) ? F.from.filter((x) => x !== k) : [...F.from, k] }); };
  A.act['sc-entry-off'] = (el) => A.set({ contains: F.contains.filter((x) => x !== el.dataset.e) });
  A.act['sc-al-range'] = () => A.set({ 'alpha-from': null, 'alpha-to': null });
  A.act['sc-clear'] = () => A.set({ ...A.blank('screens'), order: F.order });
  A.act['open-screen'] = (el) => {
    const s = D.screens[+el.dataset.s];
    if (el.dataset.n != null) G.cursor = +el.dataset.n;
    A.go('screen', { screen: s.id, region: el.dataset.k ?? null });
  };

  function moveCursor(d) {
    if (!list.length) return;
    G.kbd = true;
    const prev = G.els.get(G.cursor);
    prev?.removeAttribute('data-hot');
    G.cursor = Math.max(0, Math.min(list.length - 1, G.cursor + d));
    const sc = root().querySelector('.gscroll');
    const row = Math.floor(G.cursor / G.cols);
    const y = row * (G.th + G.gap);
    if (y < sc.scrollTop) sc.scrollTop = y;
    else if (y + G.th > sc.scrollTop + sc.clientHeight) sc.scrollTop = y + G.th - sc.clientHeight + 20;
    render();
    const el = G.els.get(G.cursor);
    el?.setAttribute('data-hot', '');
    el?.focus({ preventScroll: true });
  }

  let built = false;
  // The list the arrows step through on a screen, before this view was opened.
  A.screenList = () => { if (!list.length && D.core) { F = A.vals('screens'); compute(); } return list; };
  A.views.screens = {
    hide() { A.galleryImages([]); },
    show() {
      if (!built) { build(); built = true; }
      F = A.vals('screens');
      paint();
      if (!D.labels && (F.contains.length || F.unclassified || F.outlines === 'all')) A.ready.labels.then(() => { if (A.view() === 'screens') paint(); });
    },
    key(e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); moveCursor(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); moveCursor(-1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); moveCursor(G.cols); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveCursor(-G.cols); }
      else if (e.key === 'Enter' && list[G.cursor]) { e.preventDefault(); A.openRef('screen', list[G.cursor].id); }
    },
  };
  document.addEventListener('dpd:shapes', () => { entrySets.clear(); if (A.view() === 'screens' && built) paint(); });
})();
