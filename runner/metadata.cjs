// Runs in Chromium. Node samples and crawl links have independent limits.
module.exports = function metadata(dynamic) {
  const nodeLimit = 100,
    linkLimit = 20,
    nodes = [],
    links = []
  const selector =
    'button,input,textarea,select,a,summary,[role],[tabindex],canvas,svg,img,video,nav,header,aside,main,form,ul,ol,h1,h2,label,[contenteditable],[onclick]'
  // Walk lazily so a long page doesn't have to match the entire selector.
  const walker = document.createTreeWalker(document, NodeFilter.SHOW_ELEMENT)
  while (nodes.length < nodeLimit || links.length < linkLimit) {
    const el = walker.nextNode()
    if (!el) break
    const needNode = nodes.length < nodeLimit
    if (needNode) {
      // A form control named "matches" can shadow the method on its form.
      if (!Element.prototype.matches.call(el, selector)) continue
    } else if (el.tagName !== 'A') continue
    if (
      el.closest(
        'nextjs-portal,#__vue-devtools-container__,#nuxt-devtools-container',
      )
    )
      continue
    const { x, y, right, bottom, width, height } = el.getBoundingClientRect()
    if (
      width < 5 ||
      height < 5 ||
      x >= 1280 ||
      y >= 800 ||
      right <= 0 ||
      bottom <= 0 ||
      !el.checkVisibility({
        checkOpacity: true,
        checkVisibilityCSS: true,
      })
    )
      continue
    if (
      links.length < linkLimit &&
      el.tagName === 'A' &&
      el.origin === location.origin &&
      (dynamic || /\.html?$|\/$/.test(el.pathname)) &&
      !el.download
    )
      links.push(el.pathname + el.hash)
    if (!needNode) continue
    nodes.push([
      el.getAttribute('role') ||
        (el.isContentEditable ? 'textbox' : el.localName),
      (el.ariaLabel || el.placeholder || el.alt || el.innerText || '')
        .trim()
        .slice(0, 35),
      ...[
        Math.max(0, x),
        Math.max(0, y),
        Math.min(1280, right),
        Math.min(800, bottom),
      ].map(Math.round),
    ])
  }
  return {
    nodes,
    links,
    title: document.title.slice(0, 120),
    text: document.body.innerText.trim().slice(0, 500),
  }
}
