export type ThemePref = 'system' | 'light' | 'dark'

const KEY = 'virtomir.theme'
const media = window.matchMedia('(prefers-color-scheme: dark)')

function load(): ThemePref {
  try {
    const v = localStorage.getItem(KEY)
    if (v === 'light' || v === 'dark' || v === 'system') return v
  } catch {
    /* storage blocked */
  }
  return 'system'
}

class Theme {
  pref = $state<ThemePref>(load())
  #systemDark = $state(media.matches)
  resolved = $derived<'light' | 'dark'>(
    this.pref === 'system' ? (this.#systemDark ? 'dark' : 'light') : this.pref,
  )

  /** The logo of the theme on screen, also used as the tab icon. */
  logo = $derived(import.meta.env.BASE_URL + (this.resolved === 'dark' ? 'server-black.png' : 'server.png'))

  constructor() {
    media.addEventListener('change', (e) => (this.#systemDark = e.matches))
    $effect.root(() => {
      $effect(() => {
        document.documentElement.dataset.theme = this.resolved
        document.querySelector('link[rel="icon"]')?.setAttribute('href', this.logo)
      })
    })
  }

  set(pref: ThemePref) {
    this.pref = pref
    try {
      localStorage.setItem(KEY, pref)
    } catch {
      /* storage blocked */
    }
  }
}

export const theme = new Theme()
