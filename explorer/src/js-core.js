/* The core: where the data lives, how it arrives, and where you are.

   The page holds no dataset. Everything is read from the folder beside this
   document ("Design Patterns Dataset data"), in the order a person needs it:
   core.json first (screens and the codebook, enough to draw every list),
   then labels and trees in the background, then agreement and proposals
   only when their views open. Each file is fetched once per data stamp and
   kept in the browser's Cache Storage, so a second visit opens at once.
   Screenshots come through one small queue (three at a time, visible first)
   and are held as blob URLs, because the drive serves files no-store and a
   virtual grid that recycles tiles would otherwise fetch them again.

   Nothing this script draws is saved: the views are rebuilt from the data
   files, inside data-marble-transient containers. What a person keeps is
   their marks, which js-input files as ops. */
(() => {
  const A = (window.DPD = window.DPD || {});
  A.views = A.views || {};
  A.act = A.act || {};
  A.inp = A.inp || {};
  const $ = (A.$ = (s, r = document) => r.querySelector(s));
  A.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (A.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]));
  A.n = (x) => (x == null ? '–' : Number(x).toLocaleString('en-US'));
  A.pct = (x, d = 0) => (x == null || isNaN(x) ? '–' : (x * 100).toFixed(d) + '%');
  A.a2 = (x) => (x == null ? '–' : (Math.round(x * 100) / 100).toFixed(2).replace(/^0\./, '.').replace(/^-0\./, '−.'));
  A.reveal = (pane, el) => {
    if (!pane || !el || pane.scrollHeight <= pane.clientHeight + 1) return;
    const p = pane.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (r.top < p.top) pane.scrollTop += r.top - p.top - 8;
    else if (r.bottom > p.bottom) pane.scrollTop += r.bottom - p.bottom + 8;
  };
  A.plural = (n, one, many) => `${A.n(n)} ${n === 1 ? one : many || one + 's'}`;
  A.LEVELS = ['Archetype', 'Pattern', 'Component', 'Unclassified'];
  A.LEVELS_PL = ['Archetypes', 'Patterns', 'Components', 'Unclassified'];

  // ---- icons, drawn once, in currentColor
  const P = {
    search: '<circle cx="9" cy="9" r="5.5"/><path d="m13.2 13.2 3.8 3.8"/>',
    star: '<path d="m10 2.8 2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 8.1l5-.7z"/>',
    back: '<path d="M12.5 4.5 7 10l5.5 5.5"/>',
    next: '<path d="M7.5 4.5 13 10l-5.5 5.5"/>',
    up: '<path d="M4.5 12.5 10 7l5.5 5.5"/>',
    down: '<path d="M4.5 7.5 10 13l5.5-5.5"/>',
    x: '<path d="m5 5 10 10M15 5 5 15"/>',
    info: '<circle cx="10" cy="10" r="7.2"/><path d="M10 9v4.6M10 6.4v.1"/>',
    plus: '<path d="M10 4.5v11M4.5 10h11"/>',
    swap: '<path d="M4 7h11l-3-3M16 13H5l3 3"/>',
    tree: '<rect x="7.5" y="2.8" width="5" height="3.6" rx="1"/><rect x="2.8" y="13.6" width="5" height="3.6" rx="1"/><rect x="12.2" y="13.6" width="5" height="3.6" rx="1"/><path d="M10 6.4v3.6M5.3 13.6V10h9.4v3.6"/>',
    layers: '<path d="m10 3 7 3.8-7 3.8-7-3.8z"/><path d="m3 10.4 7 3.8 7-3.8M3 13.8l7 3.8 7-3.8"/>',
    link: '<path d="M8.5 11.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2l-.8.8M11.5 8.5a3 3 0 0 0-4.2 0L4.7 11.1a3 3 0 0 0 4.2 4.2l.8-.8"/>',
    fit: '<path d="M3.5 7.5v-4h4M16.5 7.5v-4h-4M3.5 12.5v4h4M16.5 12.5v4h-4"/>',
    compare: '<rect x="2.8" y="4" width="6" height="12" rx="1.2"/><rect x="11.2" y="4" width="6" height="12" rx="1.2"/>',
    filter: '<path d="M3.5 5h13M6 10h8M8.5 15h3"/>',
  };
  A.icon = (name, cls = '') => `<svg class="i ${cls}" viewBox="0 0 20 20" aria-hidden="true">${P[name] || ''}</svg>`;

  // ---- where the data is
  function folder() {
    const app = String(window.marble?.app ?? '');
    return app.includes('/') ? app.split('/').slice(0, -1).join('/') : '';
  }
  A.dataDir = () => (folder() ? folder() + '/' : '') + 'Design Patterns Dataset data/';
  A.url = (name) =>
    window.marble?.app != null ? '/drive/file?path=' + encodeURIComponent(A.dataDir() + name) : 'data/' + name;

  // ---- the status line in the bar: what is still arriving, and errors
  const loading = new Map(); // name -> {got, total}
  function paintStatus(error) {
    const el = $('.top .status');
    if (!el) return;
    if (error) {
      el.dataset.state = 'error';
      el.innerHTML = `${esc(error)} <button class="btn quiet" data-act="retry">Try again</button>`;
      return;
    }
    delete el.dataset.state;
    if (!loading.size) { el.textContent = ''; return; }
    let got = 0, total = 0;
    for (const v of loading.values()) { got += v.got; total += v.total || v.got || 1; }
    const p = total ? Math.min(100, Math.round((got / total) * 100)) : 0;
    const names = [...loading.keys()].map((k) => k.replace('.json', '')).join(', ');
    el.innerHTML = `<span>Loading ${esc(names)}</span><span class="bar"><i style="--p:${p}%"></i></span>`;
  }

  // ---- reading a file: Cache Storage first, then the drive, with progress
  let manifest = null;
  const files = new Map();
  async function cacheFor() {
    try { return 'caches' in window ? await caches.open('dpd-' + manifest.stamp) : null; } catch { return null; }
  }
  async function read(name) {
    const total = manifest?.files?.[name] || 0;
    const store = manifest ? await cacheFor() : null;
    const key = new Request(location.origin + '/__dpd/' + (manifest?.stamp || 'x') + '/' + name);
    if (store) {
      const hit = await store.match(key).catch(() => null);
      if (hit) return hit.json();
    }
    loading.set(name, { got: 0, total });
    paintStatus();
    const res = await fetch(A.url(name), { cache: 'no-store' });
    if (!res.ok) throw new Error(`${name} could not be read (${res.status})`);
    let text;
    if (res.body && total) {
      const reader = res.body.getReader();
      const parts = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        got += value.length;
        loading.set(name, { got, total });
        paintStatus();
      }
      text = new TextDecoder().decode(await new Blob(parts).arrayBuffer());
    } else text = await res.text();
    loading.delete(name);
    paintStatus();
    if (store) store.put(key, new Response(text, { headers: { 'Content-Type': 'application/json' } })).catch(() => {});
    return JSON.parse(text);
  }
  A.get = (name) => {
    if (!files.has(name)) {
      const p = read(name).catch((e) => {
        files.delete(name);
        loading.delete(name);
        paintStatus(e.message);
        throw e;
      });
      files.set(name, p);
    }
    return files.get(name);
  };
  A.act.retry = () => { paintStatus(); A.boot(); };

  // ---- the dataset, as objects the views share
  const D = (A.D = {});
  function index(core) {
    D.core = core;
    D.book = core.book.map((b, i) => ({
      i, id: b[0], name: b[1], level: b[2], def: b[3], unit: b[4],
      dims: b[5].map((d, j) => ({ j, key: d[0], name: d[1], many: !!d[2], values: d[3] })),
      regions: core.entryRegions[i] || 0, screens: core.entryScreens[i] || 0,
    }));
    D.byEntry = new Map(D.book.map((b) => [b.id, b]));
    D.screens = core.screens.map((r, i) => ({
      i, id: r[0], origin: r[1], batch: r[2], repo: core.repos[r[3]], route: r[4], title: r[5], img: r[6],
      topic: core.topics[r[7]], quality: r[8], score: r[9], flags: r[10], alpha: r[11], observed: r[12],
      nl: r[13], nu: r[14], np: r[15], source: r[16] >= 0 ? core.sources[r[16]] : null, color: r[17], pos: r[18],
      exported: !!(r[10] & 16), rated: !!(r[10] & 2), excluded: !!(r[10] & 1), mocked: !!(r[10] & 4),
      assisted: !!(r[10] & 8), detail: !!(r[10] & 32),
    }));
    D.byId = new Map(D.screens.map((s) => [s.id, s]));
    D.batches = core.batches.map(([t, kind], i) => ({ i, t, kind, n: 0 }));
    for (const s of D.screens) D.batches[s.batch].n++;
  }
  A.entryName = (e, nameIdx) =>
    e >= 0 ? D.book[e]?.name ?? '?' : e === -1 ? (nameIdx >= 0 ? D.core.names[nameIdx] : 'Unclassified') : e <= -100 ? `${D.core.extra?.[-100 - e] ?? '?'} (retired)` : '—';
  A.entryLevel = (e) => (e >= 0 ? D.book[e]?.level ?? 3 : 3);
  A.screenName = (s) => s.title || s.repo || `Screen ${s.id}`;
  A.originName = (o) => D.core?.origins[o] ?? '';
  A.batchDate = (b) => new Date(D.batches[b].t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  // labels: region objects per screen index, built on first use
  const regionCache = new Map();
  A.regions = (si) => {
    if (regionCache.has(si)) return regionCache.get(si);
    const raw = D.labels?.[si];
    if (!raw) return [];
    const par = D.trees?.par?.[si] || [];
    const same = new Set(D.trees?.same?.[si] || []);
    const out = raw.map((r, k) => ({
      k, e: r[0], x: r[1], y: r[2], w: r[3], h: r[4], attrs: r[5], nm: r[6], poly: r[7] || null,
      level: A.entryLevel(r[0]), parent: par[k] ?? -1, same: same.has(k),
    }));
    for (const r of out) r.name = A.entryName(r.e, r.nm);
    for (const r of out) r.kids = [];
    for (const r of out) if (r.parent >= 0 && out[r.parent]) out[r.parent].kids.push(r.k);
    if (D.trees) regionCache.set(si, out);
    return out;
  };
  A.attrText = (r) => {
    if (r.e < 0 || !r.attrs?.length) return [];
    const b = D.book[r.e];
    return r.attrs.map(([d, ...v]) => [b.dims[d]?.name ?? '?', v.map((x) => b.dims[d]?.values[x] ?? '?')]);
  };

  // ---- screenshots: a queue, visible first, held as blob URLs
  const IMG = { m: new Map(), l: new Map() };
  const MAX = { m: 700, l: 40 };
  const queue = [];
  let active = 0;
  const LIMIT = 3;
  A.imgPath = (s, size = 'm') => A.url(`img/${size}/${s.img}.jpg`);
  A.img = (s, size = 'm', prio = 0) => {
    const map = IMG[size];
    const key = s.img;
    const have = map.get(key);
    if (have) {
      map.delete(key); map.set(key, have); // most recent last
      if (have.job && prio > have.job.prio) have.job.prio = prio;
      return have.p;
    }
    const job = { size, key, prio, url: A.imgPath(s, size) };
    const entry = { job };
    entry.p = new Promise((res, rej) => { job.res = res; job.rej = rej; });
    entry.p.catch(() => map.delete(key));
    map.set(key, entry);
    queue.push(job);
    pump();
    while (map.size > MAX[size]) {
      const [oldKey, old] = map.entries().next().value;
      map.delete(oldKey);
      if (old.blob) URL.revokeObjectURL(old.blob);
      if (old.job && !old.job.started) old.job.cancelled = true;
    }
    return entry.p;
  };
  A.imgNow = (s, size = 'm') => IMG[size].get(s.img)?.blob || null;
  function pump() {
    while (active < LIMIT && queue.length) {
      let best = 0;
      for (let i = 1; i < queue.length; i++) if (queue[i].prio > queue[best].prio) best = i;
      const job = queue.splice(best, 1)[0];
      if (job.cancelled) continue;
      job.started = true;
      active++;
      fetch(job.url)
        .then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); })
        .then((b) => {
          const u = URL.createObjectURL(b);
          const e = IMG[job.size].get(job.key);
          if (e) { e.blob = u; e.job = null; } else setTimeout(() => URL.revokeObjectURL(u), 60000);
          job.res(u);
        })
        .catch((err) => job.rej(err))
        .finally(() => { active--; pump(); });
    }
  }
  // lower the priority of everything queued (a view leaving); what is still
  // wanted raises itself again when its tile is drawn
  A.imgDemote = () => { for (const j of queue) j.prio = Math.min(j.prio, -1); };
  // set an <img> from the queue; nothing happens if the element was reused
  A.setImg = (img, s, size = 'm', prio = 1) => {
    const have = A.imgNow(s, size);
    img.dataset.want = s.img + size;
    if (have) { img.src = have; img.dataset.ok = ''; return; }
    img.removeAttribute('src'); delete img.dataset.ok;
    A.img(s, size, prio).then((u) => {
      if (img.dataset.want === s.img + size) { img.src = u; img.dataset.ok = ''; }
    }, () => {});
  };

  // per-screen detail, read when a screen opens
  const detail = new Map();
  A.detail = (s) => {
    if (!s.detail) return Promise.resolve(null);
    if (!detail.has(s.id)) {
      detail.set(s.id, fetch(A.url(`screens/${s.id}.json`)).then((r) => (r.ok ? r.json() : null)).catch(() => { detail.delete(s.id); return null; }));
    }
    return detail.get(s.id);
  };

  // ---- where you are. One view at a time; the view and its subject ride in
  // the address so a link or a reload lands in the same place. It is page
  // state, never an op: nobody wants your place filed into the document.
  A.state = { v: null };
  const ORDER = ['overview', 'screens', 'codebook', 'trees', 'agreement', 'proposals', 'marks'];
  function encode(st) {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(st)) if (v !== undefined && v !== null && v !== '') q.set(k, typeof v === 'object' ? JSON.stringify(v) : v);
    return '#' + q.toString();
  }
  function decode() {
    const h = location.hash.replace(/^#/, '');
    if (!/(^|&)v=/.test(h)) return null;
    const q = new URLSearchParams(h);
    const st = {};
    for (const [k, v] of q) st[k] = /^[[{]/.test(v) ? (() => { try { return JSON.parse(v); } catch { return v; } })() : v;
    return st;
  }
  A.go = (v, params = {}, how = 'push') => {
    const prev = A.state;
    const { v: _drop, ...clean } = params || {};
    const st = { v, ...clean };
    if (prev.v !== v) A.views[prev.v]?.hide?.();
    A.state = st;
    document.body.setAttribute('data-view', v);
    const tab = v === 'screen' ? 'screens' : v;
    for (const b of A.$$('.tabs > button')) {
      if (b.dataset.to === tab) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    }
    const url = location.pathname + location.search + encode(st);
    try {
      if (how === 'push' && url !== location.pathname + location.search + location.hash) history.pushState(st, '', url);
      else history.replaceState(st, '', url);
    } catch {}
    try { localStorage.setItem('dpd-last', JSON.stringify(st)); } catch {}
    A.imgDemote();
    A.views[v]?.show?.(st, prev);
  };
  // a view updating its own parameters (a filter, a tab) replaces the entry
  A.set = (params) => { const { v, ...rest } = A.state; A.go(v, { ...rest, ...params }, 'replace'); };
  A.act.view = (el) => A.go(el.dataset.to, A.views[el.dataset.to]?.remember?.() || {});
  addEventListener('popstate', (e) => {
    const st = e.state || decode();
    if (st?.v) A.go(st.v, { ...st, v: undefined }, 'none');
  });

  // ---- start
  A.ready = {};
  A.boot = async () => {
    try {
      const res = await fetch(A.url('manifest.json'), { cache: 'no-store' });
      if (!res.ok) throw new Error(`The data folder is missing (${res.status}).`);
      manifest = await res.json();
      for (const old of (await window.caches?.keys?.().catch(() => [])) || []) {
        if (old.startsWith("dpd-") && old !== "dpd-" + manifest.stamp) window.caches.delete(old);
      }
      const core = await A.get('core.json');
      index(core);
      const snap = $('.top .snap');
      if (snap) snap.textContent = `${A.n(D.screens.length)} screens · copied ${core.built.slice(0, 10)}`;
      A.ready.core = Promise.resolve();
      A.ready.labels = A.get('labels.json').then((x) => { D.labels = x.labels; });
      A.ready.trees = A.get('trees.json').then((t) => { D.trees = t; regionCache.clear(); });
      A.ready.shapes = Promise.all([A.ready.labels, A.ready.trees]);
      A.ready.shapes.then(() => document.dispatchEvent(new CustomEvent('dpd:shapes')), () => {});
      let st = decode();
      if (!st) { try { st = JSON.parse(localStorage.getItem('dpd-last') || 'null'); } catch {} }
      if (!st?.v || !(st.v in A.views)) st = { v: 'overview' };
      A.go(st.v, { ...st, v: undefined }, 'replace');
    } catch (e) {
      paintStatus(e.message);
      const ov = $('.view[data-v="overview"] .vbody');
      if (ov) ov.innerHTML = `<div class="page"><p class="err">${esc(e.message)} This app reads its data from the folder “Design Patterns Dataset data” beside it.</p></div>`;
      document.body.setAttribute('data-view', 'overview');
    }
  };
  A.need = (...names) => Promise.all(names.map((n) => A.ready[n] || Promise.reject(new Error('not started'))));
  // A.need with a fallback drawn while waiting
  A.waitThen = (el, names, draw, skeleton) => {
    const p = A.need(...names);
    let settled = false;
    p.then(() => { settled = true; });
    queueMicrotask(() => { if (!settled && skeleton) el.innerHTML = skeleton; });
    return p.then(draw, (e) => { el.innerHTML = `<p class="err">${esc(e.message)}</p>`; });
  };

  A.ORDER = ORDER;
  const start = () => {
    if (window.marble?.pageOnly) window.marble.pageOnly('data-view', 'aria-current', 'aria-pressed', 'data-sel', 'data-hot');
    A.boot();
  };
  // Start once the page is parsed (so every view's script has registered)
  // and the carrier is here; a page opened with no host still reads its data.
  let started = false;
  const go = () => { if (!started) { started = true; start(); } };
  const parsed = () => {
    if (window.marble) go();
    else {
      addEventListener('marble:ready', go, { once: true });
      setTimeout(() => { if (!window.marble) go(); }, 4000);
    }
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', parsed, { once: true });
  else parsed();
})();
