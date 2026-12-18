/* One screen: the picture with its regions, and beside it the tree those
   regions make, the raters' votes, where the capture came from, and the
   proposals made on it.

   The overlay and the outline are one selection: pointing at a region on
   the picture lights its row, and the reverse. Above the picture, a switch
   draws the agreed labels, or any one rater's own regions as dashed
   outlines (a second reader's marks over the first, as in double-reading
   tools), or the browser elements the raters were shown. */
(() => {
  const A = (window.DPD = window.DPD || {});
  const esc = (s) => A.esc(s);
  const D = A.D;
  const root = () => document.querySelector('.view[data-v="screen"] .vbody');

  let S = null;        // the screen
  let R = [];          // its regions
  let X = null;        // its detail file
  let V = { tab: 'tree', layer: 'labels', levels: new Set([0, 1, 2, 3]), names: false, zoom: 'fit', sel: null, unit: null };
  A.cameFrom = null;

  const peerWords = (t) => ['next to', 'aligned with', 'before', 'repeats with', 'overlaps', 'same bounds as'][t];

  function frame() {
    const el = root();
    const list = A.openList?.items?.length ? A.openList : { name: 'Screens', items: (A.screenList?.() || []).map((s) => s.i) };
    const pos = list.items.indexOf(S.i);
    const back = A.cameFrom?.v && A.cameFrom.v !== 'screen' ? A.cameFrom.v : 'screens';
    const backName = { overview: 'Overview', screens: 'Screens', codebook: 'Codebook', trees: 'Trees', agreement: 'Agreement', proposals: 'Proposals', marks: 'Marks' }[back] || 'Screens';
    const src = S.source ? `${S.source[1]} · ${S.source[2]}` : S.repo;
    el.innerHTML = `<div class="split one">
      <section class="viewer">
        <header class="shead">
          <button class="btn quiet" data-act="sv-back">${A.icon('back')}${esc(backName)}</button>
          <div class="stitle"><b>${esc(A.screenName(S))}</b><span class="faint">${esc(src)}${S.route && S.route !== '/' ? ' · ' + esc(S.route) : ''} · #${S.id}</span></div>
          <div class="snav">${pos >= 0 ? `<span class="faint">${A.n(pos + 1)} of ${A.n(list.items.length)}</span>` : ''}
            <button class="btn-icon" data-act="sv-step" data-d="-1" ${pos > 0 ? '' : 'disabled'} title="Previous screen (←)">${A.icon('back')}</button>
            <button class="btn-icon" data-act="sv-step" data-d="1" ${pos >= 0 && pos < list.items.length - 1 ? '' : 'disabled'} title="Next screen (→)">${A.icon('next')}</button>
            <button class="btn quiet" data-act="compare-with" data-id="${S.id}" title="Compare this screen's tree with another">${A.icon('compare')}<span class="w">Compare trees</span></button>
            ${A.starBtn('screen', String(S.id), A.screenName(S), false)}
          </div>
        </header>
        <div class="vtools"></div>
        <div class="stage" data-zoom="${V.zoom}"><div class="pic"><img class="full" alt="${esc(A.screenName(S))}"><div class="ovs"></div></div></div>
      </section>
      <aside class="panel">
        <nav class="ptabs seg"></nav>
        <div class="selcard"></div>
        <div class="pbody pane"></div>
      </aside>
    </div>`;
    const img = el.querySelector('img.full');
    A.setImg(img, S, 'm', 5);
    A.img(S, 'l', 6).then((u) => { if (img.isConnected && img.dataset.want?.startsWith(S.img)) img.src = u; }, () => {});
    // prefetch the neighbours' pictures
    for (const d of [1, -1]) { const n = list.items[pos + d]; if (n != null) A.img(D.screens[n], 'l', 0); }
  }

  function tools() {
    const box = root().querySelector('.vtools');
    if (!box) return;
    const count = [0, 0, 0, 0];
    for (const r of R) count[r.level]++;
    const raters = X?.raters || [];
    const layers = [['labels', 'Agreed labels'], ...raters.map((_, i) => [`r${i}`, `Rater ${i + 1}`]), ...(X?.nodes?.length ? [['dom', 'Browser elements']] : [])];
    box.innerHTML = `
      <div class="seg" role="group" aria-label="What to draw">${layers.map(([k, l]) => `<button data-act="sv-layer" data-k="${k}" aria-pressed="${V.layer === k}">${l}</button>`).join('')}</div>
      <div class="lvchips">${[0, 1, 2, 3].map((l) => `<button class="chip" data-act="sv-level" data-l="${l}" aria-pressed="${V.levels.has(l)}" ${V.layer === 'dom' ? 'disabled' : ''}><span class="lv" data-l="${l}"></span>${A.LEVELS_PL[l]}<span class="cn">${count[l]}</span></button>`).join('')}</div>
      <span class="vt-r">
        <button class="chip" data-act="sv-names" aria-pressed="${V.names}">Names</button>
        <button class="btn-icon" data-act="sv-zoom" title="${V.zoom === 'fit' ? 'Actual size' : 'Fit to the window'}">${A.icon('fit')}</button>
      </span>`;
  }

  function overlays() {
    const box = root().querySelector('.ovs');
    if (!box) return;
    let html = '';
    if (V.layer === 'labels') {
      const order = R.slice().sort((a, b) => b.w * b.h - a.w * a.h);
      html = A.overlay(order, { levels: V.levels, sel: V.sel, labels: V.names, cls: 'main' + (V.sel != null ? ' has-sel' : ''), act: 'pick-region' });
    } else if (V.layer === 'dom') {
      html = A.boxes((X.nodes || []).map((n) => [3, n[2], n[3], n[4] - n[2], n[5] - n[3]]), 'dom', () => 3);
    } else {
      const r = +V.layer.slice(1);
      const list = (X?.raters?.[r] || []).filter((b) => V.levels.has(A.entryLevel(b[0])));
      html = A.overlay(R, { levels: V.levels, cls: 'ghost' }) + A.boxes(list, 'rater');
      if (V.names) html += `<svg class="ov names" viewBox="0 0 1280 800" preserveAspectRatio="none">${list.filter((b) => b[3] > 40 && b[4] > 14).map((b) => `<text x="${b[1] + 4}" y="${b[2] + 14}" data-l="${A.entryLevel(b[0])}">${esc(A.entryName(b[0], -1))}</text>`).join('')}</svg>`;
    }
    if (V.unit != null && X?.units?.[V.unit]) {
      const u = X.units[V.unit];
      const bx = [0, 1, 2].map((r) => { const ix = u[3 + r]; const b = X.raters?.[r]?.[ix]; return ix >= 0 && b ? [b[0], b[1], b[2], b[3], b[4], r] : null; }).filter(Boolean);
      html += `<svg class="ov unit" viewBox="0 0 1280 800" preserveAspectRatio="none">${bx.map((b) => `<rect x="${b[1]}" y="${b[2]}" width="${b[3]}" height="${b[4]}" data-r="${b[5]}"/>`).join('')}</svg>`;
    }
    box.innerHTML = html;
  }

  const TABS = [['tree', 'Tree'], ['votes', 'Votes'], ['source', 'Source'], ['props', 'Proposals']];
  function tabs() {
    const nav = root().querySelector('.ptabs');
    const np = X?.proposals?.length || 0;
    nav.innerHTML = TABS.map(([k, l]) => `<button data-act="sv-tab" data-k="${k}" aria-pressed="${V.tab === k}">${l}${k === 'props' && np ? ` <span class="cn">${np}</span>` : ''}</button>`).join('');
  }

  function selcard() {
    const box = root().querySelector('.selcard');
    if (!box) return;
    const r = V.sel != null ? R[V.sel] : null;
    if (!r) { box.innerHTML = ''; return; }
    const b = r.e >= 0 ? D.book[r.e] : null;
    const attrs = A.attrText(r);
    const parent = r.parent >= 0 ? R[r.parent] : null;
    const pe = D.trees?.peers?.[S.i] || [];
    const peers = new Map();
    for (let i = 0; i < pe.length; i += 3) {
      const [t, a, c] = [pe[i], pe[i + 1], pe[i + 2]];
      if (t === 5) continue;
      if (a === r.k || c === r.k) {
        const o = a === r.k ? c : a;
        const w = t === 2 && c === r.k ? 'after' : peerWords(t);
        if (!peers.has(w)) peers.set(w, []);
        if (R[o] && peers.get(w).length < 4) peers.get(w).push(R[o]);
      }
    }
    const link = (x) => `<a href="#" data-act="pick-region" data-k="${x.k}"><span class="lv" data-l="${x.level}"></span>${esc(x.name)}</a>`;
    box.innerHTML = `<div class="card sel">
      <header><span class="lv" data-l="${r.level}"></span><b>${esc(r.name)}</b><span class="lvt">${A.LEVELS[r.level]}${r.e === -1 ? ', named by a rater' : ''}</span>
        <button class="btn-icon close" data-act="pick-region" data-k="" title="Clear the selection">${A.icon('x')}</button></header>
      ${b?.def ? `<p class="def">${esc(b.def)}</p>` : ''}
      ${attrs.length ? `<dl class="attrs">${attrs.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v.map(esc).join(', ')}</dd>`).join('')}</dl>` : r.e >= 0 ? '<p class="faint small">No attributes agreed.</p>' : ''}
      <p class="ctx small">${parent ? `Inside ${link(parent)}` : 'At the top of the tree'}${r.kids.length ? ` · holds ${A.plural(r.kids.length, 'region')}` : ''}</p>
      ${peers.size ? `<p class="ctx small">${[...peers].map(([w, xs]) => `${w[0].toUpperCase() + w.slice(1)} ${xs.map(link).join(', ')}`).join(' · ')}</p>` : ''}
      <div class="acts">
        ${b ? `<button class="btn" data-act="open-entry" data-e="${esc(b.id)}">Open entry</button>` : ''}
        <button class="btn" data-act="sv-find" data-k="${r.k}">${A.icon('tree')}Find this subtree</button>
        ${A.starBtn('region', `${S.id}:${r.k}`, `${r.name} on ${A.screenName(S)}`)}
      </div></div>`;
  }

  function body() {
    const box = root().querySelector('.pbody');
    if (!box) return;
    if (V.tab === 'tree') {
      if (!R.length) { box.innerHTML = `<p class="empty pad">${S.exported ? (S.rated ? 'The raters agreed on no regions here.' : 'This screen has not been rated.') : 'This screen is not in the export, so it has no current labels.'}</p>`; return; }
      box.innerHTML = `<div class="pad"><p class="small faint">${A.plural(R.length, 'region')}, nested by containment. Same-bounds regions hang under the broader one.</p>${A.outline(R, { sel: V.sel })}</div>`;
      A.reveal(box, box.querySelector('[data-sel]'));
      return;
    }
    if (!X) { box.innerHTML = `<div class="pad">${S.detail ? '<p class="skel-line"></p><p class="skel-line" style="width:70%"></p><p class="skel-line" style="width:80%"></p>' : '<p class="empty">No detail was copied for this screen.</p>'}</div>`; return; }
    if (V.tab === 'votes') box.innerHTML = votes();
    else if (V.tab === 'source') box.innerHTML = source();
    else box.innerHTML = props();
  }

  function votes() {
    const U = X.units || [];
    if (!U.length) return `<p class="empty pad">No completed three-rater report.</p>`;
    const name = (e) => (e === -2 ? '∅' : A.entryName(e, -1));
    const rows = U.map((u, i) => {
      const v = u.slice(0, 3);
      const c = {};
      for (const x of v) if (x !== -2) c[x] = (c[x] || 0) + 1;
      const top = Math.max(0, ...Object.values(c));
      return { i, v, kind: top === 3 ? 0 : top === 2 ? 1 : 2 };
    });
    const split = rows.filter((r) => r.kind > 0).sort((a, b) => b.kind - a.kind);
    const agreed = rows.filter((r) => r.kind === 0);
    const row = (r) => `<li data-u="${r.i}"${V.unit === r.i ? ' data-sel=""' : ''}><button data-act="sv-unit" data-u="${r.i}">
      ${r.v.map((e, j) => `<span class="vote" data-l="${e === -2 ? 'none' : A.entryLevel(e)}" title="Rater ${j + 1}">${e === -2 ? '' : `<span class="lv" data-l="${A.entryLevel(e)}"></span>`}<span class="vt">${esc(name(e))}</span></span>`).join('')}
      <span class="vk">${['All three', 'Two of three', 'No majority'][r.kind]}</span></button></li>`;
    const dims = Object.entries(X.dims || {}).filter(([, d]) => d[1] != null && d[1] < 1).sort((a, b) => a[1][1] - b[1][1]);
    return `<div class="pad">
      <div class="kv3"><div><b>${A.a2(X.alpha)}</b><span>α on this screen</span></div><div><b>${A.pct(X.observed)}</b><span>observed agreement</span></div><div><b>${A.n(U.length)}</b><span>region groups</span></div></div>
      <h3 class="mtop">Where they differ <span class="faint">${split.length}</span></h3>
      ${split.length ? `<ol class="votes">${split.map(row).join('')}</ol>` : '<p class="faint small">All three raters agreed on every group.</p>'}
      ${agreed.length ? `<details class="fold"><summary>All three agreed <span class="faint">${agreed.length}</span></summary><ol class="votes">${agreed.map(row).join('')}</ol></details>` : ''}
      ${dims.length ? `<h3 class="mtop">Attributes they differ on <span class="faint">${dims.length}</span></h3><ul class="dimdis">${dims.slice(0, 30).map(([k, d]) => {
        const [ent, key] = k.split('/');
        const b = D.byEntry.get(ent);
        const dn = b?.dims.find((x) => x.key === key)?.name || key;
        const ex = (d[3] || []).find((row) => new Set(row.map((x) => JSON.stringify(x))).size > 1);
        return `<li><b>${esc(b?.name || ent)}</b> · ${esc(dn)} <span class="faint">${A.pct(d[1])} agree</span>${ex ? `<div class="dr">${ex.map((x, j) => `<span title="Rater ${j + 1}">${x && x.length ? esc(x.join(', ')) : '<i class="faint">unset</i>'}</span>`).join('')}</div>` : ''}</li>`;
      }).join('')}</ul>` : ''}
      <p class="small faint mtop">Hover or press a group to draw each rater’s box for it. ∅ means that rater drew nothing there.</p>
    </div>`;
  }

  function source() {
    const rows = [];
    const add = (k, v) => { if (v != null && v !== '') rows.push(`<dt>${k}</dt><dd>${v}</dd>`); };
    add('Origin', esc(A.originName(S.origin)));
    add('Batch', `${A.batchDate(S.batch)} · ${esc(D.batches[S.batch].kind)}`);
    if (S.source) add('Product', `${esc(S.source[1])} · ${esc(S.source[2])}${S.source[3] ? ` · <a href="${esc(S.source[3])}" target="_blank" rel="noopener">${esc(S.source[3].replace(/^https?:\/\//, ''))}</a>` : ''}`);
    else if (S.origin === 0) add('Site', `${esc(S.repo)} <span class="faint">generated for version 1</span>`);
    else add('Repository', `<a href="https://github.com/${esc(S.repo)}${X?.sha ? '/tree/' + esc(X.sha) : ''}" target="_blank" rel="noopener">${esc(S.repo)}</a>`);
    add('Route', `<code>${esc(S.route)}</code>${S.pos ? ` <span class="faint">image ${S.pos[0]} of ${S.pos[1]} from one long page</span>` : ''}`);
    add('Topic', esc(S.topic));
    if (X?.sha) add('Commit', `<code>${esc(X.sha.slice(0, 12))}</code>`);
    add('Licence', esc(X?.license || ''));
    if (X?.capture) add('Capture', esc(typeof X.capture === 'string' ? X.capture : [X.capture.focus, X.capture.interaction?.kind || X.capture.interaction].filter(Boolean).join(' · ')));
    const q = X?.quality;
    if (q?.state) {
      const d = q.details || {};
      add('Quality check', `${esc(q.state)}${q.score != null ? `, ${q.score} of 6` : ''}${d.polish != null ? ` <span class="faint">(polish ${d.polish}, completeness ${d.completeness}, content ${d.content})</span>` : ''}${d.reason ? `<p class="small muted">${esc(d.reason)}</p>` : ''}`);
    }
    const st = X?.setup;
    if (st) {
      add('Setup', `${st.command ? `<code>${esc([].concat(st.command).join(' '))}</code>` : 'static capture'}${st.port ? ` on port ${st.port}` : ''}${st.install ? ', installed dependencies' : ''}${st.patches ? `, ${st.patches} patches` : ''}`);
      if (S.mocked || st.mocked) add('Simulated content', `Yes${st.mocks ? `: ${esc([].concat(st.mocks).slice(0, 4).join(', '))}` : ''}`);
      if (st.reason) add('Setup note', `<span class="small muted">${esc(st.reason)}</span>`);
    }
    if (X?.models?.length) add('Raters', esc(X.models.map((m) => `${m.model}${m.effort ? ' (' + m.effort + ')' : ''}`).join(', ')));
    add('Labels from', esc({ consensus: 'the raters’ consensus', assisted: 'a model-assisted review', human: 'a human review', none: 'no report' }[X?.source] || X?.source || ''));
    if (X?.changes || X?.assisted || X?.history?.length) add('Revisions', `${X.history?.length || 0} reviews, ${X.assisted} assisted, ${X.changes} changes`);
    add('Codebook version', X?.version ? `<code>${esc(X.version)}</code>` : '');
    return `<div class="pad"><dl class="kv">${rows.join('')}</dl></div>`;
  }

  function props() {
    const P = X.proposals || [];
    if (!P.length) return `<p class="empty pad">No rater proposed a new entry on this screen.</p>`;
    return `<div class="pad"><p class="small faint">Raters suggest an entry when the codebook has nothing that fits. Hover to see where.</p><ul class="plist">${P.map((p, i) => `<li data-p="${i}"><button data-act="sv-prop" data-root="${p[7] ?? p[0]}"><b>${esc(p[3])}</b><span class="pst" data-s="${esc(p[5])}">${esc(p[5])}</span><span class="small muted">${esc(p[4])}</span><span class="small faint">Rater ${p[1]}</span></button></li>`).join('')}</ul></div>`;
  }

  // ---- drawing it all
  function paintAll() { tools(); overlays(); tabs(); selcard(); body(); }
  async function open(st) {
    const s = D.byId.get(+st.id);
    if (!s) { root().innerHTML = `<div class="page"><p class="err">There is no screen ${esc(st.id)}.</p></div>`; return; }
    const same = S === s;
    S = s;
    if (!same) { X = null; V.unit = null; if (V.layer !== 'labels' && V.layer !== 'dom') V.layer = 'labels'; }
    V.sel = st.k != null && st.k !== '' ? +st.k : null;
    if (st.tab) V.tab = st.tab;
    R = A.regions(s.i);
    if (!same) frame();
    paintAll();
    if (!D.labels || !D.trees) A.ready.shapes.then(() => { if (S === s) { R = A.regions(s.i); paintAll(); } }, () => {});
    if (!X) {
      const x = await A.detail(s);
      if (S !== s) return;
      X = x;
      paintAll();
    }
  }

  // ---- hover: one selection between the picture and the lists
  function hot(k, on) {
    const el = root();
    for (const n of el.querySelectorAll(`[data-k="${k}"]`)) n.toggleAttribute('data-hot', on);
  }
  let built = false;
  function wire() {
    const el = root();
    el.addEventListener('mouseover', (e) => {
      const t = e.target.closest('[data-k]');
      if (t && t.dataset.k !== '') hot(t.dataset.k, true);
      const u = e.target.closest('li[data-u]');
      if (u && X && V.unit == null) { V.unit = +u.dataset.u; overlays(); V.unit = null; }
      const p = e.target.closest('li[data-p]');
      if (p && X) {
        const b = X.proposals[+p.dataset.p]?.[2];
        const box = el.querySelector('.ovs');
        box.querySelector('.ov.prop')?.remove();
        if (b) box.insertAdjacentHTML('beforeend', `<svg class="ov prop" viewBox="0 0 1280 800" preserveAspectRatio="none"><rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}"/></svg>`);
      }
    });
    el.addEventListener('mouseout', (e) => {
      const t = e.target.closest('[data-k]');
      if (t && t.dataset.k !== '') hot(t.dataset.k, false);
      if (e.target.closest('li[data-u]') && !e.relatedTarget?.closest?.('li[data-u]')) overlays();
      if (e.target.closest('li[data-p]') && !e.relatedTarget?.closest?.('li[data-p]')) el.querySelector('.ov.prop')?.remove();
    });
  }

  // ---- presses
  const setSel = (k) => {
    V.sel = k;
    A.set({ id: S.id, k: k ?? undefined, tab: V.tab !== 'tree' ? V.tab : undefined });
  };
  A.act['pick-region'] = (el) => {
    if (A.state.v !== 'screen') return;
    const k = el.dataset.k === '' ? null : +el.dataset.k;
    setSel(V.sel === k && el.closest('.ovs') ? null : k);
  };
  A.act['sv-tab'] = (el) => { V.tab = el.dataset.k; A.set({ tab: V.tab !== 'tree' ? V.tab : undefined }); };
  A.act['sv-layer'] = (el) => { V.layer = el.dataset.k; tools(); overlays(); };
  A.act['sv-level'] = (el) => { const l = +el.dataset.l; V.levels.has(l) ? V.levels.delete(l) : V.levels.add(l); tools(); overlays(); };
  A.act['sv-names'] = () => { V.names = !V.names; tools(); overlays(); };
  A.act['sv-zoom'] = () => { V.zoom = V.zoom === 'fit' ? 'full' : 'fit'; root().querySelector('.stage').dataset.zoom = V.zoom; tools(); };
  A.act['sv-unit'] = (el) => {
    const u = +el.dataset.u;
    V.unit = V.unit === u ? null : u;
    if (V.layer !== 'labels') V.layer = 'labels';
    for (const li of root().querySelectorAll('li[data-u]')) li.toggleAttribute('data-sel', +li.dataset.u === V.unit);
    tools(); overlays();
  };
  A.act['sv-prop'] = (el) => A.go('proposals', { p: el.dataset.root });
  A.act['sv-find'] = (el) => {
    const q = A.subtreeQuery(R, +el.dataset.k, 2);
    A.go('trees', { t: 'find', q: A.qArr(q), from: `${S.id}:${el.dataset.k}` });
  };
  A.act['sv-back'] = () => {
    if (A.cameFrom) history.back();
    else A.go('screens', A.views.screens.remember());
  };
  A.act['sv-step'] = (el) => step(+el.dataset.d);
  function step(d) {
    const list = A.openList?.items?.length ? A.openList.items : (A.screenList?.() || []).map((s) => s.i);
    const pos = list.indexOf(S.i);
    const n = list[pos + d];
    if (pos < 0 || n == null) return;
    A.go('screen', { id: D.screens[n].id }, 'replace');
  }

  A.views.screen = {
    show(st, prev) {
      if (!built) { built = true; wire(); }
      if (prev && prev.v && prev.v !== 'screen') {
        A.cameFrom = prev;
        if (!A.pendingList) A.openList = null;
      }
      if (A.pendingList) { A.openList = A.pendingList; A.pendingList = null; }
      open(st);
    },
    hide() { A.cameFrom = null; },
    key(e) {
      const k = e.key;
      if (k === 'ArrowRight' || k === 'j') { e.preventDefault(); step(1); }
      else if (k === 'ArrowLeft' || k === 'k') { e.preventDefault(); step(-1); }
      else if (k === 'Escape') { e.preventDefault(); if (V.sel != null) setSel(null); else A.act['sv-back'](); }
      else if (/^[1-4]$/.test(k)) { const l = +k - 1; V.levels.has(l) ? V.levels.delete(l) : V.levels.add(l); tools(); overlays(); }
      else if (k === 'n') A.act['sv-names']();
    },
  };
  // a view that opens a screen from its own list sets this first, so the
  // arrows step through that list
  A.openFrom = (name, items, st) => { A.pendingList = { name, items }; A.go('screen', st); };
})();
