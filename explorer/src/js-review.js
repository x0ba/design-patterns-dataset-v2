/* Agreement, Proposals and Marks.

   Agreement reads like an annotation-reliability dashboard: the overall α
   kept apart by codebook version (never pooled across a prompt change), how
   often the three raters were unanimous, two to one, or split at each level,
   how each pair of raters agrees, which entries they agree on least, and
   which pairs of entries they confuse. A confusion opens a queue of the
   regions where it happened, each a crop that opens its screen.

   Proposals lists the raters' suggestions for entries the codebook lacks,
   grouped as Atlas Lab groups them, each with the regions it was made on.

   Marks is the document's own content: what you starred, with your notes. */
(() => {
  const A = (window.DPD = window.DPD || {});
  const esc = (s) => A.esc(s);
  const D = A.D;
  const vroot = (v) => document.querySelector(`.view[data-v="${v}"] .vbody`);

  // ---------------------------------------------------------------- agreement
  let G = { pair: null, dim: 'low', es: 'low' };
  function agreement() {
    const el = vroot('agreement');
    const ag = D.agree;
    const lv = [0, 1, 2, 3];
    const dissent = lv.map((l) => {
      const [u, m, d] = ag.dissent[l] || [0, 0, 0];
      const t = u + m + d || 1;
      return `<li><span class="dl"><span class="lv" data-l="${l}"></span>${A.LEVELS_PL[l]}</span><span class="stack"><i class="u" style="width:${(u / t) * 100}%"></i><i class="m" style="width:${(m / t) * 100}%"></i><i class="d" style="width:${(d / t) * 100}%"></i></span><span class="dn">${A.n(u + m + d)}</span></li>`;
    }).join('');
    const pairs = lv.map((l) => {
      const p = ag.pairs[l] || [];
      const cell = (x) => { const v = x && x[1] ? x[0] / x[1] : null; return `<td style="--v:${v ?? 0}">${A.pct(v)}</td>`; };
      return `<tr><th><span class="lv" data-l="${l}"></span>${A.LEVELS_PL[l]}</th>${cell(p[0])}${cell(p[1])}${cell(p[2])}</tr>`;
    }).join('');
    const ents = Object.entries(ag.entries).map(([e, x]) => ({ b: D.book[+e], n: x[0], all: x[1] / x[0], two: x[2] / x[0], none: x[3] / x[0] })).filter((x) => x.b && x.n >= 10);
    ents.sort(G.es === 'low' ? (a, b) => a.all - b.all : (a, b) => b.all - a.all);
    const dims = ag.dims.filter((d) => d[1] >= 20 && d[3] != null).sort(G.dim === 'low' ? (a, b) => a[3] - b[3] : (a, b) => b[3] - a[3]).slice(0, 14);
    const dimName = (k) => { const [e, key] = k.split('/'); const b = D.byEntry.get(e); return `${b?.name || e} · ${b?.dims.find((d) => d.key === key)?.name || key}`; };
    el.innerHTML = `<div class="pane sheet scrollall"><div class="page">
      <h2>How much the three raters agree</h2>
      <p class="sub">Three runs of the same model labelled each screen. Regions are grouped by overlap first, then each group’s three category votes are compared. A rater who drew nothing votes ∅.</p>
      <div class="stats">
        <div class="stat"><b>α ${A.a2(ag.alpha)}</b><span>Krippendorff’s alpha over ${A.n(ag.n)} groups</span></div>
        <div class="stat"><b>${A.pct(ag.observed, 1)}</b><span>observed agreement between pairs of votes</span></div>
        <div class="stat"><b>${A.n(ag.classified)}</b><span>groups with a winning entry, ${A.n(ag.unclassified)} won by “unclassified”</span></div>
      </div>
      <div class="two">
        <section class="sec"><header><h3>Unanimous, two to one, or split</h3><span class="sub">by the level of the entries voted</span></header>
          <ul class="dissent">${dissent}</ul>
          <p class="legend"><span><i class="u"></i>All three</span><span><i class="m"></i>Two of three</span><span><i class="d"></i>No majority</span></p></section>
        <section class="sec"><header><h3>Each pair of raters</h3><span class="sub">share of groups where the two voted alike</span></header>
          <table class="heat"><thead><tr><th></th><th>1 and 2</th><th>1 and 3</th><th>2 and 3</th></tr></thead><tbody>${pairs}</tbody></table></section>
      </div>
      <section class="sec"><header><h3>Entries they confuse</h3><span class="sub">pairs of entries voted in the same group; press one to review those regions</span></header>
        <div class="confs">${ag.confusions.slice(0, 40).map((c, i) => `<button class="conf" data-act="ag-pair" data-a="${c[0]}" data-b="${c[1]}"${G.pair && G.pair[0] === c[0] && G.pair[1] === c[1] ? ' aria-pressed="true"' : ''}><span><span class="lv" data-l="${A.entryLevel(c[0])}"></span>${esc(A.entryName(c[0], -1))}</span><span class="vs">and</span><span><span class="lv" data-l="${A.entryLevel(c[1])}"></span>${esc(A.entryName(c[1], -1))}</span><b>${A.n(c[2])}</b></button>`).join('')}</div>
        <div class="queue"></div>
      </section>
      <div class="two">
        <section class="sec"><header><h3>Entries by agreement</h3><div class="seg sm"><button data-act="ag-es" data-k="low" aria-pressed="${G.es === 'low'}">Least</button><button data-act="ag-es" data-k="high" aria-pressed="${G.es === 'high'}">Most</button></div></header>
          ${A.bars(ents.slice(0, 14).map((x) => ({ label: x.b.name, n: x.all, l: x.b.level, text: `${A.pct(x.all)} of ${A.n(x.n)}`, act: 'open-entry', data: `data-e="${esc(x.b.id)}"` })), { max: 1 })}
          <p class="small faint">Share of groups naming the entry where all three raters named it. Entries with fewer than ten groups are left out.</p></section>
        <section class="sec"><header><h3>Attributes by agreement</h3><div class="seg sm"><button data-act="ag-dim" data-k="low" aria-pressed="${G.dim === 'low'}">Least</button><button data-act="ag-dim" data-k="high" aria-pressed="${G.dim === 'high'}">Most</button></div></header>
          ${A.bars(dims.map((d) => ({ label: dimName(d[0]), n: Math.max(0, d[3]), text: `α ${A.a2(d[3])} · ${A.n(d[1])}`, act: 'open-entry', data: `data-e="${esc(d[0].split('/')[0])}"` })), { max: 1 })}
          <p class="small faint">α per attribute, over regions where two raters agreed on the entry. At least twenty such regions.</p></section>
      </div>
      <section class="sec"><header><h3>By codebook version</h3><span class="sub">kept apart, so a change to the codebook is not read as disagreement</span></header>
        <table class="vtab"><thead><tr><th>Version</th><th>Groups</th><th>Observed</th><th>α</th></tr></thead><tbody>${ag.versions.map((v) => `<tr><td><code>${esc(v[0].slice(0, 12))}</code></td><td>${A.n(v[1])}</td><td>${A.pct(v[2], 1)}</td><td>${A.a2(v[3])}</td></tr>`).join('')}</tbody></table></section>
    </div></div>`;
    if (G.pair) queue();
  }
  function queue() {
    const box = vroot('agreement').querySelector('.queue');
    if (!box) return;
    const c = D.agree.confusions.find((x) => x[0] === G.pair[0] && x[1] === G.pair[1]);
    if (!c) { box.innerHTML = ''; return; }
    const items = c[3].map(([sid, x, y, w, h]) => ({ s: D.byId.get(sid), box: [x, y, w, h] })).filter((x) => x.s);
    A.qList = items;
    box.innerHTML = `<div class="qhead"><b>${esc(A.entryName(c[0], -1))} or ${esc(A.entryName(c[1], -1))}?</b><span class="faint small">${A.n(c[2])} groups; the first ${items.length} are here</span><button class="btn quiet" data-act="ag-pair-close">Close</button></div>
      <div class="crops">${items.map((x, i) => `<figure class="ex" style="--fw:200px;--fh:140px"><button class="exo" data-act="ag-open" data-i="${i}">${A.crop(x.s, x.box, 200, 140, { level: 3 })}</button><figcaption><span class="t">${esc(A.screenName(x.s))}</span></figcaption></figure>`).join('')}</div>`;
    A.watch(box);
    A.reveal(box.closest('.pane'), box);
  }
  A.act['ag-pair'] = (el) => {
    const p = [+el.dataset.a, +el.dataset.b];
    if (A.state.v !== 'agreement') return A.go('agreement', { pa: p.join(',') });
    G.pair = G.pair && G.pair[0] === p[0] && G.pair[1] === p[1] ? null : p;
    A.set({ pa: G.pair ? G.pair.join(',') : undefined });
  };
  A.act['ag-pair-close'] = () => { G.pair = null; A.set({ pa: undefined }); };
  A.act['ag-es'] = (el) => { G.es = el.dataset.k; agreement(); };
  A.act['ag-dim'] = (el) => { G.dim = el.dataset.k; agreement(); };
  A.act['ag-open'] = (el) => {
    const x = A.qList[+el.dataset.i];
    const R = A.regions(x.s.i);
    let best = null, bi = 0;
    for (const r of R) {
      const ix = Math.max(0, Math.min(r.x + r.w, x.box[0] + x.box[2]) - Math.max(r.x, x.box[0])) * Math.max(0, Math.min(r.y + r.h, x.box[1] + x.box[3]) - Math.max(r.y, x.box[1]));
      const u = r.w * r.h + x.box[2] * x.box[3] - ix;
      if (u && ix / u > bi) { bi = ix / u; best = r; }
    }
    A.openFrom('Confusion queue', [...new Set(A.qList.map((y) => y.s.i))], { id: x.s.id, k: best && bi > 0.4 ? best.k : undefined, tab: 'votes' });
  };
  A.views.agreement = {
    remember: () => ({ pa: G.pair ? G.pair.join(',') : undefined }),
    show(st) {
      G.pair = st.pa ? String(st.pa).split(',').map(Number) : null;
      const el = vroot('agreement');
      if (D.agree && el.querySelector('.confs')) {
        for (const b of el.querySelectorAll('.conf')) b.setAttribute('aria-pressed', String(!!G.pair && +b.dataset.a === G.pair[0] && +b.dataset.b === G.pair[1]));
        if (G.pair) queue(); else el.querySelector('.queue').innerHTML = '';
        return;
      }
      el.innerHTML = `<div class="page"><p class="skel-line" style="width:35%"></p><div class="stats">${'<div class="stat skel" style="height:5rem"></div>'.repeat(3)}</div></div>`;
      A.loadAgree().then(() => { if (A.state.v === 'agreement') agreement(); }, (e) => { el.innerHTML = `<div class="page"><p class="err">${esc(e.message)}</p></div>`; });
    },
  };

  // ---------------------------------------------------------------- proposals
  let P = { st: 'open', pq: '', p: null, sort: 'screens' };
  const STATES = [['open', 'Open'], ['accepted', 'Accepted'], ['merged', 'Merged'], ['dismissed', 'Dismissed'], ['all', 'All']];
  function propRows() {
    const w = P.pq.toLowerCase().split(/\s+/).filter(Boolean);
    const rows = D.props.filter((g) => (P.st === 'all' || g[3] === P.st) && w.every((x) => (g[1] + ' ' + g[2]).toLowerCase().includes(x)));
    rows.sort(P.sort === 'screens' ? (a, b) => b[5] - a[5] || b[6].length - a[6].length : P.sort === 'reports' ? (a, b) => b[6].length - a[6].length : (a, b) => b[0] - a[0]);
    return rows;
  }
  function proposals() {
    const el = vroot('proposals');
    const rows = propRows();
    const cnt = {};
    for (const g of D.props) cnt[g[3]] = (cnt[g[3]] || 0) + 1;
    cnt.all = D.props.length;
    if (!el.querySelector('.plistpane')) {
      el.innerHTML = `<div class="split props"><aside class="pane rail plistpane"><label class="fsearch">${A.icon('search')}<input class="field" data-in="pp-q" placeholder="Find a proposal" value="${esc(P.pq)}"></label><div class="pfil"></div><ol class="prows"></ol></aside><section class="pane sheet pdetail"></section></div>`;
    }
    el.querySelector('.pfil').innerHTML = `<div class="chips">${STATES.filter(([k]) => cnt[k] || k === 'all').map(([k, l]) => `<button class="chip" data-act="pp-st" data-k="${k}" aria-pressed="${P.st === k}">${l}<span class="cn">${A.n(cnt[k] || 0)}</span></button>`).join('')}</div>
      <div class="cbsort"><span class="faint small">${A.plural(rows.length, 'group')}</span><select class="field small" data-in="pp-sort">${[['screens', 'Most screens'], ['reports', 'Most reports'], ['new', 'Newest']].map(([k, l]) => `<option value="${k}"${P.sort === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div>`;
    el.querySelector('.prows').innerHTML = rows.slice(0, 400).map((g) => `<li${String(g[0]) === String(P.p) ? ' aria-current="true"' : ''}><button data-act="pp-open" data-p="${g[0]}"><b>${esc(g[1])}</b><span class="small muted">${esc(g[2])}</span><span class="small faint">${A.plural(g[6].length, 'report')} on ${A.plural(g[5], 'screen')}</span></button></li>`).join('') + (rows.length > 400 ? `<li class="faint small pad">${A.n(rows.length - 400)} more; narrow the search to see them.</li>` : '') || '<li class="empty pad">No proposal matches.</li>';
    A.reveal(el.querySelector('.plistpane'), el.querySelector('.prows [aria-current]'));
    detail(el.querySelector('.pdetail'), D.props.find((g) => String(g[0]) === String(P.p)) || rows[0]);
  }
  function detail(box, g) {
    if (!g) { box.innerHTML = `<div class="page"><p class="empty">Choose a proposal.</p></div>`; return; }
    const entry = g[4] >= 0 ? D.book[g[4]] : null;
    const reps = g[6].map(([sid, x, y, w, h, rater]) => ({ s: D.byId.get(sid), box: [x, y, w, h], rater })).filter((x) => x.s);
    A.pList = reps;
    box.innerHTML = `<div class="page">
      <header class="ehead"><div><h2>${esc(g[1])}</h2><p class="sub"><span class="pst" data-s="${esc(g[3])}">${esc(g[3])}</span> · ${A.plural(reps.length, 'report')} on ${A.plural(g[5], 'screen')}</p></div>${A.starBtn('proposal', String(g[0]), g[1])}</header>
      <p class="def">${esc(g[2])}</p>
      ${entry ? `<p class="unit">Became the entry <a href="#" data-act="open-entry" data-e="${esc(entry.id)}"><span class="lv" data-l="${entry.level}"></span>${esc(entry.name)}</a></p>` : ''}
      <section class="sec"><header><h3>Where raters proposed it</h3><span class="sub">press one to open its screen</span></header>
        <div class="crops">${reps.slice(0, 60).map((x, i) => `<figure class="ex" style="--fw:200px;--fh:140px"><button class="exo" data-act="pp-rep" data-i="${i}">${A.crop(x.s, x.box, 200, 140, { level: 3 })}</button><figcaption><span class="t">${esc(A.screenName(x.s))}</span><span class="faint small">Rater ${x.rater}</span></figcaption></figure>`).join('')}</div>
      </section></div>`;
    A.watch(box);
  }
  const pupd = (p) => { Object.assign(P, p); A.set({ st: P.st !== 'open' ? P.st : undefined, pq: P.pq || undefined, p: P.p ?? undefined, ps: P.sort !== 'screens' ? P.sort : undefined }); };
  A.act['pp-st'] = (el) => pupd({ st: el.dataset.k });
  A.act['pp-open'] = (el) => pupd({ p: el.dataset.p });
  A.inp['pp-sort'] = (el) => pupd({ sort: el.value });
  let ppT = 0;
  A.inp['pp-q'] = (el) => { clearTimeout(ppT); ppT = setTimeout(() => pupd({ pq: el.value }), 140); };
  A.act['pp-rep'] = (el) => {
    const x = A.pList[+el.dataset.i];
    A.openFrom('Proposal reports', [...new Set(A.pList.map((y) => y.s.i))], { id: x.s.id, tab: 'props' });
  };
  A.views.proposals = {
    remember: () => ({ st: P.st !== 'open' ? P.st : undefined, p: P.p ?? undefined }),
    show(st) {
      P = { ...P, st: st.st || 'open', pq: st.pq || '', p: st.p ?? P.p, sort: st.ps || 'screens' };
      const el = vroot('proposals');
      if (D.props) { proposals(); return; }
      el.innerHTML = `<div class="page"><p class="skel-line" style="width:35%"></p><p class="skel-line" style="width:60%"></p><p class="skel-line" style="width:50%"></p></div>`;
      A.get('proposals.json').then((x) => { D.props = x.groups; if (A.state.v === 'proposals') proposals(); }, (e) => { el.innerHTML = `<div class="page"><p class="err">${esc(e.message)}</p></div>`; });
    },
  };

  // ---------------------------------------------------------------- marks
  // The list is document content; each mark gets a transient head with its
  // label, its kind and the buttons, drawn here and never saved.
  const KIND = { screen: 'Screen', region: 'Region', entry: 'Entry', repeat: 'Repeated subtree', query: 'Search', proposal: 'Proposal', pair: 'Comparison' };
  function decorate() {
    const ol = document.querySelector('ol.marks');
    if (!ol) return;
    for (const li of ol.querySelectorAll('li.mark')) {
      let head = li.querySelector(':scope > .mk-head');
      if (!head) {
        head = document.createElement('div');
        head.className = 'mk-head';
        head.setAttribute('data-marble-transient', '');
        li.prepend(head);
      }
      const kind = li.dataset.kind, ref = li.dataset.ref;
      let thumb = '';
      if (D.core && (kind === 'screen' || kind === 'region')) {
        const [id, k] = String(ref).split(':');
        const s = D.byId.get(+id);
        if (s) {
          const r = k != null && D.labels ? A.regions(s.i)[+k] : null;
          thumb = r ? A.crop(s, [r.x, r.y, r.w, r.h], 120, 76, { level: r.level }) : `<span class="mthumb" style="--c:#${s.color}"><img alt="" data-mt="${s.i}"></span>`;
        }
      }
      head.innerHTML = `<button class="mk-open" data-act="open-mark">${thumb}<span class="mk-t"><span class="mk-k">${KIND[kind] || kind}</span><b>${esc(li.dataset.label || ref)}</b><span class="faint small">${esc(li.dataset.t || '')}</span></span></button><button class="btn-icon" data-act="unmark" title="Remove this mark (Mod+Z brings it back)">${A.icon('x')}</button>`;
      const img = head.querySelector('img[data-mt]');
      if (img) A.setImg(img, D.screens[+img.dataset.mt], 'm', 2);
      A.fillCrops(head, 2);
    }
    const empty = document.querySelector('.view[data-v="marks"] .mk-empty');
    if (empty) empty.hidden = !!ol.querySelector('li.mark');
  }
  A.views.marks = { show: decorate, decorate };
})();
