// Sidebar state: collapsed preference (remembered), phone drawer, and the resulting mode, which
// is mirrored on <html data-nav> so anything positioned next to the sidebar can follow it.
import { navMode } from './shell'

const KEY = 'virtomir.nav.collapsed'
const phone = window.matchMedia('(max-width: 640px)')
const tablet = window.matchMedia('(max-width: 900px)')

function load(): boolean {
  try {
    // Starts on the rail; it stays open only after being opened.
    return localStorage.getItem(KEY) !== '0'
  } catch {
    return true
  }
}

class Nav {
  #phone = $state(phone.matches)
  #tablet = $state(tablet.matches)
  #collapsed = $state(load())
  /** Tablets start on the rail and may open the full sidebar for a moment; not remembered. */
  #peek = $state(false)
  /** The phone drawer is showing. */
  open = $state(false)
  #pinned = $derived(this.#tablet ? this.#peek : !this.#collapsed)
  mode = $derived(navMode(this.#phone, !this.#pinned))

  constructor() {
    phone.addEventListener('change', (e) => {
      this.#phone = e.matches
      this.open = false
    })
    tablet.addEventListener('change', (e) => (this.#tablet = e.matches))
    $effect.root(() => {
      $effect(() => {
        document.documentElement.dataset.nav = this.mode
      })
    })
  }

  toggleCollapsed() {
    if (this.#tablet) {
      this.#peek = !this.#peek
      return
    }
    this.#collapsed = !this.#collapsed
    try {
      localStorage.setItem(KEY, this.#collapsed ? '1' : '0')
    } catch {
      /* private mode: the choice lasts until the page reloads */
    }
  }
}

export const nav = new Nav()
