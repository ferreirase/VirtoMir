// use:tooltip={'text'} on any focusable element. The tip is a popover, so tables and dialogs
// cannot clip it. It replaces `title`: do not set both.
import { place } from './level'

let ids = 0

export function tooltip(node: HTMLElement, text: string | undefined) {
  const id = `tip-${++ids}`
  let tip: HTMLElement | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  function hide() {
    clearTimeout(timer)
    tip?.remove()
    tip = undefined
    node.removeAttribute('aria-describedby')
    removeEventListener('scroll', hide, true)
  }
  function show() {
    hide()
    if (!text) return
    tip = document.createElement('div')
    tip.id = id
    tip.className = 'ui-tooltip'
    tip.role = 'tooltip'
    tip.popover = 'manual'
    tip.textContent = text
    document.body.append(tip)
    tip.showPopover()
    const at = place(node.getBoundingClientRect(), tip.getBoundingClientRect(), document.documentElement.clientWidth)
    tip.style.top = `${at.top}px`
    tip.style.left = `${at.left}px`
    node.setAttribute('aria-describedby', id)
    addEventListener('scroll', hide, true)
  }
  const enter = () => (timer = setTimeout(show, 80))
  const key = (e: KeyboardEvent) => e.key === 'Escape' && hide()

  const events: [string, EventListener][] = [
    ['mouseenter', enter],
    ['mouseleave', hide],
    ['focusin', show],
    ['focusout', hide],
    ['click', hide],
    ['keydown', key as EventListener],
  ]
  for (const [name, fn] of events) node.addEventListener(name, fn)

  return {
    update(next: string | undefined) {
      text = next
      if (tip) show()
    },
    destroy() {
      hide()
      for (const [name, fn] of events) node.removeEventListener(name, fn)
    },
  }
}
