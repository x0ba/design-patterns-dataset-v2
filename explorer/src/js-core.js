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
   files, inside data-marble-transient containers. What is saved is written on
   the page's parts (body.html), in Marble 0.4: the marks and the comparison
   tray, and what each view is set to. The runtime saves, checks and undoes
   those; there is no code here for it. */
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
  // Keep transient content (and focus) until its inputs change or the host
  // clears it. Data shards are replaced as a unit, so compare by identity.
  A.drawIfChanged = (el, inputs, draw) => {
    const prev = el._drawn;
    if (prev && prev.first === el.firstElementChild && prev.count === el.childElementCount &&
        inputs.length === prev.inputs.length && inputs.every((x, i) => x === prev.inputs[i])) return prev.result;
    const result = draw(el);
    el._drawn = { inputs, result, first: el.firstElementChild, count: el.childElementCount };
    return result;
  };
  A.selectRow = (list, index) => {
    const prev = list.querySelector('[aria-current]');
    const next = index < 0 ? null : list.children[index];
    if (prev !== next) {
      prev?.removeAttribute('aria-current');
      next?.setAttribute('aria-current', 'true');
    }
    A.reveal(list.closest('.pane'), next);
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
  // Choose once, before the manifest. A carrier appearing during a slow read
  // must not redirect subsequent shards, screenshots or retries.
  let folder = null, cachePrefix;
  A.dataDir = () => (folder ? folder + '/' : '') + 'Design Patterns Dataset data/';
  A.url = (name) =>
    folder != null ? '/drive/file?path=' + encodeURIComponent(A.dataDir() + name) : 'data/' + name;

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
    try { return 'caches' in window ? await caches.open(cachePrefix + manifest.stamp) : null; } catch { return null; }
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
    const data = JSON.parse(text);
    if (store) store.put(key, new Response(text, { headers: { 'Content-Type': 'application/json' } })).catch(() => {});
    return data;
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
  // an origin and a batch as they are written in a value: a word and a time,
  // which stay right when a new copy of the data adds more of either
  A.originKey = (o) => A.originName(o).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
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
  function discard(index) {
    const [job] = queue.splice(index, 1);
    IMG[job.size].delete(job.key);
    job.rej(new Error('Image no longer queued'));
  }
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
    entry.p.catch(() => { if (map.get(key) === entry) map.delete(key); });
    map.set(key, entry);
    queue.push(job);
    pump();
    while (map.size > MAX[size]) {
      const [oldKey, old] = map.entries().next().value;
      if (old.job && !old.job.started) discard(queue.indexOf(old.job));
      else {
        map.delete(oldKey);
        if (old.blob) URL.revokeObjectURL(old.blob);
        else map.set(oldKey, old); // keep the three in-flight requests shared
      }
    }
    return entry.p;
  };
  A.imgNow = (s, size = 'm') => IMG[size].get(s.img)?.blob || null;
  // The grid replaces its priorities on each render. Keep requests from
  // other views on the same job, with their own priority, even after a scroll.
  const gallery = new Map();
  const galleryRequests = new WeakMap();
  const galleryOnly = -Infinity;
  A.galleryImages = (tiles) => {
    tiles = tiles.filter(({ img }) => img.isConnected);
    gallery.clear();
    for (const { s, prio } of tiles) gallery.set(s.img, Math.max(gallery.get(s.img) || 0, prio));
    for (let i = queue.length - 1; i >= 0; i--) {
      const job = queue[i];
      if (job.prio === galleryOnly && !gallery.has(job.key)) discard(i);
    }
    // An idle queue starts immediately, so submit visible tiles first.
    for (const { img, s } of tiles.sort((a, b) => b.prio - a.prio)) {
      if (img.dataset.ok != null) continue;
      // A failure removes its cache entry. Retry on the next render, but
      // never attach twice to the same request or retry from a rejection.
      const entry = IMG.m.get(s.img);
      if (entry && galleryRequests.get(img) === entry) continue;
      A.setImg(img, s, 'm', galleryOnly);
      galleryRequests.set(img, IMG.m.get(s.img));
    }
  };
  const priority = (job) => job.size === 'm' ? Math.max(job.prio, gallery.get(job.key) ?? -Infinity) : job.prio;
  function pump() {
    while (active < LIMIT && queue.length) {
      let best = 0;
      for (let i = 1; i < queue.length; i++) if (priority(queue[i]) > priority(queue[best])) best = i;
      const job = queue.splice(best, 1)[0];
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

  // ---- where you are, and what each view is set to
  //
  // All of it is values on elements. The page's part (.app) says which view is
  // up; each view's part declares its own filters, order and subject. They are
  // declared `look`: kept in the file, each open tab's own, and passed over by
  // undo. A control in the page changes one by naming it (data-marble-do,
  // data-marble-field); a script changes one with A.put. Either way the change
  // comes back through A.sync, which draws what the values say, so an agent
  // that sets a value on the element moves the page the same way.
  //
  // The address carries the current view's values too, for Back and for links.
  const R = () => window.marbleRecords;
  A.app = () => $('.app');
  A.part = (v) => $('.view.v-' + v);
  A.view = () => A.app()?.getAttribute('data-view') || 'overview';
  // which of a view's values ride in the address
  const ADDRESS = {
    screens: ['search', 'show', 'from', 'contains', 'unclassified', 'rated', 'agreement', 'alpha-from', 'alpha-to', 'topic', 'batch', 'order'],
    screen: ['screen', 'region', 'panel'],
    codebook: ['entry', 'level', 'health', 'search', 'order', 'value', 'group-by'],
    trees: ['tab', 'repeat', 'query', 'from', 'left', 'right'],
    agreement: ['pair'],
    proposals: ['proposal', 'state', 'search', 'order'],
  };
  const ORDER = ['overview', 'screens', 'codebook', 'trees', 'agreement', 'proposals', 'marks'];

  // the fields a view declares, read once from its own declaration
  const declared = new Map();
  A.fields = (v) => {
    if (declared.has(v)) return declared.get(v);
    const el = A.part(v);
    let hit = null;
    const visit = (c) => { for (const r of c.records) { if (r.el === el) hit = c.schema.fields; for (const x of Object.values(r.sub)) visit(x); } };
    if (el?.hasAttribute('data-marble-part')) for (const c of R().model().list) visit(c);
    const out = new Map();
    for (const f of hit?.values() || []) if (f.look) out.set(f.name, { name: f.name, type: f.type, blank: f.type === 'toggle' ? f.default === 'yes' : f.type === 'choice' ? f.options[0].value : f.default });
    if (hit || !el?.hasAttribute('data-marble-part')) declared.set(v, out);
    return out;
  };
  const typed = (f, raw) => {
    if (f.type === 'toggle') return raw != null;
    if (f.type === 'tags') return raw ? raw.split(/\s+/).filter(Boolean) : [];
    if (raw == null || raw === '') return f.type === 'choice' ? f.blank : f.type === 'string' ? '' : f.blank == null ? null : +f.blank;
    return f.type === 'string' || f.type === 'choice' ? raw : +raw;
  };
  // what a view is set to: { name: value }, numbers as numbers, tags as lists
  A.vals = (v) => {
    const el = A.part(v), out = {};
    for (const f of A.fields(v).values()) out[f.name] = typed(f, el.getAttribute('data-' + f.name));
    return out;
  };
  const same = (a, b) => String(a ?? '') === String(b ?? '');
  // every value the address carries, back where the view starts
  A.blank = (v) => Object.fromEntries((ADDRESS[v] || []).map((k) => [k, A.fields(v).get(k)?.blank ?? null]));
  A.put = (v, values) => {
    const el = A.part(v), now = A.vals(v), send = {};
    for (const [k, x] of Object.entries(values)) {
      const f = A.fields(v).get(k);
      if (!f) continue;
      const want = f.type === 'toggle' ? !!x : Array.isArray(x) ? x.join(' ') : x === '' || x === undefined ? null : x;
      const have = Array.isArray(now[k]) ? now[k].join(' ') : now[k];
      if (!same(want, have)) send[k] = want;
    }
    if (Object.keys(send).length) R().do({ do: 'set', record: el, values: send }, { el });
  };
  // go to a view, setting what it is about. `how` is what the address does:
  // push (Back returns here), replace, or none (Back itself brought us)
  let how = null;
  A.go = (v, values = {}, h = 'push') => {
    how = h;
    try {
      if (Object.keys(values).length) A.put(v, values);
      if (A.view() !== v) R().do({ do: 'set', record: A.app(), field: 'view', value: v }, { el: A.app() });
    } finally { how = null; }
  };
  A.set = (values) => A.put(A.view(), values);

  function encode(v) {
    const q = new URLSearchParams({ v });
    if (ADDRESS[v]) {
      const now = A.vals(v), blank = A.blank(v);
      for (const k of ADDRESS[v]) {
        const x = Array.isArray(now[k]) ? now[k].join(' ') : now[k];
        if (!same(x, blank[k])) q.set(k, x === true ? 'yes' : x === false ? 'no' : x);
      }
    }
    return '#' + q.toString();
  }
  function decode() {
    const q = new URLSearchParams(location.hash.replace(/^#/, ''));
    const v = q.get('v');
    if (!v || !(v in A.views)) return null;
    const values = A.blank(v);
    for (const [k, x] of q) if (k in values) values[k] = A.fields(v).get(k).type === 'toggle' ? x === 'yes' : x;
    return { v, values };
  }
  const sig = (v) => { const el = A.part(v); return [...A.fields(v).keys()].map((k) => el.getAttribute('data-' + k) ?? '\u0000').join('\u0001'); };

  // Draw what the values say. Runs after every change to the page's parts, by
  // a person, by undo, by another tab or by an agent; does nothing when the
  // view and its values are what is already drawn.
  let drawn = { v: null, sig: '' };
  A.sync = () => {
    if (!D.core) return;
    const v = A.view(), s = sig(v);
    if (v !== drawn.v || s !== drawn.sig) {
      const prev = drawn.v;
      drawn = { v, sig: s };
      if (prev !== v) {
        if (prev) A.views[prev]?.hide?.();
        A.imgDemote();
        for (const b of A.$$('.tabs > button')) {
          if (b.dataset.marbleDo === 'set view=' + (v === 'screen' ? 'screens' : v)) b.setAttribute('aria-current', 'page');
          else b.removeAttribute('aria-current');
        }
      }
      const h = how || (prev && prev !== v ? 'push' : 'replace');
      const url = location.pathname + location.search + encode(v);
      if (h !== 'none') try { history[h === 'push' && url !== location.pathname + location.search + location.hash ? 'pushState' : 'replaceState'](null, '', url); } catch {}
      A.views[v]?.show?.(prev);
    }
    A.press();
    A.paintMarks?.();
    A.paintTray?.();
  };
  document.addEventListener('marble:records', A.sync);
  // a button that sets a value is pressed while the value is the one it sets
  A.press = (root = document) => {
    for (const b of root.querySelectorAll('[data-marble-do^="set "], [data-marble-do^="toggle "]')) {
      if (b.parentElement.matches('.tabs')) continue;
      const el = b.closest('[data-marble-part]');
      const [verb, arg] = b.dataset.marbleDo.split(' ');
      const [k, x] = arg.split('=');
      const on = String(verb === 'toggle' ? el.hasAttribute('data-' + k) : el.getAttribute('data-' + k) === x);
      if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on);
    }
  };
  // the small numbers beside a view's own controls: { 'show all-screens': 1576 }
  A.counts = (v, map) => {
    for (const el of A.part(v).querySelectorAll('[data-count]')) {
      const x = map[el.dataset.count];
      const t = x == null ? '' : typeof x === 'number' ? A.n(x) : x;
      if (el.textContent !== t) el.textContent = t;
    }
  };
  // options drawn from the data, in a select bound to a value
  A.options = (sel, html, value) => {
    if (sel._html !== html) { sel._html = html; sel.innerHTML = html.replaceAll('<option', '<option data-marble-transient'); }
    if (sel.value !== String(value ?? '')) sel.value = value ?? '';
  };
  addEventListener('popstate', () => { const st = decode(); if (st) A.go(st.v, st.values, 'none'); });

  // ---- start
  A.ready = {};
  A.boot = async () => {
    try {
      const res = await fetch(A.url('manifest.json'), { cache: 'no-store' });
      if (!res.ok) throw new Error(`The data folder is missing (${res.status}).`);
      manifest = await res.json();
      for (const old of (await window.caches?.keys?.().catch(() => [])) || []) {
        // Before folder scoping, caches used just the ten hex digits from kit/build.py.
        const legacy = /^dpd-[0-9a-f]{10}$/.test(old);
        const stale = old.startsWith(cachePrefix) && old !== cachePrefix + manifest.stamp;
        if (legacy || stale) window.caches.delete(old).catch(() => {});
      }
      const core = await A.get('core.json');
      index(core);
      A.ready.core = Promise.resolve();
      A.ready.labels = A.get('labels.json').then((x) => { D.labels = x.labels; });
      A.ready.trees = A.get('trees.json').then((t) => { D.trees = t; regionCache.clear(); });
      A.ready.shapes = Promise.all([A.ready.labels, A.ready.trees]);
      A.ready.shapes.then(() => document.dispatchEvent(new CustomEvent('dpd:shapes')), () => {});
      const st = decode();
      if (st) A.go(st.v, st.values, 'replace');
      A.sync();
    } catch (e) {
      paintStatus(e.message);
      const ov = $('.v-overview .vbody');
      if (ov) ov.innerHTML = `<div class="page"><p class="err">${esc(e.message)} This app reads its data from the folder “Design Patterns Dataset data” beside it.</p></div>`;
      A.app().setAttribute('data-view', 'overview');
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
  let started = false;
  const start = (host) => {
    if (started || !window.marbleRecords) return;
    started = true;
    paintStatus();
    if (host) folder = String(host.app).split('/').slice(0, -1).join('/');
    // Two copies on the same origin can have the same stamp.
    const source = host ? A.url('') : new URL('data/', document.baseURI).pathname;
    cachePrefix = 'dpd-' + encodeURIComponent(source) + ':';
    host?.pageOnly?.('aria-current', 'aria-pressed', 'data-sel', 'data-hot', 'data-filters', 'data-off');
    A.boot();
  };
  // A top-level page can still be waiting for a carrier. Only a static
  // export explicitly opts out of that wait. Marble injects its own markers.
  const parsed = () => {
    if (window.marble?.app != null) return start(window.marble);
    const hosted = window.marble || $('script[data-marble-app], meta[name="marble-version"]');
    if (!hosted && $('meta[name="dpd-standalone"][content="true"]')) return start();
    addEventListener('marble:ready', (e) => {
      const host = e.detail?.app != null ? e.detail : window.marble;
      if (host?.app != null) start(host);
    });
    if (hosted) $('.top .status').textContent = 'Waiting for Marble…';
    else setTimeout(() => { if (!window.marble || window.marble.app != null) start(window.marble); }, 4000);
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', parsed, { once: true });
  else parsed();
})();
