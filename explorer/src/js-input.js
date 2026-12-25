/* What a person does, in one place.

   Controls that change a value of the page say so themselves (data-marble-do,
   data-marble-field) and need nothing here. What is left are presses on what
   the views draw from the data: each arrives here and is handed to the action
   its element names (data-act), and typed filters to their input (data-in).
   Views never listen for themselves, so there is one route into each change. */
(() => {
  const A = (window.DPD = window.DPD || {});
  const esc = (s) => A.esc(s);
  const list = () => document.querySelector('ol.marks');

  // ---- routing presses and typing
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = A.act[el.dataset.act];
    if (!fn) return;
    if (el.tagName === 'A') e.preventDefault();
    fn(el, e);
  });
  const typed = (e) => {
    const el = e.target.closest('[data-in]');
    if (el) A.inp[el.dataset.in]?.(el, e);
  };
  document.addEventListener('input', typed);
  document.addEventListener('change', (e) => { if (e.target.matches('select[data-in], input[type="checkbox"][data-in], input[type="range"][data-in]')) typed(e); });

  // ---- keys: / or Mod+K searches; Escape closes what is open, then goes back
  const typing = (t) => t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement || t?.isContentEditable;
  document.addEventListener('keydown', (e) => {
    const mod = e.metaKey || e.ctrlKey;
    if ((e.key === '/' && !typing(e.target) && !mod) || (mod && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      A.palette.open();
      return;
    }
    if (A.palette.isOpen()) { A.palette.key(e); return; }
    if (typing(e.target)) {
      if (e.key === 'Escape') e.target.blur();
      return;
    }
    if (mod || e.altKey) return;
    A.views[A.view()]?.key?.(e);
  });

  // Typing in a search field or dragging a slider changes the view as you go;
  // the runtime files the value itself when the field is left.
  let live = 0;
  document.addEventListener('input', (e) => {
    const el = e.target.closest('[data-live]');
    if (!el) return;
    clearTimeout(live);
    live = setTimeout(() => { const v = A.view(); if (A.part(v).contains(el)) A.put(v, { [el.dataset.marbleField]: el.value }); }, 140);
  });

  // ---- marks: a list of parts. The list saves, undoes and reorders itself;
  // a star adds one or takes it out.
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  A.findMark = (kind, ref) => list()?.querySelector(`li.mark[data-kind="${kind}"][data-ref="${CSS.escape(String(ref))}"]`) || null;
  A.isMarked = (kind, ref) => !!A.findMark(kind, ref);
  A.mark = (kind, ref, label) => {
    const have = A.findMark(kind, ref);
    if (have) { window.marbleRecords.do({ do: 'remove', record: have }); return false; }
    const first = list().querySelector(':scope > li.mark');
    const p = window.marbleRecords.do({ do: 'add', collection: 'marks', values: { kind, ref: String(ref), label, starred: today() }, before: first });
    return !p.refused;
  };
  // a star button: data-kind, data-ref, data-label
  A.act.star = (el) => { A.mark(el.dataset.kind, el.dataset.ref, el.dataset.label || ''); };
  A.starBtn = (kind, ref, label, word = true) => {
    const on = A.isMarked(kind, ref);
    return `<button class="${word ? 'btn quiet' : 'btn-icon'} star" data-act="star" data-kind="${kind}" data-ref="${esc(ref)}" data-label="${esc(label)}" aria-pressed="${on}" title="${on ? 'Remove the star' : 'Star it to keep it in Marks'}">${A.icon('star')}${word ? `<span class="w">${on ? 'Starred' : 'Star'}</span>` : ''}</button>`;
  };
  A.act['open-mark'] = (el) => {
    const li = el.closest('li.mark');
    if (li) A.openRef(li.dataset.kind, li.dataset.ref);
  };
  // ---- opening a thing by its reference, from marks and search
  A.openRef = (kind, ref) => {
    if (kind === 'screen') return A.go('screen', { screen: ref, region: null });
    if (kind === 'region') { const [screen, region] = String(ref).split(':'); return A.go('screen', { screen, region }); }
    if (kind === 'entry') return A.openEntry(ref);
    if (kind === 'subtree') return A.go('trees', { tab: 'repeats', repeat: ref });
    if (kind === 'search') return A.go('trees', { tab: 'find', query: ref, from: null });
    if (kind === 'proposal') return A.go('proposals', { proposal: ref });
    if (kind === 'comparison') { const [left, right] = String(ref).split('|'); return A.go('trees', { tab: 'compare', left, right }); }
  };
  A.openEntry = (entry) => A.go('codebook', { entry, value: null, 'group-by': null });

  // ---- the About sheet
  A.act.about = () => {
    const p = document.querySelector('.about');
    if (p?.togglePopover) p.togglePopover();
  };
  A.act['about-close'] = () => document.querySelector('.about')?.hidePopover?.();

})();
