<script lang="ts">
  import { t } from '../i18n.svelte'
  import { session } from '../session.svelte'
  import Copy from '@lucide/svelte/icons/copy'
  import Download from '@lucide/svelte/icons/download'
  import RefreshCw from '@lucide/svelte/icons/refresh-cw'
  import Pencil from '@lucide/svelte/icons/pencil'
  import XmlEditor from './XmlEditor.svelte'
  import { api, errorText } from '../api'
  import { copy } from '../machine'
  import { highlightXML } from '../xml'

  interface Props {
    uuid: string
    name: string
    /** Running machines have a live config and a (possibly different) next-boot config. */
    active: boolean
    persistent: boolean
    /** Changes when the machine changes state, so the XML is refetched. */
    version: string
    /** Called after the definition was saved. */
    onsaved?: () => void
  }
  let { uuid, name, active, persistent, version, onsaved }: Props = $props()

  let editing = $state(false)

  let which = $state<'live' | 'next'>('live')
  let xml = $state<string | null>(null)
  let error = $state<string | null>(null)
  let loading = $state(false)

  let inactive = $derived(which === 'next' && active)

  async function load() {
    loading = true
    error = null
    try {
      xml = await api.domainXML(uuid, inactive)
    } catch (e) {
      error = errorText(e)
    } finally {
      loading = false
    }
  }

  $effect(() => {
    void version
    void inactive
    void load()
  })

  let lines = $derived(xml ? highlightXML(xml) : [])

  function download() {
    if (!xml) return
    const url = URL.createObjectURL(new Blob([xml], { type: 'application/xml' }))
    const a = Object.assign(document.createElement('a'), {
      href: url,
      download: `${name}${inactive ? '.next-boot' : ''}.xml`,
    })
    a.click()
    URL.revokeObjectURL(url)
  }
</script>

<section class="xml">
  {#if editing}
    <XmlEditor
      {uuid}
      {active}
      onclose={(saved) => {
        editing = false
        if (saved) {
          which = active ? 'next' : 'live'
          void load()
          onsaved?.()
        }
      }}
    />
  {:else}
  <header class="bar">
    {#if active && persistent}
      <div class="seg" role="radiogroup" aria-label={t('Which configuration')}>
        <button role="radio" aria-checked={which === 'live'} class:on={which === 'live'} onclick={() => (which = 'live')}>
          {t('Running now')}
        </button>
        <button role="radio" aria-checked={which === 'next'} class:on={which === 'next'} onclick={() => (which = 'next')}>
          {t('Next boot')}
        </button>
      </div>
    {:else}
      <span class="what">{active ? 'Running configuration (transient machine)' : 'Configuration'}</span>
    {/if}
    <span class="spacer"></span>
    <button class="tool" onclick={() => load()} disabled={loading} title={t('Reload')}>
      <span class:spin={loading}><RefreshCw size={14} /></span>
    </button>
    <button class="tool" onclick={() => xml && copy(xml, 'XML')} disabled={!xml}><Copy size={14} /> {t('Copy')}</button>
    <button class="tool" onclick={download} disabled={!xml}><Download size={14} /> {t('Download')}</button>
    {#if persistent || !active}
      <button class="tool edit" disabled={!session.can('admin')} title={session.why('admin')} onclick={() => (editing = true)}><Pencil size={14} /> {t('Edit')}</button>
    {/if}
  </header>

  {#if error}
    <div class="err">{t('Could not load the XML: {error}', { error: error })}</div>
  {:else if xml === null}
    <div class="sk-wrap">
      {#each [70, 45, 60, 52, 38, 66] as w, i (i)}<span class="sk" style:width="{w}%"></span>{/each}
    </div>
  {:else}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (scrollable region must be keyboard-scrollable) -->
    <div class="code mono" role="region" aria-label={t('Domain XML')} tabindex="0">
      <ol>
        {#each lines as l, i (i)}
          <li><span class="ln" aria-hidden="true">{i + 1}</span><span class="src">{@html l || ' '}</span></li>
        {/each}
      </ol>
    </div>
  {/if}
  <p class="hint">
    {persistent || !active ? 'Edit changes the saved definition, validated by libvirt.' : t('Transient machines have no saved definition to edit.')}
  </p>
  {/if}
</section>

<style>
  .xml {
    background: var(--surface);
    border: var(--border-w) solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
    box-shadow: var(--shadow-sm);
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--border);
    flex-wrap: wrap;
  }
  .what {
    color: var(--text-2);
    font-size: var(--fs-small);
    font-weight: 500;
    padding-left: 4px;
  }
  .spacer {
    flex: 1;
  }
  .seg {
    display: flex;
    gap: var(--space-1);
    padding: var(--space-1);
    border: var(--border-w) solid var(--border);
    border-radius: var(--radius);
    background: var(--surface-2);
  }
  .seg button {
    height: 26px;
    padding: 0 11px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--text-2);
    font-size: var(--fs-small);
    font-weight: 500;
    cursor: pointer;
  }
  .seg button.on {
    background: var(--surface-selected);
    color: var(--text);
  }
  .tool {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    height: var(--control-h-sm);
    padding: 0 var(--space-3);
    border: var(--border-w) solid var(--border-strong);
    border-radius: var(--radius-sm);
    background: var(--surface-2);
    color: var(--text-2);
    font-size: var(--fs-label);
    cursor: pointer;
  }
  .tool:hover:not(:disabled) {
    color: var(--text);
    border-color: var(--border-strong);
  }
  .tool:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .tool.edit {
    border-color: color-mix(in srgb, var(--accent) 50%, transparent);
    color: var(--accent);
  }
  .tool span {
    display: grid;
  }
  .spin {
    animation: spin 0.8s linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
  .err {
    padding: 18px 16px;
    color: var(--danger);
    font-size: var(--fs-small);
  }
  .code {
    height: max(420px, calc(100dvh - 340px));
    overflow: auto;
    background: var(--term-bg);
    color: var(--term-fg);
    font-size: var(--fs-small);
    line-height: 1.6;
  }
  ol {
    margin: 0;
    padding: 10px 0;
    list-style: none;
    min-width: max-content;
  }
  li {
    display: flex;
  }
  li:hover {
    background: color-mix(in srgb, var(--term-fg) 8%, transparent);
  }
  .ln {
    position: sticky;
    left: 0;
    flex: none;
    width: 52px;
    padding-right: var(--space-4);
    text-align: right;
    color: var(--term-bright-black);
    background: var(--term-bg);
    user-select: none;
  }
  .src {
    white-space: pre;
    padding-right: var(--space-4);
    color: var(--term-fg);
  }
  .src :global(.x-t) {
    color: var(--term-blue);
  }
  .src :global(.x-a) {
    color: var(--term-magenta);
  }
  .src :global(.x-v) {
    color: var(--term-yellow);
  }
  .src :global(.x-p) {
    color: var(--term-bright-black);
  }
  .src :global(.x-c) {
    color: var(--term-bright-black);
    font-style: italic;
  }
  .sk-wrap {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 18px 16px;
  }
  .sk {
    height: 12px;
    border-radius: var(--radius-sm);
    background: var(--skeleton);
    animation: shimmer 1.4s ease-in-out infinite;
  }
  @keyframes shimmer {
    50% {
      opacity: 0.45;
    }
  }
  .hint {
    margin: 0;
    padding: 9px 14px;
    border-top: 1px solid var(--border);
    color: var(--text-3);
    font-size: var(--fs-label);
  }
</style>
