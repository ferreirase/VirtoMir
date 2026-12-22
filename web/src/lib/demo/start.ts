// Demo entry: installs the pretend API and shows the demo strip above the app (deep links
// from GitHub Pages' 404 page are restored before any module runs, in index.html).

import { mount } from 'svelte'
import DemoBanner from './DemoBanner.svelte'
import './install'

// Only on the published demo: under the dev server the strip gets in the way of testing the UI.
if (!import.meta.env.DEV) {
  const strip = document.createElement('div')
  document.body.prepend(strip)
  mount(DemoBanner, { target: strip })
}
