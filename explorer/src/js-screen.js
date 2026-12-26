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
  const root = () => A.part('screen');
  const LV = ['archetypes', 'patterns', 'components', 'unclassified'];

  let S = null;        // the screen
  let R = [];          // its regions
  let X = null;        // its detail file
  let V = {};          // the viewer's own values, as its part holds them
  let pinnedUnit = null; // the vote group selected in this tab
  const levels = () => new Set(LV.map((k, i) => (V[k] ? i : -1)));
  A.cameFrom = null;

  const peerWords = (t) => ['next to', 'aligned with', 'before', 'repeats with', 'overlaps', 'same bounds as'][t];

  function frame() {
    const el = root();
    const list = A.openList?.items?.length ? A.openList : { name: 'Screens', items: (A.screenList?.() || []).map((s) => s.i) };
    const pos = list.items.indexOf(S.i);
    const back = A.cameFrom || 'screens';
    const backName = back[0].toUpperCase() + back.slice(1);
    const src = S.source ? `${S.source[1]} · ${S.source[2]}` : S.repo;
    el.querySelector('.missing').innerHTML = '';
    el.querySelector('.shead').innerHTML = `
          <button class="btn quiet" data-act="sv-back">${A.icon('back')}${esc(backName)}</button>
          <div class="stitle"><b>${esc(A.screenName(S))}</b><span class="faint">${esc(src)}${S.route && S.route !== '/' ? ' · ' + esc(S.route) : ''} · #${S.id}</span></div>
          <div class="snav">${pos >= 0 ? `<span class="faint">${A.n(pos + 1)} of ${A.n(list.items.length)}</span>` : ''}
            <button class="btn-icon" data-act="sv-step" data-d="-1" ${pos > 0 ? '' : 'disabled'} title="Previous screen (←)">${A.icon('back')}</button>
            <button class="btn-icon" data-act="sv-step" data-d="1" ${pos >= 0 && pos < list.items.length - 1 ? '' : 'disabled'} title="Next screen (→)">${A.icon('next')}</button>
            <button class="btn quiet" data-act="compare-with" data-id="${S.id}" title="Compare this screen's tree with another">${A.icon('compare')}<span class="w">Compare trees</span></button>
            ${A.starBtn('screen', String(S.id), A.screenName(S), false)}
          </div>`;
    el.querySelector('.ovs').innerHTML = '';
    const img = el.querySelector('img.full');
    img.alt = A.screenName(S);
    A.setImg(img, S, 'm', 5);
    A.img(S, 'l', 6).then((u) => { if (img.isConnected && img.dataset.want?.startsWith(S.img)) img.src = u; }, () => {});
    // prefetch the neighbours' pictures
    for (const d of [1, -1]) { const n = list.items[pos + d]; if (n != null) A.img(D.screens[n], 'l', 0); }
  }

  // the switch offers only what this screen has: its raters, its elements
  function tools() {
    const count = [0, 0, 0, 0];
    for (const r of R) count[r.level]++;
    A.counts('screen', { ...Object.fromEntries(count.map((n, i) => ['level ' + i, n])), proposals: X?.proposals?.length || '' });
    for (const b of root().querySelectorAll('[data-marble-do^="set draw="]')) {
      const k = b.dataset.marbleDo.slice(9);
      b.toggleAttribute('data-off', k === 'browser' ? !X?.nodes?.length : k !== 'labels' && !X?.raters?.[+k.slice(6) - 1]);
    }
  }

  function overlays() {
    const box = root().querySelector('.ovs');
    if (!box) return;
    let html = '';
    const lv = levels();
    const rater = V.draw.startsWith('rater-') ? X?.raters?.[+V.draw.slice(6) - 1] : null;
    if (V.draw === 'browser' && X?.nodes?.length) {
      html = A.boxes(X.nodes.map((n) => [3, n[2], n[3], n[4] - n[2], n[5] - n[3]]), 'dom', () => 3);
    } else if (!rater) {
      const order = R.slice().sort((a, b) => b.w * b.h - a.w * a.h);
      html = A.overlay(order, { levels: lv, sel: V.region, labels: V.names, cls: 'main' + (V.region != null ? ' has-sel' : ''), act: 'pick-region' });
    } else {
      const list = rater.filter((b) => lv.has(A.entryLevel(b[0])));
      html = A.overlay(R, { levels: lv, cls: 'ghost' }) + A.boxes(list, 'rater');
      if (V.names) html += `<svg class="ov names" viewBox="0 0 1280 800" preserveAspectRatio="none">${list.filter((b) => b[3] > 40 && b[4] > 14).map((b) => `<text x="${b[1] + 4}" y="${b[2] + 14}" data-l="${A.entryLevel(b[0])}">${esc(A.entryName(b[0], -1))}</text>`).join('')}</svg>`;
    }
    box.innerHTML = html;
    if (pinnedUnit != null) drawUnit(pinnedUnit);
  }

  // Hover and pin changes only affect the top layer, regardless of the drawing mode.
  function drawUnit(index) {
    const box = root().querySelector('.ovs');
    if (!box) return;
    box.querySelector('.ov.unit')?.remove();
    const u = index != null && X?.units?.[index];
    if (!u) return;
    let rects = '';
    for (let r = 0; r < 3; r++) {
      const ix = u[3 + r];
      const b = ix >= 0 && X.raters?.[r]?.[ix];
      if (b) rects += `<rect x="${b[1]}" y="${b[2]}" width="${b[3]}" height="${b[4]}" data-r="${r}"/>`;
    }
    box.insertAdjacentHTML('beforeend', `<svg class="ov unit" viewBox="0 0 1280 800" preserveAspectRatio="none">${rects}</svg>`);
  }

  function selcard() {
    const box = root().querySelector('.selcard');
    if (!box) return;
    const r = V.region != null ? R[V.region] : null;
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
    if (V.panel === 'tree') {
      if (!R.length) { box.innerHTML = `<p class="empty pad">${S.exported ? (S.rated ? 'The raters agreed on no regions here.' : 'This screen has not been rated.') : 'This screen is not in the export, so it has no current labels.'}</p>`; return; }
      box.innerHTML = `<div class="pad"><p class="small faint">${A.plural(R.length, 'region')}, nested by containment. Same-bounds regions hang under the broader one.</p>${A.outline(R, { sel: V.region })}</div>`;
      A.reveal(box, box.querySelector('[data-sel]'));
      return;
    }
    if (!X) { box.innerHTML = `<div class="pad">${S.detail ? '<p class="skel-line"></p><p class="skel-line" style="width:70%"></p><p class="skel-line" style="width:80%"></p>' : '<p class="empty">No detail was copied for this screen.</p>'}</div>`; return; }
    if (V.panel === 'votes') box.innerHTML = votes();
    else if (V.panel === 'source') box.innerHTML = source();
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
    const row = (r) => `<li data-u="${r.i}"${pinnedUnit === r.i ? ' data-sel=""' : ''}><button data-act="sv-unit" data-u="${r.i}">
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
  function paintAll() { tools(); overlays(); selcard(); body(); }
  async function open() {
    const s = D.byId.get(V.screen);
    if (!s) { S = null; root().querySelector('.missing').innerHTML = `<div class="page"><p class="err">${V.screen == null ? 'Choose a screen in Screens.' : `There is no screen ${esc(V.screen)}.`}</p></div>`; return; }
    const same = S === s;
    S = s;
    if (!same) { X = null; pinnedUnit = null; }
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
      if (u && pinnedUnit == null) drawUnit(+u.dataset.u);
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
      if (pinnedUnit == null && e.target.closest('li[data-u]') && !e.relatedTarget?.closest?.('li[data-u]')) drawUnit(null);
      if (e.target.closest('li[data-p]') && !e.relatedTarget?.closest?.('li[data-p]')) el.querySelector('.ov.prop')?.remove();
    });
  }

  // ---- presses
  A.act['pick-region'] = (el) => {
    if (A.view() !== 'screen') return;
    const k = el.dataset.k === '' ? null : +el.dataset.k;
    A.set({ region: V.region === k && el.closest('.ovs') ? null : k });
  };
  A.act['sv-unit'] = (el) => {
    const u = +el.dataset.u;
    pinnedUnit = pinnedUnit === u ? null : u;
    for (const li of root().querySelectorAll('li[data-u]')) li.toggleAttribute('data-sel', +li.dataset.u === pinnedUnit);
    if (V.draw !== 'labels') A.set({ draw: 'labels' }); else drawUnit(pinnedUnit);
  };
  A.act['sv-prop'] = (el) => A.openRef('proposal', el.dataset.root);
  A.act['sv-find'] = (el) => {
    const q = A.subtreeQuery(R, +el.dataset.k, 2);
    A.go('trees', { tab: 'find', query: JSON.stringify(A.qArr(q)), from: `${S.id}:${el.dataset.k}` });
  };
  A.act['sv-back'] = () => {
    if (A.cameFrom) history.back();
    else A.go('screens');
  };
  A.act['sv-step'] = (el) => step(+el.dataset.d);
  function step(d) {
    const list = A.openList?.items?.length ? A.openList.items : (A.screenList?.() || []).map((s) => s.i);
    const pos = list.indexOf(S.i);
    const n = list[pos + d];
    if (pos < 0 || n == null) return;
    A.go('screen', { screen: D.screens[n].id, region: null, ...(V.draw.startsWith('rater-') ? { draw: 'labels' } : {}) }, 'replace');
  }

  A.views.screen = {
    show(prev) {
      if (!built) { built = true; wire(); }
      if (prev && prev !== 'screen') {
        A.cameFrom = prev;
        if (!A.pendingList) A.openList = null;
        S = null; // its header names where it was opened from
      }
      if (A.pendingList) { A.openList = A.pendingList; A.pendingList = null; }
      V = A.vals('screen');
      open();
    },
    hide() { A.cameFrom = null; },
    key(e) {
      const k = e.key;
      if (k === 'ArrowRight' || k === 'j') { e.preventDefault(); step(1); }
      else if (k === 'ArrowLeft' || k === 'k') { e.preventDefault(); step(-1); }
      else if (k === 'Escape') { e.preventDefault(); if (V.region != null) A.set({ region: null }); else A.act['sv-back'](); }
      else if (/^[1-4]$/.test(k)) { const l = LV[+k - 1]; A.set({ [l]: !V[l] }); }
      else if (k === 'n') A.set({ names: !V.names });
    },
  };
  // a view that opens a screen from its own list sets this first, so the
  // arrows step through that list
  A.openFrom = (name, items, values) => { A.pendingList = { name, items }; A.go('screen', { region: null, ...values }); };
})();
