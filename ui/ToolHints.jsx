import { useEffect, useRef } from 'react'

// One hint for all toolbars. The top layer keeps it outside scroll clipping,
// including when the toolbar is in a modal. Buttons supply their own names.
export default function ToolHints() {
  const ref = useRef(null)
  useEffect(() => {
    const hint = ref.current
    if (!hint.showPopover) return
    const mouse = matchMedia('(hover: hover) and (pointer: fine)')
    let timer,
      anchor,
      last = -Infinity
    function hide() {
      if (!anchor) return
      clearTimeout(timer)
      anchor = null
      if (hint.matches(':popover-open')) {
        last = performance.now()
        hint.hidePopover()
      }
    }
    function enter(e) {
      const button = e.target.closest?.('[data-tool]')
      if (!button || button === anchor) return
      const keyboard = e.type === 'focusin'
      if (
        keyboard
          ? !button.matches(':focus-visible')
          : !mouse.matches || e.pointerType === 'touch'
      )
        return
      hide()
      if (button.innerText.trim() === button.ariaLabel) return
      // Native dialogs focus their close control as soon as they open.
      if (keyboard && button.closest('dialog') && button.ariaLabel === 'Close')
        return
      anchor = button
      function show() {
        if (!button.isConnected) return
        const rect = button.getBoundingClientRect()
        hint.textContent = button.getAttribute('aria-label')
        hint.showPopover()
        const x = rect.left + (rect.width - hint.offsetWidth) / 2
        const above = rect.top - hint.offsetHeight - 6
        hint.style.left =
          Math.max(6, Math.min(x, innerWidth - hint.offsetWidth - 6)) + 'px'
        hint.style.top = (above > 6 ? above : rect.bottom + 6) + 'px'
      }
      if (keyboard || performance.now() - last < 300) show()
      else timer = setTimeout(show, 400)
    }
    function leave(e) {
      if (
        anchor?.contains(e.target) &&
        !(e.relatedTarget instanceof Node && anchor.contains(e.relatedTarget))
      )
        hide()
    }
    const events = {
      pointerover: enter,
      focusin: enter,
      pointerout: leave,
      focusout: leave,
      pointerdown: hide,
      // Dismiss the hint without consuming Escape or other editor shortcuts.
      keydown: hide,
      scroll: hide,
      resize: hide,
      hashchange: hide,
    }
    for (const [type, handler] of Object.entries(events))
      window.addEventListener(type, handler, true)
    return () => {
      hide()
      for (const [type, handler] of Object.entries(events))
        window.removeEventListener(type, handler, true)
    }
  }, [])
  return (
    <div className="toolHint" popover="manual" aria-hidden="true" ref={ref} />
  )
}
