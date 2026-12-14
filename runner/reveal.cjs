// Only exercise explicit demo controls in the offline browser. Never follow
// an arbitrary selector from the project or the setup model, or confirm an action.
const triggers = new Map([
  [
    'toast',
    /^(?:show|open|trigger|launch) (?:a |the )?(?:toast|snackbar|notification)(?: demo)?$/i,
  ],
  ['popover', /^(?:show|open|toggle) (?:a |the )?popover$/i],
  ['bottom-sheet', /^(?:show|open|toggle) (?:a |the )?(?:bottom )?sheet$/i],
  [
    'confirmation',
    /^(?:show|open|trigger) (?:a |the )?confirm(?:ation)? (?:dialog|modal)$/i,
  ],
  ['modal-dialog', /^(?:show|open|launch) (?:a |the )?(?:dialog|modal)$/i],
  [
    'command-palette',
    /^(?:(?:show|open|toggle) )?(?:the )?command (?:menu|palette)$/i,
  ],
  ['tooltip', /^hover (?:over )?(?:me|here|for (?:a )?tooltip)$/i],
])

module.exports = async function reveal(page, focus) {
  const name = triggers.get(focus)
  if (
    !name ||
    (await page
      .locator('dialog[open], [role=dialog]:visible, :popover-open')
      .count())
  )
    return
  const button = page.getByRole('button', { name }).first()
  let action
  if (await button.count()) {
    const label = await button.evaluate(
      (el) => {
        if (el.form || el.closest('form, a, [aria-expanded=true]')) return
        return (el.getAttribute('aria-label') || el.innerText || '').trim()
      },
      undefined,
      { timeout: 1000 },
    )
    if (!name.test(label)) return
    const method = focus === 'tooltip' ? 'hover' : 'click'
    await button[method]({ timeout: 1000 })
    action = { method, label }
  } else if (focus === 'command-palette') {
    await page.keyboard.press('Control+k')
    action = { method: 'shortcut', key: 'Control+k' }
  } else return
  await page.waitForTimeout(350)
  return action
}
