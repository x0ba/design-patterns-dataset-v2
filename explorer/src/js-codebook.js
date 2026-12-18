/* Codebook: every entry, how much it is used and how healthy it is, and one
   page per entry that answers "what does it look like in the data".

   The list carries health marks (no regions, one or two screens, raters
   rarely agree), the way a qualitative codebook flags thin codes. The entry
   page draws each attribute's values as bars you can press to filter the
   examples (a palaeographer's "show only this form"), where the entry sits
   in screen trees (what it is usually inside, what it usually holds), how
   its screens split by origin against the dataset as a whole, and crops of
   every example in place on its screen, with a basket to compare a few
   side by side. */
(() => {
  const A = (window.DPD = window.DPD || {});
  const esc = (s) => A.esc(s);
  const D = A.D;
  const root = () => document.querySelector('.view[data-v="codebook"] .vbody');
  let C = { e: null, lv: 'all', h: '', cq: '', sort: 'screens', val: '', by: '', exn: 24 };
  let basket = [];

  const agreeOf = (b) => {
    const x = D.agree?.entries?.[b.i];
    return x ? { n: x[0], all: x[1], two: x[2], none: x[3], share: x[0] ? x[1] / x[0] : null } : null;
  };
  function health(b) {
    const out = [];
    if (!b.regions) out.push(['none', 'No regions']);
    else if (b.screens <= 2) out.push(['thin', b.screens === 1 ? 'One screen' : 'Two screens']);
    const ag = agreeOf(b);
    if (ag && ag.n >= 10 && ag.share < 0.3) out.push(['low', 'Raters split']);
    return out;
  }
  const HEALTH = [['none', 'No regions'], ['thin', 'One or two screens'], ['low', 'Raters split']];

  function listRows() {
    const w = C.cq.toLowerCase().split(/\s+/).filter(Boolean);
    let rows = D.book.filter((b) => (C.lv === 'all' || b.level === +C.lv) && w.every((x) => (b.name + ' ' + b.id + ' ' + b.def).toLowerCase().includes(x)));
    if (C.h) rows = rows.filter((b) => health(b).some(([k]) => k === C.h));
    const ag = (b) => agreeOf(b)?.share ?? 2;
    rows.sort(C.sort === 'az' ? (a, b) => a.name.localeCompare(b.name) : C.sort === 'agree' ? (a, b) => ag(a) - ag(b) || b.screens - a.screens : (a, b) => b.screens - a.screens || a.name.localeCompare(b.name));
    return rows;
  }
  function paintList() {
    const box = root().querySelector('.cblist');
    const rows = listRows();
    const counts = Object.fromEntries(HEALTH.map(([k]) => [k, D.book.filter((b) => health(b).some(([x]) => x === k)).length]));
    box.querySelector('.cbfilters').innerHTML = `
      <div class="seg wide">${[['all', 'All'], ['0', 'Archetypes'], ['1', 'Patterns'], ['2', 'Components']].map(([k, l]) => `<button data-act="cb-lv" data-k="${k}" aria-pressed="${C.lv === k}">${l}</button>`).join('')}</div>
      <div class="chips">${HEALTH.map(([k, l]) => `<button class="chip" data-act="cb-h" data-k="${k}" aria-pressed="${C.h === k}">${l}<span class="cn">${counts[k]}</span></button>`).join('')}</div>
      <div class="cbsort"><span class="faint small">${A.plural(rows.length, 'entry', 'entries')}</span><select class="field small" data-in="cb-sort">${[['screens', 'Most screens'], ['az', 'A to Z'], ['agree', 'Least agreement']].map(([k, l]) => `<option value="${k}"${C.sort === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div>`;
    const max = Math.max(1, ...D.book.map((b) => b.screens));
    box.querySelector('.cbrows').innerHTML = rows.map((b) => `<li${b.id === C.e ? ' aria-current="true"' : ''}><button data-act="cb-open" data-e="${esc(b.id)}">
      <span class="lv" data-l="${b.level}"></span><span class="cbn">${esc(b.name)}</span>
      ${health(b).map(([k, l]) => `<span class="hc" data-h="${k}">${l}</span>`).join('')}
      <span class="cbc">${b.screens ? A.n(b.screens) : ''}</span><span class="cbb"><i style="width:${((b.screens / max) * 100).toFixed(1)}%" data-l="${b.level}"></i></span></button></li>`).join('') || `<li class="empty">No entry matches.</li>`;
    A.reveal(box, box.querySelector('[aria-current]'));
  }

  // ---- one entry
  function examples(b) {
    const out = [];
    for (const s of D.screens) {
      const raw = D.labels[s.i];
      if (!raw) continue;
      for (let k = 0; k < raw.length; k++) if (raw[k][0] === b.i) out.push({ s, k, r: raw[k] });
    }
    out.sort((x, y) => y.s.id - x.s.id || x.k - y.k);
    return out;
  }
  function context(b, ex) {
    const inside = new Map(), holds = new Map();
    for (const { s, k } of ex) {
      const R = A.regions(s.i);
      const r = R[k];
      const p = r.parent >= 0 ? R[r.parent] : null;
      const pk = p ? p.e : 'top';
      inside.set(pk, (inside.get(pk) || 0) + 1);
      for (const c of new Set(r.kids.map((x) => R[x].e))) holds.set(c, (holds.get(c) || 0) + 1);
    }
    const rows = (m, rel) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([e, n]) => ({
      label: e === 'top' ? 'Nothing (top of the tree)' : A.entryName(e, -1), n, l: e === 'top' ? null : A.entryLevel(e),
      act: e === 'top' ? null : 'cb-q', data: `data-rel="${rel}" data-o="${e}"`,
    }));
    return { inside: rows(inside, 'in'), holds: rows(holds, 'holds') };
  }
  const hasVal = (r, d, v) => (r[5] || []).some((a) => a[0] === d && a.slice(1).includes(v));
  function valOf(r, d) { const a = (r[5] || []).find((x) => x[0] === d); return a ? a.slice(1) : []; }

  function page() {
    const box = root().querySelector('.cbpage');
    const b = D.byEntry.get(C.e);
    if (!b) { box.innerHTML = `<div class="page"><p class="empty">Choose an entry on the left to see its definition, attributes and examples.</p></div>`; return; }
    if (!D.labels || !D.trees) {
      box.innerHTML = `<div class="page"><h2>${esc(b.name)}</h2><p class="sub">${esc(b.def)}</p><p class="skel-line" style="width:40%;margin-top:2rem"></p><div class="crops">${'<span class="skel crop-sk"></span>'.repeat(8)}</div></div>`;
      return;
    }
    const ex = examples(b);
    const ag = agreeOf(b);
    const conf = (D.agree?.confusions || []).filter((c) => c[0] === b.i || c[1] === b.i).slice(0, 5);
    const ctx = context(b, ex);
    // origin share of this entry's screens against all screens with regions
    const scr = new Set(ex.map((x) => x.s.i));
    const all = D.screens.filter((s) => D.labels[s.i]?.length);
    const originRows = D.core.origins.map((o, i) => {
      const mine = [...scr].filter((si) => D.screens[si].origin === i).length;
      const base = all.filter((s) => s.origin === i).length;
      return { label: o, n: scr.size ? mine / scr.size : 0, base: all.length ? base / all.length : 0, text: `${A.pct(scr.size ? mine / scr.size : 0)}` };
    });
    const [vd, vv] = C.val ? C.val.split(':').map(Number) : [null, null];
    const shown = C.val ? ex.filter((x) => hasVal(x.r, vd, vv)) : ex;
    const dims = b.dims.map((d) => {
      const counts = D.core.attrCounts[`${b.i}/${d.j}`] || {};
      const rows = d.values.map((v, vi) => ({ label: v, n: counts[vi] || 0, act: 'cb-val', data: `data-v="${d.j}:${vi}"${C.val === `${d.j}:${vi}` ? ' aria-pressed="true"' : ''}`, dim: !counts[vi] }));
      const coded = Object.values(counts).reduce((x, y) => x + y, 0);
      return `<div class="dim"><h4>${esc(d.name)} <span class="faint">${d.many ? 'any of' : 'one of'} · ${A.n(coded)} coded</span></h4>${A.bars(rows, { cls: 'vals' })}</div>`;
    }).join('');
    box.innerHTML = `<div class="page entry">
      <header class="ehead"><span class="lv big" data-l="${b.level}"></span><div><h2>${esc(b.name)}</h2><p class="sub">${A.LEVELS[b.level]} · ${A.plural(b.regions, 'region')} on ${A.plural(b.screens, 'screen')}</p></div>${A.starBtn('entry', b.id, b.name)}</header>
      <p class="def">${esc(b.def)}</p>
      ${b.unit ? `<p class="unit"><span class="faint">Counted as</span> ${esc(b.unit)}</p>` : ''}
      <div class="ehealth">
        ${ag ? `<div class="hbox"><b>${A.pct(ag.share)}</b><span>of ${A.n(ag.n)} groups where any rater named it had all three agree; ${A.pct(ag.two / ag.n)} two of three; ${A.pct(ag.none / ag.n)} only one</span></div>` : ''}
        ${conf.length ? `<div class="hbox conf"><span class="faint small">Most often confused with</span>${conf.map((c) => { const o = c[0] === b.i ? c[1] : c[0]; return `<button class="chip" data-act="ag-pair" data-a="${c[0]}" data-b="${c[1]}"><span class="lv" data-l="${A.entryLevel(o)}"></span>${esc(A.entryName(o, -1))}<span class="cn">${c[2]}</span></button>`; }).join('')}</div>` : ''}
      </div>
      ${b.dims.length ? `<section class="sec"><header><h3>Attributes</h3><span class="sub">press a value to see only its examples</span></header><div class="dims">${dims}</div></section>` : ''}
      ${ex.length ? `<div class="two">
        <section class="sec"><header><h3>Usually inside</h3></header>${A.bars(ctx.inside)}</section>
        <section class="sec"><header><h3>Usually holds</h3></header>${ctx.holds.length ? A.bars(ctx.holds) : '<p class="faint small">Nothing; it is a leaf in every tree.</p>'}</section>
      </div>
      <section class="sec"><header><h3>Where its screens come from</h3><span class="sub">the mark is each origin’s share of all labelled screens</span></header>${A.bars(originRows, { max: 1, cls: 'share' })}</section>` : ''}
      <section class="sec ex"><header><h3>Examples <span class="faint">${A.n(shown.length)}</span></h3>
        ${C.val ? `<button class="chip" aria-pressed="true" data-act="cb-val" data-v="${C.val}">${esc(b.dims[vd]?.name)}: ${esc(b.dims[vd]?.values[vv])}<span class="x">${A.icon('x')}</span></button>` : ''}
        <span class="exby">${b.dims.length ? `<select class="field small" data-in="cb-by"><option value="">Not grouped</option>${b.dims.map((d) => `<option value="${d.j}"${C.by === String(d.j) ? ' selected' : ''}>By ${esc(d.name.toLowerCase())}</option>`).join('')}</select>` : ''}</span></header>
        <div class="exbody"></div>
      </section>
    </div>`;
    examplesInto(box.querySelector('.exbody'), b, shown);
  }
  function exTile(b, x, i) {
    const inB = basket.some((y) => y.s === x.s.i && y.k === x.k);
    return `<figure class="ex"${inB ? ' data-in=""' : ''}><button class="exo" data-act="cb-ex" data-s="${x.s.i}" data-k="${x.k}" data-n="${i}">${A.crop(x.s, x.r.slice(1, 5), 216, 150, { level: b.level })}</button>
      <figcaption><span class="t">${esc(A.screenName(x.s))}</span><button class="btn-icon sm" data-act="cb-basket" data-s="${x.s.i}" data-k="${x.k}" aria-pressed="${inB}" title="${inB ? 'Take out of the comparison' : 'Add to the comparison'}">${A.icon(inB ? 'x' : 'compare')}</button></figcaption></figure>`;
  }
  function examplesInto(el, b, shown) {
    if (!shown.length) { el.innerHTML = `<p class="empty">${b.regions ? 'No example has this value.' : 'No screen has a region with this entry yet.'}</p>`; return; }
    A.exList = shown;
    let html = '';
    if (C.by !== '') {
      const d = b.dims[+C.by];
      const groups = new Map();
      shown.forEach((x, i) => { const v = valOf(x.r, d.j); const key = v.length ? v.map((y) => d.values[y]).join(', ') : 'Not coded'; if (!groups.has(key)) groups.set(key, []); groups.get(key).push([x, i]); });
      for (const [g, xs] of [...groups].sort((p, q) => q[1].length - p[1].length)) {
        html += `<h4 class="exg">${esc(g)} <span class="faint">${xs.length}</span></h4><div class="crops">${xs.slice(0, 12).map(([x, i]) => exTile(b, x, i)).join('')}</div>`;
      }
    } else {
      html = `<div class="crops">${shown.slice(0, C.exn).map((x, i) => exTile(b, x, i)).join('')}</div>${shown.length > C.exn ? `<button class="btn more" data-act="cb-more">Show ${Math.min(48, shown.length - C.exn)} more of ${A.n(shown.length - C.exn)}</button>` : ''}`;
    }
    el.innerHTML = html;
    A.watch(el);
  }
  function paintBasket() {
    const box = root().querySelector('.basket');
    if (!basket.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    const items = basket.map((y) => { const s = D.screens[y.s]; const r = A.regions(y.s)[y.k]; return { s, r }; }).filter((x) => x.r);
    const keys = [];
    for (const { r } of items) for (const [k] of A.attrText(r)) if (!keys.includes(k)) keys.push(k);
    box.innerHTML = `<header><b>Comparing ${items.length}</b><span class="faint small">up to four regions</span><button class="btn quiet" data-act="cb-basket-clear">Clear</button></header>
      <div class="bk" style="--n:${items.length}">${items.map(({ s, r }) => `<div class="bki"><button data-act="cb-ex1" data-s="${s.i}" data-k="${r.k}">${A.crop(s, [r.x, r.y, r.w, r.h], 260, 170, { level: r.level })}</button><b>${esc(r.name)}</b><span class="faint small">${esc(A.screenName(s))}</span></div>`).join('')}</div>
      ${keys.length ? `<table class="bkt"><tbody>${keys.map((k) => `<tr><th>${esc(k)}</th>${items.map(({ r }) => { const v = A.attrText(r).find((a) => a[0] === k); return `<td>${v ? esc(v[1].join(', ')) : '<span class="faint">–</span>'}</td>`; }).join('')}</tr>`).join('')}</tbody></table>` : ''}`;
    A.fillCrops(box, 4);
  }

  // ---- presses
  const upd = (p) => { Object.assign(C, p); A.set(params()); };
  const params = () => ({ e: C.e || undefined, lv: C.lv !== 'all' ? C.lv : undefined, h: C.h || undefined, cq: C.cq || undefined, sort: C.sort !== 'screens' ? C.sort : undefined, val: C.val || undefined, by: C.by !== '' ? C.by : undefined });
  A.act['cb-lv'] = (el) => upd({ lv: el.dataset.k });
  A.act['cb-h'] = (el) => upd({ h: C.h === el.dataset.k ? '' : el.dataset.k });
  A.act['cb-open'] = (el) => upd({ e: el.dataset.e, val: '', by: '', exn: 24 });
  A.act['cb-val'] = (el) => upd({ val: C.val === el.dataset.v ? '' : el.dataset.v, exn: 24 });
  A.act['cb-more'] = () => { C.exn += 48; page(); };
  A.inp['cb-sort'] = (el) => upd({ sort: el.value });
  A.inp['cb-by'] = (el) => upd({ by: el.value });
  let t = 0;
  A.inp['cb-q'] = (el) => { clearTimeout(t); t = setTimeout(() => { C.cq = el.value; A.set(params()); }, 120); };
  A.act['cb-ex'] = (el) => {
    const items = (A.exList || []).map((x) => x.s.i);
    const uniq = [...new Set(items)];
    A.openFrom(`${D.byEntry.get(C.e)?.name} examples`, uniq, { id: D.screens[+el.dataset.s].id, k: el.dataset.k });
  };
  A.act['cb-ex1'] = (el) => A.go('screen', { id: D.screens[+el.dataset.s].id, k: el.dataset.k });
  function markBasket() {
    for (const f of root().querySelectorAll('figure.ex')) {
      const b = f.querySelector('[data-act="cb-basket"]');
      const on = basket.some((y) => y.s === +b.dataset.s && y.k === +b.dataset.k);
      f.toggleAttribute('data-in', on);
      b.setAttribute('aria-pressed', String(on));
      b.innerHTML = A.icon(on ? 'x' : 'compare');
    }
    paintBasket();
  }
  A.act['cb-basket'] = (el) => {
    const s = +el.dataset.s, k = +el.dataset.k;
    const at = basket.findIndex((y) => y.s === s && y.k === k);
    if (at >= 0) basket.splice(at, 1);
    else { basket.push({ s, k }); if (basket.length > 4) basket.shift(); }
    markBasket();
  };
  A.act['cb-basket-clear'] = () => { basket = []; markBasket(); };
  A.act['cb-q'] = (el) => {
    const b = D.byEntry.get(C.e);
    const o = +el.dataset.o;
    const q = el.dataset.rel === 'in' ? { e: o, deep: false, kids: [{ e: b.i, kids: [], deep: false }] } : { e: b.i, deep: false, kids: [{ e: o, kids: [], deep: false }] };
    A.go('trees', { t: 'find', q: A.qArr(q) });
  };

  let built = false;
  A.views.codebook = {
    remember: () => params(),
    show(st) {
      const prevE = C.e;
      C = { ...C, e: st.e || C.e || null, lv: st.lv || 'all', h: st.h || '', cq: st.cq || '', sort: st.sort || 'screens', val: st.val || '', by: st.by ?? '' };
      if (C.e !== prevE) C.exn = 24;
      if (!C.e) C.e = D.book.slice().sort((a, b) => b.screens - a.screens)[0]?.id;
      if (!built) {
        built = true;
        root().innerHTML = `<div class="split codebook"><aside class="pane rail cblist"><label class="fsearch">${A.icon('search')}<input class="field" data-in="cb-q" placeholder="Find an entry" value="${esc(C.cq)}"></label><div class="cbfilters"></div><ol class="cbrows"></ol></aside><section class="pane sheet cbpage"></section><aside class="basket" hidden></aside></div>`;
      }
      paintList();
      page();
      paintBasket();
      if (!D.labels || !D.trees || !D.agree) {
        Promise.all([A.ready.shapes, A.loadAgree()]).then(() => { if (A.state.v === 'codebook') { paintList(); page(); } }, () => {});
      }
    },
  };
  A.loadAgree = () => (D.agree ? Promise.resolve(D.agree) : A.get('agreement.json').then((x) => (D.agree = x)));
})();
