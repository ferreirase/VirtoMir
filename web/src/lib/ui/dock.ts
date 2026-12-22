// use:dock on a wrapper with one child: once the wrapper has scrolled fully under the top bar,
// the child drops in as a fixed strip. It goes back when its own place is reached again, where
// both positions coincide, so the way back has no jump.
export function dock(node: HTMLElement) {
  const box = node.firstElementChild as HTMLElement

  function update() {
    const style = getComputedStyle(document.documentElement)
    const top = parseFloat(style.getPropertyValue('--topbar-h'))
    const gap = parseFloat(style.getPropertyValue('--grid-gap'))
    const at = node.getBoundingClientRect()
    const on = box.classList.contains('docked')
    // A tall box (a phone, every sensor open) would cover the page: it just scrolls away.
    const fits = at.height > 0 && at.height < innerHeight / 3
    const want = fits && (on ? at.top < top + gap : at.bottom <= top)
    if (want) {
      // Hold the place open before the child leaves the flow.
      node.style.height = `${at.height}px`
      box.style.setProperty('--dock-x', `${at.left}px`)
      box.style.setProperty('--dock-w', `${at.width}px`)
    } else {
      node.style.height = ''
    }
    box.classList.toggle('docked', want)
  }

  // The sidebar opening changes the width without a window resize.
  const sized = new ResizeObserver(update)
  sized.observe(node)
  addEventListener('scroll', update, { passive: true })
  addEventListener('resize', update)
  return {
    destroy() {
      sized.disconnect()
      removeEventListener('scroll', update)
      removeEventListener('resize', update)
    },
  }
}
