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
  const root = () => document.querySelector('.view[data-v="screens"] .vbody');

  const SORTS = {
    new: ['Newest first', (a, b) => b.id - a.id],
    old: ['Oldest first', (a, b) => a.id - b.id],
    alpha: ['Least agreement first', (a, b) => (a.alpha ?? 9) - (b.alpha ?? 9) || b.id - a.id],
    regions: ['Most regions first', (a, b) => b.nl - a.nl || b.id - a.id],
    unk: ['Most unclassified first', (a, b) => b.nu - a.nu || b.id - a.id],
    props: ['Most proposals first', (a, b) => b.np - a.np || b.id - a.id],
  };
  const AL = [['lo', 'Below .4', 0, 0.4], ['mid', '.4 to .8', 0.4, 0.8], ['hi', '.8 and up', 0.8, 1.01], ['none', 'No α yet', null, null]];
  const STATUS = [['ex', 'In the export'], ['all', 'All screens'], ['out', 'Not in the export']];
  let F = {};
  let list = [];
  A.screenList = () => list;

  const entrySets = new Map();
  const entriesOf = (s) => {
    if (!entrySets.has(s.i)) entrySets.set(s.i, new Set((D.labels?.[s.i] || []).map((r) => r[0])));
    return entrySets.get(s.i);
  };
  function readParams(st) {
    F = {
      q: st.q || '', status: st.status || 'ex', origin: st.origin != null && st.origin !== '' ? String(st.origin).split(',').map(Number) : [],
      e: st.e ? String(st.e).split(',') : [], unk: st.unk === '1', rated: st.rated || '', al: st.al || '',
      alo: st.alo != null ? +st.alo : null, ahi: st.ahi != null ? +st.ahi : null,
      topic: st.topic || '', batch: st.batch != null && st.batch !== '' ? +st.batch : null,
      sort: SORTS[st.sort] ? st.sort : 'new', size: st.size || 'm', ov: st.ov || 'hover',
    };
  }
  const params = () => ({
    q: F.q || undefined, status: F.status !== 'ex' ? F.status : undefined, origin: F.origin.length ? F.origin.join(',') : undefined,
    e: F.e.length ? F.e.join(',') : undefined, unk: F.unk ? '1' : undefined, rated: F.rated || undefined, al: F.al || undefined,
    alo: F.alo ?? undefined, ahi: F.ahi ?? undefined, topic: F.topic || undefined, batch: F.batch ?? undefined,
    sort: F.sort !== 'new' ? F.sort : undefined, size: F.size !== 'm' ? F.size : undefined, ov: F.ov !== 'hover' ? F.ov : undefined,
  });

  // each facet is a test; a facet's own counts ignore its own test
  const words = () => F.q.toLowerCase().split(/\s+/).filter(Boolean);
  function tests() {
    const w = words();
    const eIdx = F.e.map((id) => D.byEntry.get(id)?.i).filter((x) => x != null);
    const al = AL.find((x) => x[0] === F.al);
    return {
      q: (s) => !w.length || w.every((x) => (s._text ||= `${s.title} ${s.repo} ${s.route} ${s.topic} ${s.source ? s.source[1] + ' ' + s.source[2] : ''} ${s.id}`.toLowerCase()).includes(x)),
      status: (s) => F.status === 'all' || (F.status === 'ex' ? s.exported : !s.exported),
      origin: (s) => !F.origin.length || F.origin.includes(s.origin),
      rated: (s) => !F.rated || (F.rated === 'yes' ? s.rated : !s.rated),
      e: (s) => !eIdx.length || (D.labels && eIdx.every((e) => entriesOf(s).has(e))),
      unk: (s) => !F.unk || s.nu > 0,
      al: (s) => {
        if (F.alo != null) return s.alpha != null && s.alpha >= F.alo && s.alpha < F.ahi + (F.ahi >= 1 ? 0.01 : 0);
        if (!al) return true;
        return al[0] === 'none' ? s.alpha == null : s.alpha != null && s.alpha >= al[2] && s.alpha < al[3];
      },
      topic: (s) => !F.topic || s.topic === F.topic,
      batch: (s) => F.batch == null || s.batch === F.batch,
    };
  }
  function compute() {
    const T = tests();
    const keys = Object.keys(T);
    const counts = { status: {}, origin: {}, rated: {}, unk: 0, al: {}, topic: {}, batch: {} };
    list = [];
    for (const s of D.screens) {
      const fail = keys.filter((k) => !T[k](s));
      if (!fail.length) list.push(s);
      if (fail.length > 1) continue;
      const only = fail[0];
      const add = (facet, key) => { if (!only || only === facet) counts[facet][key] = (counts[facet][key] || 0) + 1; };
      if (!only || only === 'status') { for (const [k] of STATUS) if (k === 'all' || (k === 'ex' ? s.exported : !s.exported)) add('status', k); }
      add('origin', s.origin);
      add('rated', s.rated ? 'yes' : 'no');
      if ((!only || only === 'unk') && s.nu > 0) counts.unk++;
      if (!only || only === 'al') for (const a of AL) if (a[0] === 'none' ? s.alpha == null : s.alpha != null && s.alpha >= a[2] && s.alpha < a[3]) add('al', a[0]);
      add('topic', s.topic);
      add('batch', s.batch);
    }
    list.sort(SORTS[F.sort][1]);
    return counts;
  }

  // ---- the rail
  function rail(c) {
    const chip = (act, data, label, n, on) => `<button class="chip" data-act="${act}" ${data} aria-pressed="${!!on}">${label}${n != null ? `<span class="cn">${A.n(n)}</span>` : ''}</button>`;
    const topics = Object.entries(c.topic).sort((a, b) => b[1] - a[1]);
    const any = F.q || F.status !== 'ex' || F.origin.length || F.e.length || F.unk || F.rated || F.al || F.alo != null || F.topic || F.batch != null;
    return `
      <div class="fg"><h4>Show</h4><div class="chips">${STATUS.map(([k, l]) => chip('sc-status', `data-k="${k}"`, l, c.status[k] || 0, F.status === k)).join('')}</div></div>
      <div class="fg"><h4>Where from</h4><div class="chips col">${D.core.origins.map((o, i) => chip('sc-origin', `data-o="${i}"`, esc(o), c.origin[i] || 0, F.origin.includes(i))).join('')}</div></div>
      <div class="fg"><h4>Contains</h4>
        <div class="chips">${F.e.map((id) => { const b = D.byEntry.get(id); return `<button class="chip" aria-pressed="true" data-act="sc-entry-off" data-e="${esc(id)}"><span class="lv" data-l="${b?.level ?? 3}"></span>${esc(b?.name ?? id)}<span class="x">${A.icon('x')}</span></button>`; }).join('')}
        ${chip('sc-unk', '', 'Unclassified regions', c.unk, F.unk)}</div>
        <input class="field" data-in="sc-entry" list="dpd-entries" placeholder="${D.labels ? 'Add an entry…' : 'Loading labels…'}" ${D.labels ? '' : 'disabled'}>
        <datalist id="dpd-entries">${D.book.map((b) => `<option value="${esc(b.name)}">${A.LEVELS[b.level]}</option>`).join('')}</datalist>
      </div>
      <div class="fg"><h4>Rated by three raters</h4><div class="chips">${chip('sc-rated', 'data-k="yes"', 'Rated', c.rated.yes || 0, F.rated === 'yes')}${chip('sc-rated', 'data-k="no"', 'Not yet', c.rated.no || 0, F.rated === 'no')}</div></div>
      <div class="fg"><h4>Agreement</h4><div class="chips">${F.alo != null ? `<button class="chip" aria-pressed="true" data-act="sc-al-range">α ${A.a2(F.alo)} to ${A.a2(Math.min(1, F.ahi))}<span class="x">${A.icon('x')}</span></button>` : ''}${AL.map(([k, l]) => chip('sc-al', `data-k="${k}"`, l, c.al[k] || 0, F.al === k)).join('')}</div></div>
      <div class="fg"><h4>Topic</h4><select class="field" data-in="sc-topic"><option value="">Any topic</option>${topics.map(([t, n]) => `<option value="${esc(t)}"${F.topic === t ? ' selected' : ''}>${esc(t || '(none)')} · ${n}</option>`).join('')}</select></div>
      <div class="fg"><h4>Collection batch</h4><select class="field" data-in="sc-batch"><option value="">Any batch</option>${D.batches.slice().reverse().map((b) => `<option value="${b.i}"${F.batch === b.i ? ' selected' : ''}>${A.batchDate(b.i)} · ${esc(b.kind)} · ${c.batch[b.i] || 0}</option>`).join('')}</select></div>
      ${any ? `<button class="btn quiet clear" data-act="sc-clear">Clear every filter</button>` : ''}`;
  }

  // ---- the grid
  const G = { cols: 4, tw: 240, th: 220, gap: 14, rows: 0, els: new Map(), cursor: 0 };
  function head() {
    return `<div class="rhead">
      <b class="rcount">${A.plural(list.length, 'screen')}</b>
      <button class="btn narrow-only" data-act="sc-filters">${A.icon('filter')}Filters${activeCount() ? ` <span class="cn">${activeCount()}</span>` : ''}</button>
      <div class="rtools">
        <select class="field small" data-in="sc-sort" aria-label="Order">${Object.entries(SORTS).map(([k, [l]]) => `<option value="${k}"${F.sort === k ? ' selected' : ''}>${l}</option>`).join('')}</select>
        <div class="seg" role="group" aria-label="Regions on tiles">${[['off', 'No regions'], ['hover', 'On hover'], ['all', 'All regions']].map(([k, l]) => `<button data-act="sc-ov" data-k="${k}" aria-pressed="${F.ov === k}">${l}</button>`).join('')}</div>
        <div class="seg" role="group" aria-label="Tile size">${[['s', 'S'], ['m', 'M'], ['l', 'L']].map(([k, l]) => `<button data-act="sc-size" data-k="${k}" aria-pressed="${F.size === k}" title="${{ s: 'Small', m: 'Medium', l: 'Large' }[k]} tiles">${l}</button>`).join('')}</div>
      </div></div>`;
  }
  function layout() {
    const sc = root().querySelector('.gscroll');
    if (!sc) return;
    const w = sc.clientWidth - 2 * 20;
    const min = { s: 170, m: 236, l: 340 }[F.size];
    G.cols = Math.max(1, Math.floor((w + G.gap) / (min + G.gap)));
    G.tw = Math.floor((w - (G.cols - 1) * G.gap) / G.cols);
    G.th = Math.round(G.tw * 0.625) + (F.size === 's' ? 46 : 62);
    G.rows = Math.ceil(list.length / G.cols);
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
    if (F.e.length) {
      const want = new Set(F.e.map((id) => D.byEntry.get(id)?.i));
      return A.overlay(regions, { only: new Set(regions.filter((r) => want.has(r.e)).map((r) => r.k)), cls: 'hl' });
    }
    if (F.unk) return A.overlay(regions, { only: new Set(regions.filter((r) => r.e < 0).map((r) => r.k)), cls: 'hl' });
    if (F.ov === 'all') return A.overlay(regions, { cls: 'all' });
    return '';
  }
  function render() {
    const sc = root().querySelector('.gscroll');
    if (!sc || !G.rows) return;
    const top = sc.scrollTop - 20, h = sc.clientHeight;
    const r0 = Math.max(0, Math.floor(top / (G.th + G.gap)) - 2);
    const r1 = Math.min(G.rows - 1, Math.ceil((top + h) / (G.th + G.gap)) + 2);
    const lo = r0 * G.cols, hi = Math.min(list.length - 1, (r1 + 1) * G.cols - 1);
    for (const [i, el] of G.els) if (i < lo || i > hi) { el.remove(); G.els.delete(i); }
    const sizer = sc.querySelector('.gsizer');
    const vis0 = Math.floor(Math.max(0, sc.scrollTop) / (G.th + G.gap)) * G.cols;
    const vis1 = Math.ceil((sc.scrollTop + h) / (G.th + G.gap)) * G.cols;
    let frag = '';
    const fresh = [];
    for (let i = lo; i <= hi; i++) {
      if (G.els.has(i)) continue;
      const s = list[i];
      frag += A.tile(s, { overlay: hl(s), extra: ` data-n="${i}" style="--c:#${s.color || 'ddd'};transform:translate(${(i % G.cols) * (G.tw + G.gap)}px,${Math.floor(i / G.cols) * (G.th + G.gap)}px)"${G.kbd && i === G.cursor ? ' data-hot=""' : ''}` });
      fresh.push(i);
    }
    if (frag) {
      const tmp = document.createElement('div');
      tmp.innerHTML = frag;
      for (const el of [...tmp.children]) {
        const i = +el.dataset.n;
        G.els.set(i, el);
        sizer.append(el);
        A.setImg(el.querySelector('img'), list[i], 'm', i >= vis0 && i < vis1 ? 3 : 1);
      }
    }
  }
  let raf = 0;
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };

  function paint() {
    const el = root();
    const c = compute();
    // the search field stays put while the facets under it redraw, so typing
    // keeps its place
    el.querySelector('.facets').innerHTML = rail(c);
    const qi = el.querySelector('input[data-in="sc-q"]');
    if (document.activeElement !== qi) qi.value = F.q;
    el.querySelector('.rheadbox').innerHTML = head();
    const sc = el.querySelector('.gscroll');
    G.cursor = Math.min(G.cursor, Math.max(0, list.length - 1));
    sc.querySelector('.gempty')?.remove();
    if (!list.length) sc.insertAdjacentHTML('afterbegin', `<p class="gempty empty">No screens match these filters.</p>`);
    layout();
  }
  function build() {
    const el = root();
    el.innerHTML = `<div class="split screens"><aside class="pane rail srail"><label class="fsearch">${A.icon('search')}<input class="field" data-in="sc-q" placeholder="Title, repository, route, product"></label><div class="facets"></div></aside><section class="results"><div class="rheadbox"></div><div class="gscroll pane"><div class="gsizer"></div></div></section></div>`;
    const sc = el.querySelector('.gscroll');
    sc.addEventListener('scroll', onScroll, { passive: true });
    new ResizeObserver(() => layout()).observe(sc);
    // regions on hover: drawn the first time the pointer rests on a tile
    sc.addEventListener('mouseover', (e) => {
      if (F.ov !== 'hover' || F.e.length || F.unk) return;
      const t = e.target.closest('.tile');
      if (!t || t.querySelector('svg.ov') || !D.labels) return;
      const s = D.screens[+t.dataset.s];
      t.querySelector('.shot').insertAdjacentHTML('beforeend', A.overlay(A.regions(s.i), { cls: 'hov' }));
    });
  }
  const update = (p) => { Object.assign(F, p); A.set(params()); };
  const activeCount = () => [F.q, F.status !== 'ex', F.origin.length, F.e.length, F.unk, F.rated, F.al || F.alo != null, F.topic, F.batch != null].filter(Boolean).length;
  A.act['sc-filters'] = () => { const s = root().querySelector('.split.screens'); s.toggleAttribute('data-filters'); };

  // ---- presses and typing
  let qTimer = 0;
  A.inp['sc-q'] = (el) => { clearTimeout(qTimer); qTimer = setTimeout(() => { F.q = el.value; A.set(params()); }, 140); };
  A.inp['sc-sort'] = (el) => update({ sort: el.value });
  A.inp['sc-topic'] = (el) => update({ topic: el.value });
  A.inp['sc-batch'] = (el) => update({ batch: el.value === '' ? null : +el.value });
  A.inp['sc-entry'] = (el, e) => {
    const b = D.book.find((x) => x.name.toLowerCase() === el.value.trim().toLowerCase());
    if (!b) return;
    if (!F.e.includes(b.id)) update({ e: [...F.e, b.id] });
  };
  A.act['sc-status'] = (el) => update({ status: el.dataset.k });
  A.act['sc-origin'] = (el) => { const o = +el.dataset.o; update({ origin: F.origin.includes(o) ? F.origin.filter((x) => x !== o) : [...F.origin, o] }); };
  A.act['sc-entry-off'] = (el) => update({ e: F.e.filter((x) => x !== el.dataset.e) });
  A.act['sc-unk'] = () => update({ unk: !F.unk });
  A.act['sc-rated'] = (el) => update({ rated: F.rated === el.dataset.k ? '' : el.dataset.k });
  A.act['sc-al'] = (el) => update({ al: F.al === el.dataset.k ? '' : el.dataset.k, alo: null, ahi: null });
  A.act['sc-al-range'] = () => update({ alo: null, ahi: null });
  A.act['sc-ov'] = (el) => update({ ov: el.dataset.k });
  A.act['sc-size'] = (el) => update({ size: el.dataset.k });
  A.act['sc-clear'] = () => { readParams({ sort: F.sort, size: F.size, ov: F.ov }); A.set(params()); };
  A.act['open-screen'] = (el) => {
    const s = D.screens[+el.dataset.s];
    if (el.dataset.n != null) G.cursor = +el.dataset.n;
    const extra = {};
    if (el.dataset.k != null) extra.k = el.dataset.k;
    A.go('screen', { id: s.id, ...extra });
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

  readParams({});
  let built = false;
  A.views.screens = {
    remember: () => params(),
    show(st) {
      if (!built) { build(); built = true; }
      readParams(st);
      paint();
      if (!D.labels && (F.e.length || F.unk || F.ov === 'all')) A.ready.labels.then(() => { if (A.state.v === 'screens') paint(); });
    },
    key(e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); moveCursor(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); moveCursor(-1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); moveCursor(G.cols); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveCursor(-G.cols); }
      else if (e.key === 'Enter' && list[G.cursor]) { e.preventDefault(); A.go('screen', { id: list[G.cursor].id }); }
    },
  };
  document.addEventListener('dpd:shapes', () => { entrySets.clear(); if (A.state.v === 'screens' && built) paint(); });
})();
