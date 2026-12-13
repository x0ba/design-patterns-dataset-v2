// Poll across page navigations. A persistent socket must not prevent readiness.
module.exports = async function ready(
  page,
  deadline,
  buildDeadline = deadline,
) {
  let previous,
    stable = 0
  const initialDeadline = deadline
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
        // Some stylesheets leave the whole document transparent when the
        // entrance animation is disabled by the reduced-motion media query.
        if (
          text &&
          document.readyState === 'complete' &&
          matchMedia('(prefers-reduced-motion: reduce)').matches &&
          getComputedStyle(document.body).opacity === '0' &&
          !document.body.getAnimations().length
        )
          return 'transparent'
        const visible = (el) =>
          el.checkVisibility({
            checkOpacity: true,
            checkVisibilityCSS: true,
          }) && el.offsetWidth + el.offsetHeight > 0
        if (
          text.length < 60 &&
          /^(loading|just a moment|connecting|initializing)/i.test(text)
        )
          return 'loading'
        if (
          document.readyState !== 'complete' ||
          document.fonts.status === 'loading' ||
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
    if (state === 'loading') {
      // A dev server may listen well before its first compilation finishes.
      deadline = Math.min(buildDeadline, initialDeadline + 30000)
      stable = 0
      continue
    }
    if (state === 'transparent') {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      continue
    }
    stable = state && state === previous ? stable + 1 : 0
    if (stable >= 3) return
    previous = state
  }
}
