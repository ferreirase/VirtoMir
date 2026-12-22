// The app shell's two decisions, kept free of the DOM: how the navigation is shown, and which
// content template each route uses (layout.css styles them through main[data-template]).
import type { Route } from './router.svelte'

export type NavMode = 'full' | 'rail' | 'drawer'

/** Phones get a drawer; wider screens show the full sidebar or the icon rail. */
export const navMode = (phone: boolean, collapsed: boolean): NavMode => (phone ? 'drawer' : collapsed ? 'rail' : 'full')

export type Template = 'dashboard' | 'list' | 'detail' | 'form' | 'settings' | 'full'

/** A new route does not compile until it has a template. */
export const TEMPLATES: Record<Route['name'], Template> = {
  overview: 'dashboard',
  insights: 'dashboard',
  cluster: 'dashboard',
  ceph: 'dashboard',
  machines: 'list',
  containers: 'list',
  hypervisors: 'list',
  profiles: 'list',
  storage: 'list',
  networks: 'list',
  backups: 'list',
  activity: 'list',
  reports: 'list',
  library: 'list',
  projects: 'list',
  k8s: 'list',
  baremetal: 'list',
  'not-found': 'list',
  machine: 'detail',
  container: 'detail',
  'hypervisor-machine': 'detail',
  alerts: 'detail',
  compliance: 'detail',
  sdn: 'detail',
  physnet: 'detail',
  catalog: 'detail',
  new: 'form',
  import: 'form',
  'vmware-import': 'form',
  'platform-import': 'form',
  setup: 'form',
  settings: 'settings',
  account: 'settings',
  hardware: 'settings',
  console: 'full',
}
