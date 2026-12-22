<script lang="ts">
  import { t } from '../i18n.svelte'
  import type { DomainState } from '../api'
  import StatusBadge from '../ui/StatusBadge.svelte'
  import type { Tone } from '../ui/level'

  let { state, progress }: { state: DomainState; progress?: string } = $props()

  const LOOK: Record<DomainState, { label: string; tone: Tone }> = $derived({
    running: { label: t('Running'), tone: 'ok' },
    blocked: { label: t('Running'), tone: 'ok' }, // blocked on I/O: still "on" to the user
    paused: { label: t('Paused'), tone: 'warn' },
    'shutting-down': { label: t('Shutting down'), tone: 'info' },
    shutoff: { label: t('Off'), tone: 'idle' },
    crashed: { label: t('Crashed'), tone: 'danger' },
    'pm-suspended': { label: t('Suspended'), tone: 'warn' },
    unknown: { label: t('Unknown'), tone: 'idle' },
  })
  let look = $derived(LOOK[state] ?? LOOK.unknown)
</script>

<StatusBadge tone={look.tone} busy={!!progress} pulse={look.tone === 'ok'} title={t('libvirt state: {state}', { state: state })}>
  {progress ?? look.label}
</StatusBadge>
