<script lang="ts">
  import { t } from '../i18n.svelte'
  // Form dialog on the native <dialog> element: focus trap, Escape and backdrop come free.
  // Dangerous one-step actions use inline two-click confirms instead (see ActionMenu).
  import X from '@lucide/svelte/icons/x'
  import type { Snippet } from 'svelte'

  interface Props {
    open?: boolean
    title: string
    subtitle?: string
    width?: number
    onclose?: () => void
    /** Work in progress: Escape, the backdrop and the close button do nothing. */
    locked?: boolean
    children: Snippet
    footer?: Snippet
  }
  let { open = $bindable(false), title, subtitle, width = 480, onclose = () => (open = false), locked = false, children, footer }: Props = $props()

  let el: HTMLDialogElement
  const id = $props.id()
  $effect(() => {
    if (open && !el.open) el.showModal()
    else if (!open && el.open) el.close()
  })
</script>

<dialog
  bind:this={el}
  style:--w="{width}px"
  onclose={onclose}
  oncancel={(e) => locked && e.preventDefault()}
  onclick={(e) => e.target === el && !locked && onclose()}
  aria-labelledby={id}
>
  {#if open}
    <div class="inner">
      <header>
        <div>
          <h2 {id}>{title}</h2>
          {#if subtitle}<p>{subtitle}</p>{/if}
        </div>
        <button class="x" aria-label={t('Close')} disabled={locked} onclick={onclose}><X size={16} /></button>
      </header>
      <div class="body">{@render children()}</div>
      {#if footer}<footer>{@render footer()}</footer>{/if}
    </div>
  {/if}
</dialog>

<style>
  dialog {
    width: min(var(--w), calc(100vw - var(--space-7)));
    max-height: calc(100dvh - var(--space-8));
    padding: 0;
    border: var(--border-w) solid var(--border);
    border-radius: var(--radius-lg);
    background: var(--surface-raised);
    color: var(--text);
    box-shadow: var(--shadow-pop);
    overflow: hidden;
  }
  dialog[open] {
    animation: pop var(--dur) var(--ease-out);
  }
  dialog::backdrop {
    background: var(--scrim);
  }
  .inner {
    display: flex;
    flex-direction: column;
    max-height: calc(100dvh - var(--space-8));
  }
  header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-4) var(--space-4) var(--space-3) var(--card-pad);
  }
  h2 {
    margin: 0;
    font-size: var(--fs-card-title);
    overflow-wrap: anywhere;
  }
  header p {
    margin: var(--space-1) 0 0;
    color: var(--text-2);
    font-size: var(--fs-small);
  }
  .x {
    display: grid;
    place-items: center;
    flex: none;
    width: var(--control-h-sm);
    height: var(--control-h-sm);
    border: 0;
    border-radius: var(--radius-sm);
    background: none;
    color: var(--text-3);
    cursor: pointer;
  }
  .x:hover:not(:disabled) {
    background: var(--surface-hover);
    color: var(--text);
  }
  .body {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding: var(--space-1) var(--card-pad) var(--card-pad);
    overflow-y: auto;
  }
  footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-2);
    padding: var(--space-3) var(--card-pad);
    border-top: var(--border-w) solid var(--border);
  }
  footer :global(.ui-btn.ghost:not(:hover)) {
    color: var(--text);
  }
  @keyframes pop {
    from {
      opacity: 0;
      transform: translateY(var(--space-2)) scale(0.98);
    }
  }
</style>
