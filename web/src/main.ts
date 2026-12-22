import { replaceTitles } from './lib/ui/tooltip'
// Geist (OFL) for the interface, Geist Mono (OFL) for numbers, addresses and logs. Served by
// virtomird itself: the content security policy allows no font CDN.
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import './tokens.css'
import './app.css'
import './lib/ui/controls.css'
import './layout.css'
import { mount } from 'svelte'
import App from './App.svelte'

// The online demo (npm run build:demo) answers the API in the browser; the real build drops
// this branch and the demo code entirely.
if (import.meta.env.VITE_DEMO === '1') await import('./lib/demo/start')

replaceTitles()

export default mount(App, { target: document.getElementById('app')! })
