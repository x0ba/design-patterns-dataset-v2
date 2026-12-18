/* Trees: interfaces read as trees of patterns.

   Repeats   the subtrees that recur across screens, each with every place it
             occurs lined up on its root, the way a genomics viewer stacks every
             neighbourhood that carries one gene, and what it usually sits in.
   Find      build a small tree (an entry, what it directly or anywhere holds)
             and find every screen that contains it, with the matched regions
             shaded on each picture, as a structure search shades its query on
             every molecule. Near misses are ranked by how much of it they have.
   Compare   two screens' trees side by side: regions that pair up carry the
             same number on both pictures, and a mapping list says what is
             shared, relabelled, or only on one side.
   Map       every screen placed by how alike its tree is to the others, with
             the links of a spanning tree so families read as branches. */
(() => {
  const A = (window.DPD = window.DPD || {});
  const esc = (s) => A.esc(s);
  const D = A.D;
  const root = () => document.querySelector('.view[data-v="trees"] .vbody');
  let T = { t: 'repeats', r: 0, rq: '', rs: 'count', q: null, partial: false, a: null, b: null, thr: 20, mf: 'all', color: 'origin', from: '' };
  let lastFind = null;

  // ---- a query as a small outline
  A.miniTree = (q, big = false) => {
    const nm = (e) => (e === A.ANY ? 'Any region' : A.entryName(e, -1));
    const node = (n) => `<span class="mtn"><span class="lv" data-l="${n.e === A.ANY ? 3 : A.entryLevel(n.e)}"></span>${esc(nm(n.e))}${n.deep ? '<span class="faint"> anywhere inside</span>' : ''}</span>${n.kids.length ? `<span class="mtk">${n.kids.map(node).join('')}</span>` : ''}`;
    return `<span class="mt${big ? ' big' : ''}">${node(q)}</span>`;
  };

  // ---- aligned occurrences: each root scaled to one width, matched regions in it
  function aligned(hits, limit) {
    const rows = [];
    for (const h of hits) {
      for (const occ of h.occ) {
        if (rows.length >= limit) break;
        rows.push({ s: h.s, occ, full: h.full });
      }
      if (rows.length >= limit) break;
    }
    return rows.map(({ s, occ }) => {
      const R = A.regions(s.i);
      const r = R[occ[0]];
      const marks = occ.map((k) => [R[k].x, R[k].y, R[k].w, R[k].h, R[k].level]);
      const tw = 300, th = Math.max(60, Math.min(220, Math.round((tw * r.h) / Math.max(1, r.w))));
      return `<figure class="al"><button data-act="tr-open" data-s="${s.i}" data-k="${r.k}">${A.crop(s, [r.x, r.y, r.w, r.h], tw, th, { pad: 0.02, marks })}</button><figcaption><span class="t">${esc(A.screenName(s))}</span><span class="faint">${esc(R[r.parent]?.name || 'top of the tree')}</span></figcaption></figure>`;
    }).join('');
  }
  function insideOf(hits) {
    const m = new Map();
    for (const h of hits) if (h.full) for (const occ of h.occ) {
      const R = A.regions(h.s.i);
      const p = R[R[occ[0]].parent];
      const key = p ? p.e : 'top';
      m.set(key, (m.get(key) || 0) + 1);
    }
    return [...m].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([e, n]) => ({ label: e === 'top' ? 'Nothing (top of the tree)' : A.entryName(e, -1), n, l: e === 'top' ? null : A.entryLevel(e), act: e === 'top' ? null : 'tr-wrap', data: `data-e="${e}"` }));
  }
  function originShare(hits) {
    const scr = hits.filter((h) => h.full).map((h) => h.s);
    const all = D.screens.filter((s) => D.labels[s.i]?.length);
    return D.core.origins.map((o, i) => {
      const mine = scr.filter((s) => s.origin === i).length;
      const base = all.filter((s) => s.origin === i).length;
      return { label: o, n: scr.length ? mine / scr.length : 0, base: base / all.length, text: A.pct(scr.length ? mine / scr.length : 0) };
    });
  }

  // ---------------------------------------------------------------- repeats
  function repRows() {
    const w = T.rq.toLowerCase().split(/\s+/).filter(Boolean);
    const rows = D.trees.rep.map((r, i) => ({ r, i, q: A.q(r[3]) })).filter(({ r }) => w.every((x) => r[0].toLowerCase().includes(x)));
    const key = { count: (x) => -x.r[1], screens: (x) => -x.r[2], size: (x) => -A.qSize(x.q) * 1000 - x.r[1] }[T.rs];
    return rows.sort((a, b) => key(a) - key(b));
  }
  function repeats(el) {
    const rows = repRows();
    const cur = D.trees.rep[T.r] ? +T.r : rows[0]?.i ?? 0;
    const r = D.trees.rep[cur];
    el.innerHTML = `<div class="split trsplit"><aside class="pane rail replist">
        <label class="fsearch">${A.icon('search')}<input class="field" data-in="tr-rq" placeholder="Find a subtree by an entry in it" value="${esc(T.rq)}"></label>
        <div class="seg wide">${[['count', 'Most often'], ['screens', 'Most screens'], ['size', 'Largest']].map(([k, l]) => `<button data-act="tr-rs" data-k="${k}" aria-pressed="${T.rs === k}">${l}</button>`).join('')}</div>
        <p class="small faint">${A.plural(rows.length, 'repeated subtree')}</p>
        <ol class="reps">${rows.map(({ r, i, q }) => `<li${i === cur ? ' aria-current="true"' : ''}><button data-act="tr-rep" data-r="${i}">${A.miniTree(q)}<span class="rc"><b>${r[1]}</b><span class="faint">on ${r[2]}</span></span></button></li>`).join('')}</ol>
      </aside><section class="pane sheet repdetail"></section></div>`;
    A.reveal(el.querySelector('.replist'), el.querySelector('.reps [aria-current]'));
    if (r) repDetail(el.querySelector('.repdetail'), r, cur);
  }
  function repDetail(box, r, i) {
    const q = A.q(r[3]);
    const res = A.searchAll(q);
    box.innerHTML = `<div class="page">
      <header class="ehead"><div><h2>${esc(r[0])}</h2><p class="sub">${r[1]} times on ${r[2]} screens, as the pattern miner counted it. The matcher here finds it ${A.n(res.occurrences)} times on ${A.plural(res.screens, 'screen')}.</p></div>${A.starBtn('repeat', String(i), r[0])}</header>
      <div class="qbig">${A.miniTree(q, true)}</div>
      <div class="acts"><button class="btn" data-act="tr-refine" data-r="${i}">${A.icon('tree')}Refine this as a search</button><button class="btn" data-act="tr-map-hl" data-r="${i}">Show on the map</button></div>
      <div class="two">
        <section class="sec"><header><h3>What it sits inside</h3><span class="sub">press one to add it to the search</span></header>${A.bars(insideOf(res.hits))}</section>
        <section class="sec"><header><h3>Where it appears</h3><span class="sub">share of its screens; the mark is the dataset’s share</span></header>${A.bars(originShare(res.hits), { max: 1, cls: 'share' })}</section>
      </div>
      <section class="sec"><header><h3>Every occurrence, lined up on its root</h3><span class="sub">the shaded boxes are the matched regions</span></header>
        <div class="crops aligned">${aligned(res.hits, 40)}</div>
        ${res.occurrences > 40 ? `<button class="btn more" data-act="tr-refine" data-r="${i}">See all ${A.n(res.occurrences)} in Find</button>` : ''}
      </section></div>`;
    A.lastHits = res.hits;
    A.watch(box);
  }

  // ---------------------------------------------------------------- find
  function entryOptions(sel) {
    const opt = (v, l) => `<option value="${v}"${sel === v ? ' selected' : ''}>${esc(l)}</option>`;
    return opt(A.ANY, 'Any region') + opt(-1, 'Unclassified region') + [0, 1, 2].map((lv) => `<optgroup label="${A.LEVELS_PL[lv]}">${D.book.filter((b) => b.level === lv).sort((a, b) => a.name.localeCompare(b.name)).map((b) => opt(b.i, b.name)).join('')}</optgroup>`).join('');
  }
  function editor(q, path = '') {
    return `<li class="qn" data-path="${path}">
      <div class="qrow"><span class="lv" data-l="${q.e === A.ANY ? 3 : A.entryLevel(q.e)}"></span>
        <select class="field small" data-in="tr-qe" data-path="${path}" aria-label="Entry">${entryOptions(q.e)}</select>
        ${path ? `<div class="seg sm">${[[0, 'directly inside'], [1, 'anywhere inside']].map(([k, l]) => `<button data-act="tr-qdeep" data-path="${path}" data-k="${k}" aria-pressed="${+q.deep === k}">${l}</button>`).join('')}</div>` : '<span class="faint small">the root</span>'}
        <button class="btn quiet" data-act="tr-qadd" data-path="${path}">${A.icon('plus')}Holds…</button>
        ${path ? `<button class="btn-icon" data-act="tr-qdel" data-path="${path}" title="Remove this part">${A.icon('x')}</button>` : ''}
      </div>
      ${q.kids.length ? `<ol>${q.kids.map((k, i) => editor(k, path + (path ? '.' : '') + i)).join('')}</ol>` : ''}</li>`;
  }
  const at = (q, path) => (path ? path.split('.').reduce((n, i) => n.kids[+i], q) : q);
  function find(el) {
    if (!T.q) T.q = { e: D.byEntry.get('card')?.i ?? 0, deep: false, kids: [{ e: D.byEntry.get('badge')?.i ?? 1, kids: [], deep: false }] };
    const q = T.q;
    const res = A.searchAll(q, { partial: T.partial });
    lastFind = res;
    const full = res.hits.filter((h) => h.full);
    const near = res.hits.filter((h) => !h.full);
    const ref = JSON.stringify(A.qArr(q));
    el.innerHTML = `<div class="pane sheet findpane"><div class="page">
      <header class="ehead"><div><h2>Find screens that contain a subtree</h2><p class="sub">Start from an entry, then say what it holds. Every screen whose tree has that shape is listed, with the matched regions shaded.</p></div></header>
      <div class="qed"><ol class="qtree">${editor(q)}</ol>
        <div class="qfoot"><button class="chip" data-act="tr-partial" aria-pressed="${T.partial}">Include near misses</button>
        ${A.starBtn('query', ref, A.qName(q))}${T.from ? `<button class="btn quiet" data-act="tr-from">${A.icon('back')}Back to the screen it came from</button>` : ''}</div></div>
      <p class="rsum"><b>${res.screens ? `Found ${A.n(res.occurrences)} times on ${A.plural(res.screens, 'screen')}` : 'No screen has this exact shape'}</b>${near.length ? ` · ${A.plural(near.length, 'near miss', 'near misses')}` : ''}
        ${res.screens ? `<span class="seg sm">${[['grid', 'Screens'], ['aligned', 'Lined up']].map(([k, l]) => `<button data-act="tr-fv" data-k="${k}" aria-pressed="${(T.fv || 'grid') === k}">${l}</button>`).join('')}</span>` : ''}</p>
      <div class="fres"></div>
    </div></div>`;
    const box = el.querySelector('.fres');
    const show = (T.fv || 'grid') === 'aligned' ? `<div class="crops aligned">${aligned(full, 80)}</div>` : `<div class="tgrid">${full.slice(0, T.fn || 60).map((h) => tileFor(h)).join('')}</div>${full.length > (T.fn || 60) ? `<button class="btn more" data-act="tr-fmore">Show more of ${A.n(full.length)}</button>` : ''}`;
    box.innerHTML = show + (near.length ? `<h3 class="mtop">Near misses <span class="faint">ranked by how much of the subtree they have</span></h3><div class="tgrid">${near.slice(0, 30).map((h) => tileFor(h)).join('')}</div>` : '');
    A.lastHits = res.hits;
    A.watch(box);
  }
  function tileFor(h) {
    const R = A.regions(h.s.i);
    const only = new Set(h.occ.flat());
    return A.tile(h.s, {
      act: 'tr-open', extra: ` data-k="${h.occ[0][0]}"`,
      overlay: A.overlay(R, { only, cls: 'hl' }),
      meta2: h.full ? (h.occ.length > 1 ? `${h.occ.length} occurrences` : 'One occurrence') : `${h.n} of ${A.qSize(T.q)} parts`,
    });
  }

  // ---------------------------------------------------------------- compare
  function screenBox(s, R, pairs, side, filter) {
    const num = new Map();
    pairs.forEach((p, i) => { if (p[2]) num.set(side === 'a' ? p[0] : p[1], i + 1); });
    const matched = new Set(num.keys());
    const labels = [...num].map(([k, n]) => { const r = R[k]; return `<g data-k="${k}"><rect class="nb" x="${r.x}" y="${r.y}" width="${String(n).length * 13 + 12}" height="22" rx="4"/><text x="${r.x + 6}" y="${r.y + 16}">${n}</text></g>`; }).join('');
    return `<div class="cside" data-side="${side}">
      <header><b>${esc(A.screenName(s))}</b><span class="faint small">${esc(s.repo)} · #${s.id}</span><button class="btn quiet" data-act="tr-cclear" data-side="${side}">Change</button></header>
      <button class="pic" data-act="tr-open" data-s="${s.i}"><img alt="" class="full">
        ${A.overlay(R, { only: matched, cls: 'pair' })}${A.overlay(R.filter((r) => !matched.has(r.k)), { cls: 'lone' })}
        <svg class="ov nums" viewBox="0 0 1280 800" preserveAspectRatio="none">${labels}</svg></button></div>`;
  }
  function picker(side, other) {
    const sa = other ? D.byId.get(+other) : null;
    let near = '';
    if (sa) {
      const nb = D.trees.nb[sa.i] || [];
      const rows = [];
      for (let i = 0; i < nb.length; i += 2) if (nb[i + 1] >= T.thr) rows.push([D.screens[nb[i]], nb[i + 1]]);
      near = `<h3>Most alike to ${esc(A.screenName(sa))}</h3>
        <label class="thr"><span>At least</span><input type="range" min="0" max="80" step="5" value="${T.thr}" data-in="tr-thr"><b>${T.thr}% alike</b></label>
        <div class="tgrid sm">${rows.slice(0, 24).map(([s, sc]) => A.tile(s, { act: 'tr-cpick', extra: ` data-side="${side}"`, meta2: `${sc}% alike` })).join('') || '<p class="empty">None this alike. Lower the bar.</p>'}</div>`;
    }
    const starred = [...document.querySelectorAll('ol.marks li.mark[data-kind="screen"]')].map((li) => D.byId.get(+li.dataset.ref)).filter(Boolean);
    return `<div class="cpick"><h3>${side === 'a' ? 'First screen' : 'Second screen'}</h3>
      <label class="fsearch"><input class="field" data-in="tr-cnum" data-side="${side}" placeholder="Screen number, then Enter" inputmode="numeric"></label>
      ${starred.length ? `<h4>Starred</h4><div class="tgrid sm">${starred.slice(0, 12).map((s) => A.tile(s, { act: 'tr-cpick', extra: ` data-side="${side}"` })).join('')}</div>` : ''}
      ${near}
      ${!sa && !starred.length ? '<p class="faint small">Open a screen and press “Compare trees”, or type a screen number.</p>' : ''}</div>`;
  }
  function compare(el) {
    const sa = T.a ? D.byId.get(+T.a) : null, sb = T.b ? D.byId.get(+T.b) : null;
    if (!sa || !sb) {
      el.innerHTML = `<div class="pane sheet"><div class="page"><h2>Compare two screens’ trees</h2><p class="sub">Regions that sit in the same place in both trees pair up and carry the same number.</p><div class="cpicks">${sa ? `<div class="cpick">${A.tile(sa, { act: 'tr-cclear', extra: ' data-side="a"', meta2: 'Press to change' })}</div>` : picker('a', null)}${sb ? `<div class="cpick">${A.tile(sb, { act: 'tr-cclear', extra: ' data-side="b"', meta2: 'Press to change' })}</div>` : picker('b', T.a)}</div></div></div>`;
      A.watch(el);
      return;
    }
    const ra = A.regions(sa.i), rb = A.regions(sb.i);
    const { pairs, score } = A.align(ra, rb);
    const inA = new Set(pairs.map((p) => p[0])), inB = new Set(pairs.map((p) => p[1]));
    const rows = [];
    pairs.forEach((p, i) => rows.push({ kind: p[2] ? 'same' : 'relabel', a: ra[p[0]], b: rb[p[1]], n: i + 1 }));
    for (const r of ra) if (!inA.has(r.k)) rows.push({ kind: 'onlyA', a: r });
    for (const r of rb) if (!inB.has(r.k)) rows.push({ kind: 'onlyB', b: r });
    const F = { all: () => true, same: (r) => r.kind === 'same', diff: (r) => r.kind === 'relabel', onlyA: (r) => r.kind === 'onlyA', onlyB: (r) => r.kind === 'onlyB' };
    const cnt = Object.fromEntries(Object.keys(F).map((k) => [k, rows.filter(F[k]).length]));
    const cell = (r, side) => (r ? `<span class="mapc" data-k="${r.k}" data-side="${side}"><span class="lv" data-l="${r.level}"></span>${esc(r.name)}</span>` : '<span class="faint">–</span>');
    const nbA = D.trees.nb[sa.i] || [];
    el.innerHTML = `<div class="pane sheet"><div class="page wide">
      <header class="chead"><div><h2>${A.pct(score)} of regions pair up</h2><p class="sub">${cnt.same} pairs with the same entry, ${cnt.diff} in the same place with a different label, ${cnt.onlyA} only on the left, ${cnt.onlyB} only on the right.</p></div>
        <div class="acts"><button class="btn" data-act="tr-swap">${A.icon('swap')}Swap</button>${nbA.length ? `<button class="btn" data-act="tr-cnext">Next most alike to the left</button>` : ''}${A.starBtn('pair', `${sa.id}|${sb.id}`, `${A.screenName(sa)} and ${A.screenName(sb)}`)}</div></header>
      <div class="cpair">${screenBox(sa, ra, pairs, 'a')}${screenBox(sb, rb, pairs, 'b')}</div>
      <section class="sec"><header><h3>Region by region</h3><div class="seg sm">${[['all', 'All'], ['same', 'Same entry'], ['diff', 'Relabelled'], ['onlyA', 'Only left'], ['onlyB', 'Only right']].map(([k, l]) => `<button data-act="tr-mf" data-k="${k}" aria-pressed="${T.mf === k}">${l} <span class="cn">${cnt[k]}</span></button>`).join('')}</div></header>
        <table class="maptab"><thead><tr><th></th><th>Left</th><th>Right</th></tr></thead><tbody>${rows.filter(F[T.mf] || F.all).map((r) => `<tr data-kind="${r.kind}"><td class="faint">${r.n && r.kind === 'same' ? r.n : ''}</td><td>${cell(r.a, 'a')}</td><td>${cell(r.b, 'b')}</td></tr>`).join('')}</tbody></table>
      </section></div></div>`;
    for (const [side, s] of [['a', sa], ['b', sb]]) A.setImg(el.querySelector(`.cside[data-side="${side}"] img`), s, 'l', 4);
  }

  // ---------------------------------------------------------------- map
  const M = { scale: 1, x: 0, y: 0, hot: -1, pts: [] };
  const ORIGIN_COL = ['#c08a2e', '#6f8fae', '#4f9372', '#b4533e'];
  function mapView(el) {
    el.innerHTML = `<div class="mapwrap"><div class="maptools">
        <span class="small faint">Each dot is a screen, placed by how alike its tree is to the others. Lines join each screen to its nearest neighbour in a spanning tree.</span>
        <div class="seg sm">${[['origin', 'Origin'], ['alpha', 'Agreement'], ['find', 'Last search']].map(([k, l]) => `<button data-act="tr-color" data-k="${k}" aria-pressed="${T.color === k}">${l}</button>`).join('')}</div>
        <span class="mlegend">${T.color === 'origin' ? D.core.origins.map((o, i) => `<span><i style="background:${ORIGIN_COL[i]}"></i>${esc(o)}</span>`).join('') : T.color === 'alpha' ? `<span>α low ${[0, 0.25, 0.5, 0.75, 1].map((a) => `<i class="st" style="background:hsl(205 ${20 + a * 45}% ${72 - a * 38}%)"></i>`).join('')}&nbsp; high</span>` : `<span><i style="background:var(--ink)"></i>${A.lastHits ? A.plural(A.lastHits.filter((h) => h.full).length, 'match', 'matches') : 'Run a search first'}</span>`}</span>
        <button class="btn quiet" data-act="tr-mapfit">Fit</button></div>
      <canvas class="map"></canvas><div class="mtip" hidden></div></div>`;
    M.pts = [];
    D.trees.map.forEach((p, i) => { if (p) M.pts.push({ i, x: p[0], y: p[1] }); });
    drawMap();
  }
  function drawMap() {
    const cv = root().querySelector('canvas.map');
    if (!cv) return;
    const box = cv.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.max(1, box.width * dpr); cv.height = Math.max(1, box.height * dpr);
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, box.width, box.height);
    const pad = 28;
    const sc = Math.min(box.width - pad * 2, box.height - pad * 2) / 1000 * M.scale;
    const ox = (box.width - 1000 * sc) / 2 + M.x, oy = (box.height - 1000 * sc) / 2 + M.y;
    M.tf = (p) => [ox + p[0] * sc, oy + p[1] * sc];
    // canvas cannot read light-dark(); ask the page for the painted colours
    const probe = (v) => { const i = document.createElement('i'); i.style.color = `var(${v})`; root().append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
    const ink = probe('--ink'), line = probe('--muted');
    // only the short links: a long one is the layout bridging two families,
    // not a likeness worth drawing
    g.strokeStyle = line; g.globalAlpha = 0.35; g.lineWidth = 1;
    g.beginPath();
    for (const [a, b] of D.trees.mst) {
      const pa = D.trees.map[a], pb = D.trees.map[b];
      if (!pa || !pb || Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) > 70) continue;
      const [x1, y1] = M.tf(pa), [x2, y2] = M.tf(pb);
      g.moveTo(x1, y1); g.lineTo(x2, y2);
    }
    g.stroke();
    g.globalAlpha = 1;
    const hits = T.color === 'find' && A.lastHits ? new Set(A.lastHits.filter((h) => h.full).map((h) => h.s.i)) : null;
    const r = Math.max(2.2, Math.min(5, 2.6 * Math.sqrt(M.scale)));
    for (const p of M.pts) {
      const s = D.screens[p.i];
      const [x, y] = M.tf([p.x, p.y]);
      let col;
      if (T.color === 'origin') col = ORIGIN_COL[s.origin];
      else if (T.color === 'alpha') col = s.alpha == null ? '#999' : `hsl(${205} ${20 + s.alpha * 45}% ${72 - s.alpha * 38}%)`;
      else col = hits?.has(p.i) ? ink : 'rgba(150,150,150,.3)';
      g.fillStyle = col;
      g.beginPath(); g.arc(x, y, hits?.has(p.i) ? r + 1.5 : r, 0, Math.PI * 2); g.fill();
    }
    if (M.hot >= 0) {
      const s = D.screens[M.hot];
      const [x, y] = M.tf(D.trees.map[M.hot]);
      g.strokeStyle = ink; g.lineWidth = 2;
      g.beginPath(); g.arc(x, y, r + 4, 0, Math.PI * 2); g.stroke();
      const nb = D.trees.nb[M.hot] || [];
      g.lineWidth = 1.2;
      for (let i = 0; i < Math.min(nb.length, 10); i += 2) {
        const q = D.trees.map[nb[i]];
        if (!q) continue;
        const [x2, y2] = M.tf(q);
        g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      }
      void s;
    }
  }
  function nearest(e) {
    const cv = root().querySelector('canvas.map');
    const b = cv.getBoundingClientRect();
    const mx = e.clientX - b.left, my = e.clientY - b.top;
    let best = -1, bd = 14 * 14;
    for (const p of M.pts) {
      const [x, y] = M.tf([p.x, p.y]);
      const d = (x - mx) ** 2 + (y - my) ** 2;
      if (d < bd) { bd = d; best = p.i; }
    }
    return { best, mx, my };
  }

  // ---------------------------------------------------------------- frame
  const TABS = [['repeats', 'Repeats'], ['find', 'Find'], ['compare', 'Compare'], ['map', 'Map']];
  function paint() {
    const el = root();
    el.querySelector('.trtabs').innerHTML = TABS.map(([k, l]) => `<button data-act="tr-tab" data-k="${k}" aria-pressed="${T.t === k}">${l}</button>`).join('');
    const body = el.querySelector('.trbody');
    if (!D.trees || !D.labels) { body.innerHTML = `<div class="page"><p class="skel-line" style="width:30%"></p><p class="skel-line" style="width:55%"></p></div>`; return; }
    body.dataset.t = T.t;
    ({ repeats, find, compare, map: mapView })[T.t](body);
  }
  const params = () => ({ t: T.t, r: T.t === 'repeats' ? T.r : undefined, q: T.t === 'find' && T.q ? A.qArr(T.q) : undefined, from: T.t === 'find' ? T.from || undefined : undefined, a: T.t === 'compare' ? T.a ?? undefined : undefined, b: T.t === 'compare' ? T.b ?? undefined : undefined });
  const upd = (p) => { Object.assign(T, p); A.set(params()); };

  A.act['tr-tab'] = (el) => upd({ t: el.dataset.k });
  A.act['tr-rep'] = (el) => upd({ r: +el.dataset.r });
  A.act['tr-rs'] = (el) => upd({ rs: el.dataset.k });
  let rqT = 0;
  A.inp['tr-rq'] = (el) => { clearTimeout(rqT); rqT = setTimeout(() => { T.rq = el.value; const box = root().querySelector('.trbody'); repeats(box); const i = box.querySelector('input[data-in="tr-rq"]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 120); };
  A.act['tr-refine'] = (el) => upd({ t: 'find', q: A.q(D.trees.rep[+el.dataset.r][3]), from: '' });
  A.act['tr-map-hl'] = (el) => { A.lastHits = A.searchAll(A.q(D.trees.rep[+el.dataset.r][3])).hits; upd({ t: 'map', color: 'find' }); };
  A.act['tr-wrap'] = (el) => upd({ t: 'find', q: { e: +el.dataset.e, deep: false, kids: [T.t === 'find' ? T.q : A.q(D.trees.rep[T.r][3])] } });
  A.act['tr-open'] = (el) => {
    const s = D.screens[+el.dataset.s];
    const list = (A.lastHits || []).map((h) => h.s.i);
    if (list.includes(s.i)) A.openFrom('Search results', list, { id: s.id, k: el.dataset.k });
    else A.go('screen', { id: s.id, k: el.dataset.k });
  };
  A.inp['tr-qe'] = (el) => { at(T.q, el.dataset.path).e = +el.value; A.set(params()); };
  A.act['tr-qdeep'] = (el) => { at(T.q, el.dataset.path).deep = el.dataset.k === '1'; A.set(params()); };
  A.act['tr-qadd'] = (el) => { at(T.q, el.dataset.path).kids.push({ e: A.ANY, kids: [], deep: false }); A.set(params()); };
  A.act['tr-qdel'] = (el) => {
    const parts = el.dataset.path.split('.');
    const i = +parts.pop();
    at(T.q, parts.join('.')).kids.splice(i, 1);
    A.set(params());
  };
  A.act['tr-partial'] = () => { T.partial = !T.partial; paint(); };
  A.act['tr-fv'] = (el) => { T.fv = el.dataset.k; paint(); };
  A.act['tr-fmore'] = () => { T.fn = (T.fn || 60) + 120; paint(); };
  A.act['tr-from'] = () => { const [id, k] = T.from.split(':'); A.go('screen', { id, k }); };
  A.act['tr-cclear'] = (el) => upd(el.dataset.side === 'a' ? { a: null } : { b: null });
  A.act['tr-cpick'] = (el) => upd(el.dataset.side === 'a' ? { a: D.screens[+el.dataset.s].id } : { b: D.screens[+el.dataset.s].id });
  A.inp['tr-cnum'] = (el) => { const s = D.byId.get(+el.value); if (s && el.value.length >= String(s.id).length) el.dataset.ok = s.id; else delete el.dataset.ok; };
  A.act['tr-swap'] = () => upd({ a: T.b, b: T.a });
  A.act['tr-cnext'] = () => {
    const sa = D.byId.get(+T.a);
    const nb = D.trees.nb[sa.i] || [];
    const ids = []; for (let i = 0; i < nb.length; i += 2) ids.push(D.screens[nb[i]].id);
    const at0 = ids.indexOf(+T.b);
    upd({ b: ids[(at0 + 1) % ids.length] });
  };
  A.act['tr-mf'] = (el) => { T.mf = el.dataset.k; paint(); };
  let thrT = 0;
  A.inp['tr-thr'] = (el) => { T.thr = +el.value; clearTimeout(thrT); thrT = setTimeout(paint, 60); };
  A.act['tr-color'] = (el) => { T.color = el.dataset.k; paint(); };
  A.act['tr-mapfit'] = () => { M.scale = 1; M.x = 0; M.y = 0; drawMap(); };
  A.act['compare-with'] = (el) => A.go('trees', { t: 'compare', a: el.dataset.id });

  let built = false;
  function build() {
    const el = root();
    el.innerHTML = `<div class="trees"><nav class="trtabs seg"></nav><div class="trbody"></div></div>`;
    const body = el.querySelector('.trbody');
    // the map: hover shows the screen, wheel zooms, a drag pans
    let drag = null;
    body.addEventListener('pointermove', (e) => {
      if (T.t !== 'map' || !e.target.matches('canvas.map')) return;
      if (drag && e.buttons === 1) { M.x = drag.x + e.clientX - drag.cx; M.y = drag.y + e.clientY - drag.cy; drag.moved = true; drawMap(); return; }
      if (e.buttons === 1) { drag = { x: M.x, y: M.y, cx: e.clientX, cy: e.clientY }; return; }
      drag = null;
      const { best, mx, my } = nearest(e);
      const tip = el.querySelector('.mtip');
      if (best !== M.hot) { M.hot = best; drawMap(); }
      if (best < 0) { tip.hidden = true; return; }
      const s = D.screens[best];
      tip.hidden = false;
      tip.style.left = `${Math.min(mx + 16, e.target.clientWidth - 260)}px`;
      tip.style.top = `${Math.max(8, my - 90)}px`;
      if (tip.dataset.s !== String(best)) {
        tip.dataset.s = best;
        tip.innerHTML = `<img alt=""><b>${esc(A.screenName(s))}</b><span class="faint small">${esc(s.repo)} · ${A.plural(s.nl, 'region')}</span>`;
        A.setImg(tip.querySelector('img'), s, 'm', 5);
      }
    });
    body.addEventListener('pointerleave', () => { if (M.hot >= 0) { M.hot = -1; drawMap(); } const t = el.querySelector('.mtip'); if (t) t.hidden = true; });
    body.addEventListener('wheel', (e) => {
      if (T.t !== 'map' || !e.target.matches('canvas.map')) return;
      e.preventDefault();
      const f = Math.exp(-e.deltaY * 0.0015);
      const ns = Math.max(0.6, Math.min(12, M.scale * f));
      const b = e.target.getBoundingClientRect();
      const cx = e.clientX - b.left - b.width / 2, cy = e.clientY - b.top - b.height / 2;
      M.x = cx - (cx - M.x) * (ns / M.scale); M.y = cy - (cy - M.y) * (ns / M.scale);
      M.scale = ns;
      drawMap();
    }, { passive: false });
    body.addEventListener('mouseup', (e) => {
      if (T.t !== 'map' || !e.target.matches('canvas.map')) return;
      if (drag?.moved) { drag = null; return; }
      drag = null;
      if (M.hot >= 0) A.go('screen', { id: D.screens[M.hot].id });
    });
    new ResizeObserver(() => { if (T.t === 'map') drawMap(); }).observe(body);
    // compare: a row in the mapping list lights both regions
    body.addEventListener('mouseover', (e) => {
      const c = e.target.closest('tr[data-kind]');
      for (const n of body.querySelectorAll('[data-hot]')) n.removeAttribute('data-hot');
      if (!c) return;
      for (const m of c.querySelectorAll('.mapc')) for (const n of body.querySelectorAll(`.cside[data-side="${m.dataset.side}"] [data-k="${m.dataset.k}"]`)) n.setAttribute('data-hot', '');
    });
    // a screen number typed in the compare picker opens with Enter
    body.addEventListener('keyup', (e) => {
      const i = e.target.closest('input[data-in="tr-cnum"]');
      if (i && e.key === 'Enter' && i.dataset.ok) upd(i.dataset.side === 'a' ? { a: +i.dataset.ok } : { b: +i.dataset.ok });
    });
  }
  A.views.trees = {
    remember: () => params(),
    show(st) {
      if (!built) { built = true; build(); }
      T.t = st.t || T.t || 'repeats';
      if (st.r != null) T.r = +st.r;
      if (st.q) T.q = Array.isArray(st.q) ? A.q(st.q) : st.q;
      T.from = st.from || (st.q ? '' : T.from);
      if ('a' in st || T.t === 'compare') { T.a = st.a ?? null; T.b = st.b ?? null; }
      paint();
      if (!D.trees || !D.labels) A.ready.shapes.then(() => { if (A.state.v === 'trees') paint(); }, () => {});
    },
  };
})();
