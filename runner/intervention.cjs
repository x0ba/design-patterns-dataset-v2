// These probes run after the screenshot and never interact with a live site.
async function probe(page, request) {
  const out = await page.evaluate(({ price, box, card }) => {
    const rect = (el) => {
      const { left, top, right, bottom } = el.getBoundingClientRect()
      return [left, top, right, bottom].map(Math.round)
    }
    const visible = (el) =>
      el.getClientRects().length &&
      el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
    function selector(el) {
      let path = '',
        node = el
      while (node && node !== document.documentElement) {
        const siblings = [...node.parentElement.children].filter(
          (a) => a.localName === node.localName,
        )
        path =
          node.localName +
          (siblings.length > 1
            ? ':nth-of-type(' + (siblings.indexOf(node) + 1) + ')'
            : '') +
          (path ? ' > ' + path : '')
        if (
          node.id &&
          document.querySelectorAll('#' + CSS.escape(node.id)).length === 1
        ) {
          path =
            '#' +
            CSS.escape(node.id) +
            path.slice(
              path.indexOf(' > ') < 0 ? path.length : path.indexOf(' > '),
            )
          break
        }
        node = node.parentElement
      }

      return path
    }
    const controls = Array.from(document.querySelectorAll('input,textarea'))
      .map((el, i) => {
        if (
          !visible(el) ||
          !el.matches(
            'textarea,input:not([type]),input:is([type=text],[type=email],[type=search],[type=number],[type=password],[type=url],[type=tel])',
          )
        )
          return
        const [x, y, r, b] = rect(el)
        const overlap =
          Math.max(0, Math.min(r, box[2]) - Math.max(x, box[0])) *
          Math.max(0, Math.min(b, box[3]) - Math.max(y, box[1]))
        if (!overlap) return
        const css = getComputedStyle(el)
        // A component may draw its frame around an input and a clear button.
        // Only count a wrapper that matches the selected region itself.
        const framed = (style) =>
          (parseFloat(style.outlineWidth) > 0 &&
            style.outlineStyle !== 'auto' &&
            style.outlineColor !== 'rgba(0, 0, 0, 0)') ||
          ['Top', 'Right', 'Bottom', 'Left'].every(
            (side) =>
              parseFloat(style['border' + side + 'Width']) > 0 &&
              style['border' + side + 'Color'] !== 'rgba(0, 0, 0, 0)',
          )
        const parent = el.parentElement
        const outlined =
          framed(css) ||
          (rect(parent).every((v, i) => Math.abs(v - box[i]) <= 4) &&
            parent.querySelectorAll('input,textarea').length === 1 &&
            framed(getComputedStyle(parent)))
        const path = selector(el)
        return {
          i,
          path,
          overlap,
          box: [x, y, r, b],
          type: el.type,
          placeholder: el.placeholder,
          name: el.name,
          disabled: el.disabled || el.readOnly,
          outlined,
          borders: ['Top', 'Right', 'Bottom', 'Left'].map((side) =>
            parseFloat(css['border' + side + 'Width']),
          ),
          background: css.backgroundColor,
        }
      })
      .filter(Boolean)
      .sort((a, b) => b.overlap - a.overlap)
    const result = {
      text: document.body.innerText.slice(0, 50000),
      field: controls[0],
      fields: controls.length,
    }
    if (card) {
      const matches = Array.from(
        document.querySelectorAll('div,section,article,a,li,aside'),
      ).filter(
        (el) =>
          visible(el) &&
          rect(el).every(
            (v, i) =>
              Math.abs(Math.max(0, Math.min(i % 2 ? 800 : 1280, v)) - box[i]) <=
              4,
          ),
      )
      if (matches.length === 1) {
        const el = matches[0],
          css = getComputedStyle(el)
        result.card = {
          path: selector(el),
          shadow: css.boxShadow,
          border: css.borderTopColor,
          width: parseFloat(css.borderTopWidth),
          background: css.backgroundColor,
        }
      }
    }
    if (price) {
      const root =
        document.querySelector('.react-pricing-table') ||
        document.querySelector('table')
      if (root) {
        const table = root.matches('table') ? root : root.querySelector('table')
        const heads = Array.from(
          root.querySelectorAll(table ? 'thead th' : '.price > li:first-child'),
        ).filter((el) => visible(el) && el.innerText.trim())
        const rows = Array.from(root.querySelectorAll('tbody tr'))
        result.plans = heads.map((el, i) => {
          const cells = table
            ? rows
                .map((row) => row.cells[row.cells.length - heads.length + i])
                .filter(Boolean)
            : Array.from(el.parentElement.querySelectorAll('li')).slice(1)
          return {
            title: el.innerText,
            background: getComputedStyle(el).backgroundColor,
            details: cells.map((cell) => [
              cell.innerText.trim(),
              [cell, ...cell.querySelectorAll('*')].some((c) =>
                getComputedStyle(c).textDecorationLine.includes('line-through'),
              ),
            ]),
          }
        })
        result.layout =
          table && rows.length && heads.length
            ? 'Comparison table'
            : heads.length && new Set(heads.map((el) => rect(el)[1])).size === 1
              ? 'Tier cards side by side'
              : null
        result.box = rect(root)
      }
    }
    return result
  }, request)
  if (request.price) {
    out.clicks = []
    const actions = page.locator('button:visible')
    for (let i = 0; i < Math.min(8, await actions.count()); i++) {
      let dialog = null
      const receive = (d) => {
        dialog = d.message()
      }
      page.on('dialog', receive)
      try {
        const control = actions.nth(i),
          text = await control.innerText({ timeout: 1000 })
        await control.click({ timeout: 1800 })
        await page.waitForTimeout(60)
        out.clicks.push({ text, dialog })
      } catch {
        out.clicks.push({ error: 'Click failed' })
      } finally {
        page.off('dialog', receive)
      }
    }
  }
  if (request.field && out.field && !out.field.disabled) {
    const control = page.locator('input,textarea').nth(out.field.i)
    try {
      const value = out.field.type === 'number' ? '7' : 'atlas-test'
      await control.fill(value, { timeout: 1500 })
      out.typed = (await control.inputValue({ timeout: 1000 })) === value
    } catch {
      out.typed = false
    }
  }
  return out
}

async function interact(page) {
  const lines = require('node:readline').createInterface({
    input: process.stdin,
  })
  let dialog
  page.on('dialog', (d) => {
    dialog = d.message()
  })
  async function send() {
    await page.waitForTimeout(120)
    const image = await page.screenshot({
      type: 'jpeg',
      quality: 85,
      timeout: 4000,
    })
    console.log(JSON.stringify({ image: image.toString('base64'), dialog }))
    dialog = null
  }
  await send()
  for await (const line of lines) {
    const { x, y, key, text, scroll } = JSON.parse(line)
    if (key) await page.keyboard.press(key)
    else if (text) await page.keyboard.insertText(text)
    else if (scroll) await page.mouse.wheel(0, scroll)
    else await page.mouse.click(x, y)
    await send()
  }
}
module.exports = { probe, interact }
