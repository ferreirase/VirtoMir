<script lang="ts" module>
  import type { HistoryRange } from '../api'
  export type Range = 'live' | HistoryRange
</script>

<script lang="ts">
  import { t } from '../i18n.svelte'
  import Tabs from '../ui/Tabs.svelte'
  let { value = $bindable(), live = true }: { value: Range; live?: boolean } = $props()
  const OPTIONS: { key: Range; label: string; title: string }[] = $derived([
    { key: 'live', label: t('Live'), title: t('Last minute, every second') },
    { key: '1h', label: '1h', title: t('Last hour (10 s steps)') },
    { key: '6h', label: '6h', title: t('Last 6 hours (10 s steps)') },
    { key: '24h', label: '24h', title: t('Last day (1 min steps)') },
    { key: '7d', label: '7d', title: t('Last week (10 min steps)') },
    { key: '30d', label: '30d', title: t('Last month (1 h steps)') },
  ])
</script>

<Tabs bind:value options={OPTIONS.filter((o) => live || o.key !== 'live')} label={t('Time range')} />
