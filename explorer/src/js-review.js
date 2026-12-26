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
  const abox = () => A.part('agreement').querySelector('.vbody');

  // ---------------------------------------------------------------- agreement
  let G = { pair: null, entries: 'least', attributes: 'least' };
  function agreement() {
    const el = abox();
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
    ents.sort(G.entries === 'least' ? (a, b) => a.all - b.all : (a, b) => b.all - a.all);
    const dims = ag.dims.filter((d) => d[1] >= 20 && d[3] != null).sort(G.attributes === 'least' ? (a, b) => a[3] - b[3] : (a, b) => b[3] - a[3]).slice(0, 14);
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
        <section class="sec"><header><h3>Entries by agreement</h3><div class="seg sm"><button data-marble-do="set entries=least">Least</button><button data-marble-do="set entries=most">Most</button></div></header>
          ${A.bars(ents.slice(0, 14).map((x) => ({ label: x.b.name, n: x.all, l: x.b.level, text: `${A.pct(x.all)} of ${A.n(x.n)}`, act: 'open-entry', data: `data-e="${esc(x.b.id)}"` })), { max: 1 })}
          <p class="small faint">Share of groups naming the entry where all three raters named it. Entries with fewer than ten groups are left out.</p></section>
        <section class="sec"><header><h3>Attributes by agreement</h3><div class="seg sm"><button data-marble-do="set attributes=least">Least</button><button data-marble-do="set attributes=most">Most</button></div></header>
          ${A.bars(dims.map((d) => ({ label: dimName(d[0]), n: Math.max(0, d[3]), text: `α ${A.a2(d[3])} · ${A.n(d[1])}`, act: 'open-entry', data: `data-e="${esc(d[0].split('/')[0])}"` })), { max: 1 })}
          <p class="small faint">α per attribute, over regions where two raters agreed on the entry. At least twenty such regions.</p></section>
      </div>
      <section class="sec"><header><h3>By codebook version</h3><span class="sub">kept apart, so a change to the codebook is not read as disagreement</span></header>
        <table class="vtab"><thead><tr><th>Version</th><th>Groups</th><th>Observed</th><th>α</th></tr></thead><tbody>${ag.versions.map((v) => `<tr><td><code>${esc(v[0].slice(0, 12))}</code></td><td>${A.n(v[1])}</td><td>${A.pct(v[2], 1)}</td><td>${A.a2(v[3])}</td></tr>`).join('')}</tbody></table></section>
    </div></div>`;
    A.press(el);
    if (G.pair) queue();
  }
  function queue() {
    const box = abox().querySelector('.queue');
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
    if (A.view() !== 'agreement') return A.go('agreement', { pair: p.join(',') });
    A.set({ pair: G.pair && G.pair[0] === p[0] && G.pair[1] === p[1] ? null : p.join(',') });
  };
  A.act['ag-pair-close'] = () => A.set({ pair: null });
  A.act['ag-open'] = (el) => {
    const x = A.qList[+el.dataset.i];
    const R = A.regions(x.s.i);
    let best = null, bi = 0;
    for (const r of R) {
      const ix = Math.max(0, Math.min(r.x + r.w, x.box[0] + x.box[2]) - Math.max(r.x, x.box[0])) * Math.max(0, Math.min(r.y + r.h, x.box[1] + x.box[3]) - Math.max(r.y, x.box[1]));
      const u = r.w * r.h + x.box[2] * x.box[3] - ix;
      if (u && ix / u > bi) { bi = ix / u; best = r; }
    }
    A.openFrom('Confusion queue', [...new Set(A.qList.map((y) => y.s.i))], { screen: x.s.id, region: best && bi > 0.4 ? best.k : null, panel: 'votes' });
  };
  A.views.agreement = {
    show() {
      const v = A.vals('agreement'), was = G.entries + G.attributes;
      G = { ...v, pair: v.pair ? v.pair.split(',').map(Number) : null };
      const el = abox();
      if (D.agree && el.querySelector('.confs')) {
        if (was !== G.entries + G.attributes) { const p = el.querySelector('.pane'), y = p.scrollTop; agreement(); el.querySelector('.pane').scrollTop = y; return; }
        for (const b of el.querySelectorAll('.conf[data-a]')) b.setAttribute('aria-pressed', String(!!G.pair && +b.dataset.a === G.pair[0] && +b.dataset.b === G.pair[1]));
        if (G.pair) queue(); else el.querySelector('.queue').innerHTML = '';
        return;
      }
      el.innerHTML = `<div class="page"><p class="skel-line" style="width:35%"></p><div class="stats">${'<div class="stat skel" style="height:5rem"></div>'.repeat(3)}</div></div>`;
      A.loadAgree().then(() => { if (A.view() === 'agreement') agreement(); }, (e) => { el.innerHTML = `<div class="page"><p class="err">${esc(e.message)}</p></div>`; });
    },
  };

  // ---------------------------------------------------------------- proposals
  let P = {}; // the list's own values, as its part holds them
  function propRows() {
    const w = P.search.toLowerCase().split(/\s+/).filter(Boolean);
    const rows = D.props.filter((g) => (P.state === 'all' || g[3] === P.state) && w.every((x) => (g[1] + ' ' + g[2]).toLowerCase().includes(x)));
    rows.sort(P.order === 'most-screens' ? (a, b) => b[5] - a[5] || b[6].length - a[6].length : P.order === 'most-reports' ? (a, b) => b[6].length - a[6].length : (a, b) => b[0] - a[0]);
    return rows;
  }
  function drawProposals(list) {
    const el = A.part('proposals');
    const rows = propRows();
    const cnt = { 'state all': D.props.length, groups: A.plural(rows.length, 'group') };
    for (const g of D.props) cnt['state ' + g[3]] = (cnt['state ' + g[3]] || 0) + 1;
    A.counts('proposals', cnt);
    for (const b of el.querySelectorAll('[data-marble-do^="set state="]')) b.toggleAttribute('data-off', !cnt['state ' + b.dataset.marbleDo.slice(10)]);
    const shown = rows.slice(0, 400);
    list.innerHTML = shown.map((g) => `<li><button data-act="pp-open" data-p="${g[0]}"><b>${esc(g[1])}</b><span class="small muted">${esc(g[2])}</span><span class="small faint">${A.plural(g[6].length, 'report')} on ${A.plural(g[5], 'screen')}</span></button></li>`).join('') + (rows.length > 400 ? `<li class="faint small pad">${A.n(rows.length - 400)} more; narrow the search to see them.</li>` : '') || '<li class="empty pad">No proposal matches.</li>';
    return shown;
  }
  function proposals() {
    const el = A.part('proposals');
    const list = el.querySelector('.prows');
    const rows = A.drawIfChanged(list, [D.props, P.state, P.search, P.order], drawProposals);
    A.selectRow(list, rows.findIndex((g) => String(g[0]) === String(P.proposal)));
    detail(el.querySelector('.pdetail'), D.props.find((g) => String(g[0]) === String(P.proposal)) || rows[0]);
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
  A.act['pp-open'] = (el) => A.set({ proposal: el.dataset.p });
  A.act['pp-rep'] = (el) => {
    const x = A.pList[+el.dataset.i];
    A.openFrom('Proposal reports', [...new Set(A.pList.map((y) => y.s.i))], { screen: x.s.id, panel: 'proposals' });
  };
  A.views.proposals = {
    show() {
      P = A.vals('proposals');
      if (D.props) { proposals(); return; }
      const box = A.part('proposals').querySelector('.pdetail');
      box.innerHTML = `<div class="page"><p class="skel-line" style="width:35%"></p><p class="skel-line" style="width:60%"></p><p class="skel-line" style="width:50%"></p></div>`;
      A.get('proposals.json').then((x) => { D.props = x.groups; if (A.view() === 'proposals') proposals(); }, (e) => { box.innerHTML = `<div class="page"><p class="err">${esc(e.message)}</p></div>`; });
    },
  };

  // ---------------------------------------------------------------- marks
  // Each mark is a part of its own: its kind, label, date and note are written
  // on it, and the page shows, removes and reorders it without code. The one
  // thing drawn here is the picture of a screen or a region, from the data.
  function decorate() {
    if (!D.core) return;
    for (const li of document.querySelectorAll('ol.marks > li.mark')) {
      const { kind, ref } = li.dataset;
      const box = li.querySelector('.mk-pic');
      if (!box || (kind !== 'screen' && kind !== 'region')) continue;
      const [id, k] = String(ref).split(':');
      const s = D.byId.get(+id);
      const r = s && k != null && D.labels && D.trees ? A.regions(s.i)[+k] : null;
      const want = s ? `${ref}${r ? ' cropped' : ''}` : '';
      if (box.dataset.has === want) continue;
      box.dataset.has = want;
      box.innerHTML = !s ? '' : r ? A.crop(s, [r.x, r.y, r.w, r.h], 120, 76, { level: r.level }) : `<span class="mthumb" style="--c:#${s.color}"><img alt=""></span>`;
      const img = box.querySelector('.mthumb img');
      if (img) A.setImg(img, s, 'm', 2);
      A.fillCrops(box, 2);
    }
  }
  A.views.marks = { show: decorate, decorate };
  document.addEventListener('dpd:shapes', decorate);
})();
