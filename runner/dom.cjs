// Runs in Chromium. Keep the snapshot bounded and independent of the shorter
// role sequence used for duplicate detection and calibration examples.
module.exports = function snapshot({ elements = 1500, chars = 96000 } = {}) {
  const found = [],
    kept = new Set()
  const compact = (value) => value.replace(/\s+/g, ' ').trim().slice(0, 80)
  const attributes = [
    'role',
    'type',
    'aria-label',
    'aria-autocomplete',
    'aria-checked',
    'aria-expanded',
    'aria-selected',
    'aria-pressed',
    'aria-current',
    'aria-disabled',
    'aria-haspopup',
    'aria-modal',
    'placeholder',
    'alt',
    'title',
  ]
  const above = (el) => el.parentElement || el.getRootNode().host || null
  const visible = (el, checkOpacity = true) =>
    el.checkVisibility({ checkOpacity, checkVisibilityCSS: true })
  const bounds = (el) => {
    const rect = el.getBoundingClientRect()
    return [
      Math.max(0, rect.left),
      Math.max(0, rect.top),
      Math.min(innerWidth, rect.right),
      Math.min(innerHeight, rect.bottom),
    ].map(Math.round)
  }
  // Open shadow roots hold the real controls of many component libraries.
  function* walk(root) {
    for (const el of root.children) {
      if (/^(script|style|template|noscript)$/.test(el.localName)) continue
      yield el
      if (el.shadowRoot) yield* walk(el.shadowRoot)
      yield* walk(el)
    }
  }
  for (const el of walk(document.body)) {
    if (el.ownerSVGElement) continue
    let box = bounds(el)
    if (box[2] <= box[0] || box[3] <= box[1]) continue
    // Custom switches and radios often sit on a transparent or one-pixel
    // native input. Report its container so raters can find the drawn control.
    const choice = el.matches('input[type=checkbox],input[type=radio]')
    const small = () => box[2] - box[0] < 8 || box[3] - box[1] < 8
    let proxy = false
    if (choice && (small() || !visible(el))) {
      let parent = above(el)
      if (!parent || !visible(el, false) || !visible(parent)) continue
      proxy = true
      while (parent && small()) {
        box = bounds(parent)
        parent = above(parent)
      }
    } else if (!visible(el)) continue
    const attrs = {}
    for (const key of attributes) {
      const value = el.getAttribute(key)
      if (value) attrs[key] = compact(value)
    }
    if (el.isContentEditable && !above(el)?.isContentEditable)
      attrs.editable = true
    if (el.matches(':disabled')) attrs.disabled = true
    if (el.matches(':checked')) attrs.checked = true
    if (proxy) attrs.proxy = true
    const text =
      el.isContentEditable || el.matches('textarea,select,svg')
        ? ''
        : compact(
            Array.from(el.childNodes)
              .filter((node) => node.nodeType === Node.TEXT_NODE)
              .map((node) => node.data)
              .join(' '),
          )
    const plain =
      /^(div|span)$/.test(el.localName) && !text && !Object.keys(attrs).length
    const priority =
      attrs.role ||
      attrs.editable ||
      el.matches('a,button,input,select,textarea,summary')
        ? 0
        : plain
          ? 2
          : 1
    found.push({ el, priority, row: [el.localName, box, text, attrs] })
  }
  // When a page exceeds the limits, omit layout wrappers first and controls
  // last. Document order alone would drop dialogs and menus at the page end.
  let remaining = chars - 2
  for (const item of found.toSorted((a, b) => a.priority - b.priority)) {
    // Reserve space for the longest node and parent references.
    const size = JSON.stringify(['D9999', 'D9999', ...item.row]).length + 1
    if (kept.size >= elements || size > remaining) break
    remaining -= size
    kept.add(item)
  }
  const ids = new Map()
  return found
    .filter((item) => kept.has(item))
    .map(({ el, row }, i) => {
      let parent = above(el)
      while (parent && !ids.has(parent)) parent = above(parent)
      const id = 'D' + i
      ids.set(el, id)
      return [id, ids.get(parent) ?? null, ...row]
    })
}
