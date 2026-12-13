// Poll across page navigations. A persistent socket must not prevent readiness.
module.exports = async function ready(page, deadline) {
  let previous,
    stable = 0
  while (Date.now() < deadline) {
    await page.waitForTimeout(300)
    const state = await page
      .evaluate(() => {
        if (
          document.querySelector(
            'vite-error-overlay, nextjs-portal [data-nextjs-dialog-overlay]',
          )
        )
          return 'error'
        const text = document.body?.innerText.trim() || ''
        const visible = (el) =>
          el.checkVisibility({
            checkOpacity: true,
            checkVisibilityCSS: true,
          }) && el.offsetWidth + el.offsetHeight > 0
        if (
          document.readyState !== 'complete' ||
          document.fonts.status === 'loading' ||
          (text.length < 60 &&
            /^(loading|just a moment|connecting|initializing)/i.test(text)) ||
          [
            ...document.querySelectorAll('[aria-busy=true],[role=progressbar]'),
          ].some(visible)
        )
          return null
        const controls = [
          ...document.querySelectorAll(
            'input,button,a,textarea,canvas,svg,video,[contenteditable],h1,h2,main,form,ul,ol,[role]',
          ),
        ].filter(
          (el) =>
            el.getClientRects().length &&
            el.checkVisibility({
              checkOpacity: true,
              checkVisibilityCSS: true,
            }),
        )
        if (
          !controls.length ||
          (!text &&
            !controls.some((el) =>
              el.matches(
                'input,textarea,button,canvas,svg,video,[contenteditable]',
              ),
            ))
        )
          return null
        return JSON.stringify([
          text.slice(0, 500),
          controls.length,
          controls.slice(0, 20).map((el) => {
            const { x, y, width, height } = el.getBoundingClientRect()
            return [x, y, width, height].map(Math.round)
          }),
        ])
      })
      .catch(() => null)
    if (state === 'error') return
    stable = state && state === previous ? stable + 1 : 0
    if (stable >= 3) return
    previous = state
  }
}
