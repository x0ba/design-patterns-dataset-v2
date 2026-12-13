// Runs in Chromium. Keep the snapshot bounded and independent of the shorter
// role sequence used for duplicate detection and calibration examples.
module.exports = function snapshot() {
  const rows = [],
    ids = new Map()
  const compact = (value) => value.replace(/\s+/g, ' ').trim().slice(0, 80)
  const attributes = [
    'role',
    'type',
    'aria-label',
    'aria-checked',
    'aria-expanded',
    'aria-selected',
    'aria-pressed',
    'aria-current',
    'aria-disabled',
    'aria-haspopup',
    'placeholder',
    'alt',
    'title',
  ]
  let remaining = 31999 // Reserve one character for the outer array.
  for (const el of document.body.querySelectorAll('*')) {
    if (
      el.ownerSVGElement ||
      /^(script|style|template|noscript)$/.test(el.localName)
    )
      continue
    const rect = el.getBoundingClientRect()
    const box = [
      Math.max(0, rect.left),
      Math.max(0, rect.top),
      Math.min(innerWidth, rect.right),
      Math.min(innerHeight, rect.bottom),
    ].map(Math.round)
    if (
      box[2] <= box[0] ||
      box[3] <= box[1] ||
      !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
    )
      continue
    let parent = el.parentElement
    while (parent && !ids.has(parent)) parent = parent.parentElement
    const attrs = {}
    for (const key of attributes) {
      const value = el.getAttribute(key)
      if (value) attrs[key] = compact(value)
    }
    if (el.matches(':disabled')) attrs.disabled = true
    if (el.matches(':checked')) attrs.checked = true
    const text =
      el.isContentEditable || el.matches('textarea,select,svg')
        ? ''
        : compact(
            Array.from(el.childNodes)
              .filter((node) => node.nodeType === Node.TEXT_NODE)
              .map((node) => node.data)
              .join(' '),
          )
    const id = 'D' + rows.length
    const row = [id, ids.get(parent) ?? null, el.localName, box, text, attrs]
    remaining -= JSON.stringify(row).length + 1
    if (remaining < 0 || rows.length >= 400) break
    ids.set(el, id)
    rows.push(row)
  }
  return rows
}
