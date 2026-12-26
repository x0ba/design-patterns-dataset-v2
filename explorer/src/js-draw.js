/* Drawing and matching, shared by every view. No listeners here: the views
   ask for markup, and js-input routes what a person does.

   Regions are drawn in the screenshot's own coordinates (1280 × 800), in an
   SVG laid exactly over the picture, so a region lines up at any size.

   A screen's tree comes from the inferred composition graph: each region
   hangs under the smallest region that contains it, and a region with the
   same bounds as a broader one (a pattern filling its archetype) hangs under
   that one. The matcher finds a query subtree in those trees; the aligner
   pairs two trees for side-by-side comparison. Both run in the page, so a
   query is answered across every screen in a few milliseconds. */
(() => {
  const A = (window.DPD = window.DPD || {});
  const esc = (s) => A.esc(s);
  const W = 1280, H = 800;

  // ---- overlays
  // opts: { only: Set of region k to draw, hot: k, sel: k, dim: bool,
  //         levels: Set of levels shown, labels: bool, cls: extra class }
  A.overlay = (regions, opts = {}) => {
    const show = opts.levels;
    const parts = [];
    for (const r of regions) {
      if (opts.only && !opts.only.has(r.k)) continue;
      if (show && !show.has(r.level)) continue;
      const at = `data-k="${r.k}" data-l="${r.level}"${opts.act ? ` data-act="${opts.act}"` : ''}${opts.sel === r.k ? ' data-sel=""' : ''}${opts.mark?.has(r.k) ? ' data-mark=""' : ''}`;
      const shape = r.poly
        ? `<polygon points="${r.poly.join(' ')}" ${at}/>`
        : `<rect x="${r.x}" y="${r.y}" width="${Math.max(1, r.w)}" height="${Math.max(1, r.h)}" ${at}/>`;
      parts.push(shape);
    }
    let labels = '';
    if (opts.labels) {
      for (const r of regions) {
        if (opts.only && !opts.only.has(r.k)) continue;
        if (show && !show.has(r.level)) continue;
        if (r.w < 40 || r.h < 14) continue;
        labels += `<text x="${r.x + 4}" y="${r.y + 14}" data-l="${r.level}">${esc(r.name)}</text>`;
      }
    }
    // a spotlight for matches: everything outside them is dimmed, so a
    // small tile still says where the thing is
    let spot = '';
    if (opts.cls === 'hl' && parts.length) {
      const id = 'sp' + (++spotN);
      const holes = regions.filter((r) => !opts.only || opts.only.has(r.k)).map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="#000"/>`).join('');
      spot = `<mask id="${id}"><rect width="${W}" height="${H}" fill="#fff"/>${holes}</mask><rect class="dim" width="${W}" height="${H}" mask="url(#${id})"/>`;
    }
    return `<svg class="ov ${opts.cls || ''}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${spot}${parts.join('')}${labels}</svg>`;
  };
  let spotN = 0;
  // boxes from raters or browser elements: [[e, x, y, w, h], …]
  A.boxes = (list, cls, level = (b) => A.entryLevel(b[0])) =>
    `<svg class="ov ${cls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${list
      .map((b, i) => `<rect x="${b[1]}" y="${b[2]}" width="${Math.max(1, b[3])}" height="${Math.max(1, b[4])}" data-l="${level(b)}" data-i="${i}"/>`)
      .join('')}</svg>`;

  // ---- a screen tile: picture, its regions on demand, and two lines
  A.tile = (s, opts = {}) => {
    const meta = [];
    if (s.nl) meta.push(A.plural(s.nl, 'region'));
    else if (!s.exported) meta.push(['', 'Passed check', 'Quality hold', 'Pending check'][s.quality] || 'Not exported');
    else meta.push('No regions');
    if (s.alpha != null) meta.push('α ' + A.a2(s.alpha));
    const marked = A.isMarked?.('screen', String(s.id));
    return `<button class="tile" data-act="${opts.act || 'open-screen'}" data-s="${s.i}"${opts.extra || ''} style="--c:#${s.color || 'ddd'}">
      <span class="shot"><img alt="" decoding="async">${opts.overlay || ''}${marked ? `<span class="tmark">${A.icon('star')}</span>` : ''}</span>
      <span class="cap"><span class="t">${esc(A.screenName(s))}</span><span class="m">${esc(opts.meta ?? (s.source ? s.source[1] + ' · ' + s.source[2] : s.repo))}</span><span class="m2">${esc(opts.meta2 ?? meta.join(' · '))}</span></span>
    </button>`;
  };

  // ---- a crop of one region with some of its surroundings
  // box [x, y, w, h]; fits into tw × th; returns markup, and A.fillCrops
  // later points the <img> at the right size of screenshot
  A.crop = (s, box, tw, th, opts = {}) => {
    const [x, y, w, h] = box;
    const pad = Math.max(14, Math.round(Math.max(w, h) * (opts.pad ?? 0.12)));
    let cx = Math.max(0, x - pad), cy = Math.max(0, y - pad);
    let cw = Math.min(W - cx, w + pad * 2), ch = Math.min(H - cy, h + pad * 2);
    const sc = Math.min(tw / cw, th / ch);
    const iw = Math.round(cw * sc), ih = Math.round(ch * sc);
    const size = W * sc * (window.devicePixelRatio || 1) > 620 ? 'l' : 'm';
    const inner = (opts.marks || [box]).map((b, i) =>
      `<i class="cb" data-l="${b[4] ?? opts.level ?? 3}"${i === 0 && opts.marks ? ' data-root=""' : ''} style="left:${((b[0] - cx) * sc).toFixed(1)}px;top:${((b[1] - cy) * sc).toFixed(1)}px;width:${(b[2] * sc).toFixed(1)}px;height:${(b[3] * sc).toFixed(1)}px"></i>`).join('');
    return `<span class="crop" style="width:${iw}px;height:${ih}px;--c:#${s.color || 'ddd'}"><img alt="" data-crop="${s.i}" data-size="${size}" style="width:${(W * sc).toFixed(1)}px;left:${(-cx * sc).toFixed(1)}px;top:${(-cy * sc).toFixed(1)}px">${inner}</span>`;
  };
  // start loading every crop picture inside el; medium first, full after
  A.fillCrops = (el, prio = 1) => {
    for (const img of el.querySelectorAll('img[data-crop]:not([data-filled])')) {
      img.dataset.filled = '';
      const s = A.D.screens[+img.dataset.crop];
      const sizes = img.dataset.size === 'l' ? ['m', 'l'] : ['m'];
      for (const size of sizes) {
        if (size === 'm' && img.src) continue;
        A.img(s, size, size === 'm' ? prio : prio - 1).then((u) => {
          if (img.isConnected && (size === 'l' || !img.src)) img.src = u;
        }, () => {
          // Let the next A.watch (Show more) retry the requested size near
          // the viewport. Keep any preview and never loop on a broken URL.
          if (size !== img.dataset.size) return;
          delete img.dataset.filled;
          delete el.dataset.w;
        });
      }
    }
  };
  // tiles: only the ones near the viewport ask for pictures
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      const t = e.target;
      if (t.matches('.tile')) A.setImg(t.querySelector('img'), A.D.screens[+t.dataset.s], 'm', 2);
      else A.fillCrops(t, 2);
    }
  }, { rootMargin: '300px 0px' });
  A.watch = (root) => {
    for (const t of root.querySelectorAll('.tile:not([data-w]), .crops > *:not([data-w])')) { t.dataset.w = ''; seen.observe(t); }
  };

  // ---- the tree of one screen, as an outline
  A.roots = (regions) => regions.filter((r) => r.parent < 0 || !regions[r.parent]);
  A.depthOrder = (regions) => {
    const out = [];
    const walk = (r, d) => {
      out.push([r, d]);
      const kids = r.kids.map((k) => regions[k]).sort((a, b) => a.level - b.level || a.y - b.y || a.x - b.x);
      for (const c of kids) walk(c, d + 1);
    };
    for (const r of A.roots(regions).sort((a, b) => a.level - b.level || a.y - b.y || a.x - b.x)) walk(r, 0);
    return out;
  };
  A.outline = (regions, opts = {}) => {
    const rows = A.depthOrder(regions).map(([r, d]) => {
      const attrs = A.attrText(r).map(([, v]) => v.join(', ')).slice(0, 2).join(' · ');
      return `<li class="node" data-k="${r.k}" style="--d:${d}"${opts.sel === r.k ? ' data-sel=""' : ''}${opts.mark?.has(r.k) ? ' data-mark=""' : ''}>
        <button data-act="${opts.act || 'pick-region'}" data-k="${r.k}"><span class="lv" data-l="${r.level}"></span><span class="nm">${esc(r.name)}${r.same ? '<span class="same" title="Same bounds as the region above it">=</span>' : ''}</span>${attrs ? `<span class="at">${esc(attrs)}</span>` : ''}${r.kids.length ? `<span class="kc">${r.kids.length}</span>` : ''}</button></li>`;
    });
    return `<ol class="outline">${rows.join('')}</ol>`;
  };

  // ---- queries: { e, kids: [ … ], deep } ; e = -9 means any entry
  A.ANY = -9;
  A.q = (arr) => ({ e: arr[0], kids: (arr[1] || []).map(A.q), deep: !!arr[2] });
  A.qArr = (q) => [q.e, q.kids.map(A.qArr)].concat(q.deep ? [1] : []);
  A.qSize = (q) => 1 + q.kids.reduce((n, k) => n + A.qSize(k), 0);
  A.qName = (q) => {
    const nm = (e) => (e === A.ANY ? 'Any region' : A.entryName(e, -1));
    const kids = q.kids.map((k) => (k.kids.length ? `${nm(k.e)} (${k.kids.map((x) => nm(x.e)).join(', ')})` : nm(k.e)));
    return kids.length ? `${nm(q.e)} → ${kids.join(', ')}` : nm(q.e);
  };
  const descendants = (regions, r) => {
    const out = [];
    const stack = [...r.kids];
    while (stack.length) { const k = stack.pop(); out.push(k); stack.push(...regions[k].kids); }
    return out;
  };
  // Can the remaining siblings take distinct roots? Allow earlier siblings
  // to move to another candidate. This is only a rejection test: deep
  // subtrees can overlap, and fit must still pick the first mapping in order.
  function canAssign(regions, kids, r, used) {
    let all;
    const choices = [];
    for (const q of kids) {
      const pool = q.deep ? (all ??= descendants(regions, r)) : r.kids;
      const candidates = pool.filter((c) => !used.has(c) &&
        (q.e === A.ANY || regions[c].e === q.e) &&
        (!q.kids.length || canAssign(regions, q.kids, regions[c], used)));
      if (!candidates.length) return false;
      choices.push(candidates);
    }
    const owner = new Map();
    const place = (i, seen) => {
      for (const c of choices[i]) {
        if (!owner.has(c)) {
          owner.set(c, i);
          return true;
        }
      }
      for (const c of choices[i]) {
        if (seen.has(c)) continue;
        seen.add(c);
        if (place(owner.get(c), seen)) {
          owner.set(c, i);
          return true;
        }
      }
      return false;
    };
    return choices.every((_, i) => place(i, new Set()));
  }
  // the first full mapping of q rooted at region r, or null
  function fit(regions, q, r, used) {
    if (q.e !== A.ANY && r.e !== q.e) return null;
    if (q.kids.length > r.kids.length && (!r.kids.length || !q.kids.some((k) => k.deep))) return null;
    const got = [r.k];
    used.add(r.k);
    let all, retry = false;
    const assign = (i, tried) => {
      if (i === q.kids.length) return true;
      // On the second pass, skip impossible suffixes. For overlapping deep
      // matches, different permutations can leave the same regions available.
      if (tried) {
        const key = i + ':' + got.slice().sort().join(',');
        if (tried.has(key)) return false;
        tried.add(key);
        if (!canAssign(regions, q.kids.slice(i), r, used)) return false;
      }
      const kq = q.kids[i];
      const pool = kq.deep ? (all ??= descendants(regions, r)) : r.kids;
      for (const c of pool) {
        if (used.has(c)) continue;
        const m = fit(regions, kq, regions[c], used);
        if (m) {
          got.push(...m);
          if (assign(i + 1, tried)) return true;
          for (const x of m) used.delete(x);
          got.length -= m.length;
          if (!tried) { retry = true; return false; }
        }
      }
      return false;
    };
    // Try the first fit for each child before paying for backtracking.
    if (assign(0) || (retry && assign(0, new Set()))) return got;
    used.delete(r.k);
    return null;
  }
  // every occurrence of q on one screen: [[root k, …matched k], …]
  A.matchScreen = (regions, q) => {
    const out = [];
    for (const r of regions) {
      if (q.e !== A.ANY && r.e !== q.e) continue;
      const m = fit(regions, q, r, new Set());
      if (m) out.push(m);
    }
    return out;
  };
  // how much of q is there at best, for near misses: matched node count
  function partial(regions, q, r) {
    if (q.e !== A.ANY && r.e !== q.e) return { n: 0, got: [] };
    let n = 1;
    const got = [r.k];
    const used = new Set([r.k]);
    for (const kq of q.kids) {
      const pool = kq.deep ? descendants(regions, r) : r.kids;
      let best = { n: 0, got: [] };
      for (const c of pool) {
        if (used.has(c)) continue;
        const p = partial(regions, kq, regions[c]);
        if (p.n > best.n) best = p;
      }
      n += best.n;
      for (const k of best.got) { got.push(k); used.add(k); }
    }
    return { n, got };
  }
  A.searchAll = (q, opts = {}) => {
    const size = A.qSize(q);
    const hits = [];
    let occurrences = 0;
    for (const s of A.D.screens) {
      if (!A.D.labels[s.i]) continue;
      const regions = A.regions(s.i);
      const occ = A.matchScreen(regions, q);
      if (occ.length) { hits.push({ s, occ, n: size, full: true }); occurrences += occ.length; continue; }
      if (opts.partial && size > 1) {
        let best = { n: 0, got: [] };
        for (const r of regions) {
          if (q.e !== A.ANY && r.e !== q.e) continue;
          const p = partial(regions, q, r);
          if (p.n > best.n) best = p;
        }
        if (best.n > 1) hits.push({ s, occ: [best.got], n: best.n, full: false });
      }
    }
    hits.sort((a, b) => b.full - a.full || b.n - a.n || b.occ.length - a.occ.length || a.s.id - b.s.id);
    return { hits, occurrences, screens: hits.filter((h) => h.full).length, size };
  };
  // a region and everything under it, as a query
  A.subtreeQuery = (regions, k, depth = 2) => {
    const build = (r, d) => ({ e: r.e, deep: false, kids: d >= depth ? [] : r.kids.map((c) => build(regions[c], d + 1)) });
    return build(regions[k], 0);
  };

  // ---- aligning two trees: same entries in the same places pair up
  A.align = (ra, rb) => {
    const memo = new Map();
    const sim = (a, b) => {
      const key = a.k * 4096 + b.k;
      if (memo.has(key)) return memo.get(key).v;
      const same = a.e === b.e ? 1 : 0;
      const kids = pairKids(a.kids.map((k) => ra[k]), b.kids.map((k) => rb[k]));
      const v = same + kids.v;
      memo.set(key, { v, kids: kids.pairs, same });
      return v;
    };
    const pairKids = (as, bs) => {
      const cand = [];
      for (const a of as) for (const b of bs) { const v = sim(a, b); if (v > 0) cand.push([v, a, b]); }
      cand.sort((x, y) => y[0] - x[0]);
      const ua = new Set(), ub = new Set(), pairs = [];
      let v = 0;
      for (const [w, a, b] of cand) {
        if (ua.has(a.k) || ub.has(b.k)) continue;
        ua.add(a.k); ub.add(b.k); pairs.push([a, b]); v += w;
      }
      return { v, pairs };
    };
    const top = pairKids(A.roots(ra), A.roots(rb));
    const pairs = [];
    const take = (list) => {
      for (const [a, b] of list) {
        const m = memo.get(a.k * 4096 + b.k);
        pairs.push([a.k, b.k, a.e === b.e]);
        if (m) take(m.kids);
      }
    };
    take(top.pairs);
    const sameN = pairs.filter((p) => p[2]).length;
    return { pairs, score: (2 * sameN) / Math.max(1, ra.length + rb.length) };
  };

  // ---- small charts, drawn in markup
  // horizontal bars: rows [{label, n, act, data, l}] ; max optional
  A.bars = (rows, opts = {}) => {
    const max = opts.max || Math.max(1, ...rows.map((r) => r.n));
    return `<ul class="bars${opts.cls ? ' ' + opts.cls : ''}">${rows.map((r) => `<li${r.dim ? ' data-dim=""' : ''}>
      <${r.act ? `button data-act="${r.act}" ${r.data || ''}` : 'span'} class="br">
        <span class="bl">${r.l != null ? `<span class="lv" data-l="${r.l}"></span>` : ''}<span class="bt">${esc(r.label)}</span></span>
        <span class="bb"><i style="width:${((r.n / max) * 100).toFixed(1)}%"${r.l != null ? ` data-l="${r.l}"` : ''}></i>${r.base != null ? `<b style="left:${((r.base / max) * 100).toFixed(1)}%"></b>` : ''}</span>
        <span class="bn">${r.text ?? A.n(r.n)}</span>
      </${r.act ? 'button' : 'span'}></li>`).join('')}</ul>`;
  };

  // after any change to the page: stars say whether the thing is in the list
  A.paintMarks = () => {
    for (const b of document.querySelectorAll('button.star[data-kind]')) {
      const on = A.isMarked(b.dataset.kind, b.dataset.ref);
      if (b.getAttribute('aria-pressed') === String(on)) continue;
      b.setAttribute('aria-pressed', String(on));
      const w = b.querySelector('.w');
      if (w) w.textContent = on ? 'Starred' : 'Star';
    }
    if (A.view() === 'marks') A.views.marks?.decorate?.();
  };
})();
