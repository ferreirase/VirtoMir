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
    // Inside an open dialog the rest of the page is inert, so the tip goes in with it.
    ;(node.closest('dialog') ?? document.body).append(tip)
    tip.showPopover()
    const on = node.getBoundingClientRect()
    const box = tip.getBoundingClientRect()
    // In the sidebar the tip goes beside the control, so it never covers the next icon.
    const at = node.closest('aside.rail, aside.full, aside.drawer')
      ? { top: on.top + (on.height - box.height) / 2, left: on.right + 8 }
      : place(on, box, document.documentElement.clientWidth)
    tip.style.top = `${at.top}px`
    tip.style.left = `${at.left}px`
    node.setAttribute('aria-describedby', id)
    addEventListener('scroll', hide, true)
  }
  // One pending tip at a time: a timer left behind would show a tip that nothing removes.
  const enter = () => {
    clearTimeout(timer)
    timer = setTimeout(show, 80)
  }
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

// Every plain `title` in the app shows as this tooltip instead of the browser's box. While the
// pointer or the focus is on an element its title is set aside, and put back on the way out.
export function replaceTitles() {
  let on: Element | undefined
  let tip: ReturnType<typeof tooltip> | undefined
  let stash: [Element, string][] = []

  function leave() {
    tip?.destroy()
    for (const [el, title] of stash) if (!el.hasAttribute('title')) el.setAttribute('title', title)
    for (const [el] of stash) if (el.hasAttribute('data-named')) (el.removeAttribute('aria-label'), el.removeAttribute('data-named'))
    on = tip = undefined
    stash = []
  }
  function enter(e: Event) {
    const target = e.target as Element
    const node = target.closest<HTMLElement>('[title]:not(iframe)')
    // Still inside the same element, with no nearer title.
    if (on?.contains(target) && (!node || !on.contains(node))) return
    leave()
    const text = node?.getAttribute('title')
    if (!node || !text) return
    on = node
    // Ancestors too, or the browser would show theirs.
    for (let el: Element | null = node; el; el = el.parentElement?.closest('[title]') ?? null) {
      stash.push([el, el.getAttribute('title') ?? ''])
      el.removeAttribute('title')
    }
    // The title was an icon button's only name.
    if (!node.hasAttribute('aria-label') && !node.textContent?.trim()) {
      node.setAttribute('aria-label', text)
      node.setAttribute('data-named', '')
    }
    tip = tooltip(node, text)
    node.dispatchEvent(new Event(e.type === 'focusin' ? 'focusin' : 'mouseenter'))
  }
  addEventListener('pointerover', enter)
  addEventListener('focusin', enter)
  addEventListener('focusout', leave)
  document.documentElement.addEventListener('pointerleave', leave)
  addEventListener('click', () => tip && on && !on.isConnected && leave())
}
