/* Search everywhere, and the Overview.

   The palette (/ or Mod+K) finds screens by title, repository, route, topic
   or product; codebook entries; repeated subtrees; and proposals. Arrow keys
   move, Enter opens.

   The Overview answers the first questions about the dataset with figures,
   each of which opens the view that holds the detail: where the screens
   come from, which entries have regions and which have none, how much the
   three raters agree, and which subtrees repeat most. */
(() => {
  const A = (window.DPD = window.DPD || {});
  const esc = (s) => A.esc(s);
  const D = A.D;

  // ---------------------------------------------------------------- palette
  let pop = null, items = [], at = 0;
  const norm = (s) => String(s || '').toLowerCase();
  function ensure() {
    if (pop) return pop;
    pop = document.createElement('div');
    pop.className = 'palette';
    pop.setAttribute('popover', '');
    pop.setAttribute('data-marble-transient', '');
    pop.innerHTML = `<label class="pin">${A.icon('search')}<input data-in="palette" placeholder="Find a screen, entry, subtree or proposal" autocomplete="off" spellcheck="false"></label><div class="pres" role="listbox"></div><p class="pfoot"><kbd>↑</kbd><kbd>↓</kbd> move <kbd>↵</kbd> open <kbd>esc</kbd> close</p>`;
    document.body.append(pop);
    pop.addEventListener('toggle', (e) => { if (e.newState === 'closed') pop.querySelector('input').value = ''; });
    return pop;
  }
  function search(q) {
    q = norm(q).trim();
    const out = [];
    if (!D.core) return out;
    const words = q.split(/\s+/).filter(Boolean);
    const hit = (text) => words.every((w) => text.includes(w));
    if (!words.length) {
      for (const v of [['Overview', 'overview'], ['Screens', 'screens'], ['Codebook', 'codebook'], ['Trees', 'trees'], ['Agreement', 'agreement'], ['Proposals', 'proposals'], ['Marks', 'marks']])
        out.push({ g: 'Go to', t: v[0], run: () => A.go(v[1]) });
      return out;
    }
    if (/^\d+$/.test(q) && D.byId.has(+q)) {
      const s = D.byId.get(+q);
      out.push({ g: 'Screens', t: `Screen ${s.id}: ${A.screenName(s)}`, m: s.repo, run: () => A.openRef('screen', s.id) });
    }
    let n = 0;
    for (const b of D.book) {
      if (n >= 6) break;
      if (hit(norm(b.name + ' ' + b.id))) { n++; out.push({ g: 'Entries', t: b.name, m: `${A.LEVELS[b.level]} · ${A.plural(b.screens, 'screen')}`, l: b.level, run: () => A.openEntry(b.id) }); }
    }
    n = 0;
    for (const s of D.screens) {
      if (n >= 8) break;
      const text = norm(`${s.title} ${s.repo} ${s.route} ${s.topic} ${s.source ? s.source[1] + ' ' + s.source[2] : ''}`);
      if (hit(text)) { n++; out.push({ g: 'Screens', t: A.screenName(s), m: `${s.repo}${s.route && s.route !== '/' ? ' ' + s.route : ''}`, run: () => A.openRef('screen', s.id) }); }
    }
    if (D.trees) {
      n = 0;
      D.trees.rep.forEach((r, i) => {
        if (n < 5 && hit(norm(r[0]))) { n++; out.push({ g: 'Repeated subtrees', t: r[0], m: `${r[1]} times on ${r[2]} screens`, run: () => A.openRef('subtree', i) }); }
      });
    }
    if (D.props) {
      n = 0;
      for (const p of D.props) {
        if (n >= 5) break;
        if (hit(norm(p[1] + ' ' + p[2]))) { n++; out.push({ g: 'Proposals', t: p[1], m: `${p[3]} · ${A.plural(p[5], 'screen')}`, run: () => A.openRef('proposal', p[0]) }); }
      }
    }
    return out;
  }
  function paint() {
    const box = pop.querySelector('.pres');
    if (!items.length) { box.innerHTML = `<p class="pnone">Nothing matches. Try a repository, a product or an entry name.</p>`; return; }
    let g = null, html = '';
    items.forEach((it, i) => {
      if (it.g !== g) { g = it.g; html += `<h4>${esc(g)}</h4>`; }
      html += `<button class="pit" role="option" data-act="palette-pick" data-i="${i}"${i === at ? ' aria-selected="true"' : ''}>${it.l != null ? `<span class="lv" data-l="${it.l}"></span>` : ''}<span class="pt">${esc(it.t)}</span>${it.m ? `<span class="pm">${esc(it.m)}</span>` : ''}</button>`;
    });
    box.innerHTML = html;
    A.reveal(box, box.querySelector('[aria-selected]'));
  }
  A.palette = {
    open() {
      if (!D.core) return; // Don't request proposals before the data source is known.
      ensure();
      if (!pop.matches(':popover-open')) pop.showPopover();
      const input = pop.querySelector('input');
      input.focus();
      input.select();
      items = search(input.value); at = 0; paint();
      if (!D.props) A.get('proposals.json').then((x) => { D.props = x.groups; }, () => {});
    },
    isOpen: () => !!pop?.matches(':popover-open'),
    close() { pop?.hidePopover(); },
    key(e) {
      if (e.key === 'Escape') { e.preventDefault(); A.palette.close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); at = Math.min(items.length - 1, at + 1); paint(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); at = Math.max(0, at - 1); paint(); }
      else if (e.key === 'Enter') { e.preventDefault(); const it = items[at]; if (it) { A.palette.close(); it.run(); } }
    },
  };
  A.inp.palette = (el) => { items = search(el.value); at = 0; paint(); };
  A.act.palette = () => A.palette.open();
  A.act['palette-pick'] = (el) => { const it = items[+el.dataset.i]; A.palette.close(); it?.run(); };

  // ---------------------------------------------------------------- overview
  const root = () => document.querySelector('.v-overview .vbody');
  function stat(big, line, act, data = '') {
    return `<button data-act="${act}" ${data} class="stat"><b>${big}</b><span>${line}</span></button>`;
  }
  function draw() {
    const el = root();
    const S = D.screens;
    const exported = S.filter((s) => s.exported);
    const withRegions = exported.filter((s) => s.nl > 0);
    const t = D.core.totals;
    const unused = D.book.filter((b) => !b.regions);
    // where the screens come from: stored, exported, rated, with regions
    const origins = D.core.origins.map((name, o) => {
      const all = S.filter((s) => s.origin === o);
      const ex = all.filter((s) => s.exported);
      return { o, name, all: all.length, ex: ex.length, rated: ex.filter((s) => s.rated).length, regions: ex.filter((s) => s.nl > 0).length };
    });
    const maxO = Math.max(...origins.map((x) => x.all));
    const originRows = origins.map((x) => `<button class="orow" data-act="ov-origin" data-o="${x.o}">
      <span class="on">${esc(x.name)}</span>
      <span class="ost" style="--w:${((x.all / maxO) * 100).toFixed(1)}%">
        <i class="o-all" style="width:100%"></i><i class="o-ex" style="width:${((x.ex / x.all) * 100).toFixed(1)}%"></i><i class="o-rt" style="width:${((x.rated / x.all) * 100).toFixed(1)}%"></i><i class="o-rg" style="width:${((x.regions / x.all) * 100).toFixed(1)}%"></i>
      </span>
      <span class="onum">${A.n(x.all)}</span></button>`).join('');
    // agreement per screen
    const bins = Array.from({ length: 10 }, () => 0);
    let noA = 0;
    for (const s of exported) {
      if (s.alpha == null) { noA++; continue; }
      bins[Math.max(0, Math.min(9, Math.floor(s.alpha * 10)))]++;
    }
    const maxB = Math.max(...bins);
    const hist = bins.map((n, i) => `<button class="hb" data-act="ov-alpha" data-lo="${i / 10}" data-hi="${(i + 1) / 10}" title="${A.plural(n, 'screen')} with α from ${(i / 10).toFixed(1)} to ${((i + 1) / 10).toFixed(1)}"><i style="height:${((n / maxB) * 100).toFixed(1)}%"></i><span>${(i / 10).toFixed(1).replace(/^0/, '')}</span></button>`).join('');
    // entries by screens, per level
    const lvCol = (l) => {
      const rows = D.book.filter((b) => b.level === l).sort((a, b) => b.screens - a.screens);
      const top = rows.slice(0, 12);
      return `<div class="lvcol"><h4><span class="lv" data-l="${l}"></span>${A.LEVELS_PL[l]} <span class="faint">${rows.length}</span></h4>${A.bars(top.map((b) => ({ label: b.name, n: b.screens, l, act: 'open-entry', data: `data-e="${esc(b.id)}"` })), { max: Math.max(1, rows[0]?.screens || 1) })}
        <button class="btn quiet more" data-act="view" data-to="codebook">All ${rows.length} ${A.LEVELS_PL[l].toLowerCase()}</button></div>`;
    };
    el.innerHTML = `<div class="page overview">
      <h2>The dataset at a glance</h2>
      <p class="sub">Atlas Lab, copied ${esc(D.core.built.slice(0, 10))}. Every figure opens the screens or entries behind it.</p>
      <div class="stats">
        ${stat(A.n(S.length), `screens, ${A.n(exported.length)} of them in the export`, 'view', 'data-to="screens"')}
        ${stat(A.n(t.regions), `regions on ${A.n(withRegions.length)} screens`, 'view', 'data-to="screens"')}
        ${stat(A.n(D.book.length), `codebook entries, ${unused.length} with no regions`, 'view', 'data-to="codebook"')}
        ${stat('α ' + A.a2(D.core.alpha ?? 0.607), 'agreement between the three model raters', 'view', 'data-to="agreement"')}
      </div>
      <section class="sec"><header><h3>Where the screens come from</h3><span class="sub">bar length is screens stored; the darker the share, the further along</span></header>
        <div class="origins">${originRows}</div>
        <p class="legend"><span><i class="o-all"></i>Stored</span><span><i class="o-ex"></i>In the export</span><span><i class="o-rt"></i>Rated by three raters</span><span><i class="o-rg"></i>With agreed regions</span></p>
      </section>
      <div class="two">
        <section class="sec"><header><h3>Agreement per screen</h3><span class="sub">Krippendorff’s α over each screen’s region groups</span></header>
          <div class="hist">${hist}</div>
          <p class="sub small">${A.n(noA)} screens in the export have no α yet. Lower bars are where the raters disagreed most; open one to read its votes.</p>
        </section>
        <section class="sec rep-top"><header><h3>Subtrees that repeat most</h3><span class="sub">from the inferred screen trees</span></header>
          <div class="ov-reps"><p class="skel-line" style="width:60%"></p><p class="skel-line" style="width:45%"></p><p class="skel-line" style="width:52%"></p></div>
        </section>
      </div>
      <section class="sec"><header><h3>Entries by the screens they appear on</h3><span class="sub">the twelve most used at each level</span></header>
        <div class="lvcols">${[0, 1, 2].map(lvCol).join('')}</div>
        ${unused.length ? `<p class="sub small">No regions yet: ${unused.map((b) => `<a href="#" data-act="open-entry" data-e="${esc(b.id)}">${esc(b.name)}</a>`).join(', ')}.</p>` : ''}
      </section>
    </div>`;
    A.ready.trees.then(() => {
      const box = el.querySelector('.ov-reps');
      if (!box) return;
      box.innerHTML = D.trees.rep.slice(0, 8).map((r, i) => `<button class="ovrep" data-act="open-repeat" data-r="${i}"><span class="rt">${A.miniTree ? A.miniTree(A.q(r[3])) : esc(r[0])}</span><span class="rn">${r[1]}<span class="faint"> on ${r[2]}</span></span></button>`).join('') +
        `<button class="btn quiet more" data-act="view" data-to="trees">All ${D.trees.rep.length} repeated subtrees</button>`;
    }, () => {});
  }
  A.act.view = (el) => A.go(el.dataset.to);
  A.act['ov-origin'] = (el) => A.go('screens', { ...A.blank('screens'), from: [A.originKey(+el.dataset.o)] });
  A.act['ov-alpha'] = (el) => A.go('screens', { ...A.blank('screens'), 'alpha-from': el.dataset.lo, 'alpha-to': el.dataset.hi, order: 'least-agreement-first' });
  A.act['open-entry'] = (el) => A.openEntry(el.dataset.e);
  A.act['open-repeat'] = (el) => A.openRef('subtree', el.dataset.r);

  A.views.overview = {
    show() {
      const el = root();
      if (el.dataset.drawn) return;
      el.dataset.drawn = '1';
      draw();
    },
  };
})();
