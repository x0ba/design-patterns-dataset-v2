/* What a person does, in one place.

   Every press on the page arrives here and is handed to the action its
   element names (data-act), every typed filter to its input (data-in). Views
   never listen for themselves, so there is one route into each change.

   Almost all of it is navigation, which is page state and never filed. The
   exception is marks: a star on a screen, region, entry, subtree or query,
   with an optional note. Marks are the document's own content, one <li> each
   in the Marks list, so starring files an insert op and un-starring a remove,
   each recorded with its inverse so Mod+Z brings it back. */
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
    A.views[A.state.v]?.key?.(e);
  });

  // ---- marks
  const today = () => new Date().toISOString().slice(0, 10);
  A.findMark = (kind, ref) => list()?.querySelector(`li.mark[data-kind="${kind}"][data-ref="${CSS.escape(String(ref))}"]`) || null;
  A.isMarked = (kind, ref) => !!A.findMark(kind, ref);
  A.mark = (kind, ref, label) => {
    const m = window.marble;
    const ol = list();
    if (!ol) return false;
    const have = A.findMark(kind, ref);
    if (have) {
      const id = m?.id(have);
      if (!m || !id) { have.remove(); return false; }
      const op = { type: 'remove', id };
      const undo = m.invert(op);
      m.apply(op);
      m.op(op);
      if (undo) m.record({ redo: [op], undo: [undo] });
      A.paintMarks();
      return false;
    }
    if (!m) return false;
    const id = m.newId(), nid = m.newId();
    const first = [...ol.children].find((c) => m.id(c));
    const op = {
      type: 'insert', parentId: m.id(ol), beforeId: first ? m.id(first) : null,
      html: `<li class="mark" data-marble-id="${id}" data-kind="${esc(kind)}" data-ref="${esc(ref)}" data-label="${esc(label)}" data-t="${today()}"><p class="mk-note" data-marble-id="${nid}" data-marble-editable="write"></p></li>`,
    };
    m.apply(op);
    m.op(op);
    m.record({ redo: [op], undo: [{ type: 'remove', id }] });
    A.paintMarks();
    return true;
  };
  // a star button: data-kind, data-ref, data-label
  A.act.star = (el) => {
    const on = A.mark(el.dataset.kind, el.dataset.ref, el.dataset.label || '');
    el.setAttribute('aria-pressed', String(on));
    const w = el.querySelector('.w');
    if (w) w.textContent = on ? 'Starred' : 'Star';
  };
  A.starBtn = (kind, ref, label, word = true) => {
    const on = A.isMarked(kind, ref);
    return `<button class="${word ? 'btn quiet' : 'btn-icon'} star" data-act="star" data-kind="${kind}" data-ref="${esc(ref)}" data-label="${esc(label)}" aria-pressed="${on}" title="${on ? 'Remove the star' : 'Star it to keep it in Marks'}">${A.icon('star')}${word ? `<span class="w">${on ? 'Starred' : 'Star'}</span>` : ''}</button>`;
  };
  A.act['unmark'] = (el) => {
    const li = el.closest('li.mark');
    if (li) A.mark(li.dataset.kind, li.dataset.ref, li.dataset.label);
  };
  A.act['open-mark'] = (el) => {
    const li = el.closest('li.mark');
    if (!li) return;
    A.openRef(li.dataset.kind, li.dataset.ref);
  };
  // after any change to the marks list: refresh stars and the Marks view
  A.paintMarks = () => {
    for (const b of document.querySelectorAll('button.star[data-kind]')) {
      const on = A.isMarked(b.dataset.kind, b.dataset.ref);
      b.setAttribute('aria-pressed', String(on));
      const w = b.querySelector('.w');
      if (w) w.textContent = on ? 'Starred' : 'Star';
    }
    A.views.marks?.decorate?.();
  };

  // ---- opening a thing by its reference, from marks and search
  A.openRef = (kind, ref) => {
    if (kind === 'screen') return A.go('screen', { id: ref });
    if (kind === 'region') { const [id, k] = String(ref).split(':'); return A.go('screen', { id, k }); }
    if (kind === 'entry') return A.go('codebook', { e: ref });
    if (kind === 'repeat') return A.go('trees', { t: 'repeats', r: ref });
    if (kind === 'query') return A.go('trees', { t: 'find', q: ref });
    if (kind === 'proposal') return A.go('proposals', { p: ref });
    if (kind === 'pair') { const [a, b] = String(ref).split('|'); return A.go('trees', { t: 'compare', a, b }); }
  };

  // ---- the About sheet
  A.act.about = () => {
    const p = document.querySelector('.about');
    if (p?.togglePopover) p.togglePopover();
  };
  A.act['about-close'] = () => document.querySelector('.about')?.hidePopover?.();

  // the carrier re-registers inserted marks (another tab, an undo)
  const hook = (m) => m.register(() => { if (A.D?.core) A.paintMarks(); });
  if (window.marble) hook(window.marble);
  else addEventListener('marble:ready', (e) => hook(e.detail), { once: true });
})();
