<script lang="ts">
  import Search from '@lucide/svelte/icons/search'
  import X from '@lucide/svelte/icons/x'
  import { t } from '../i18n.svelte'

  interface Props {
    value?: string
    /** Placeholder and accessible name. */
    label: string
    /** Shown as a key cap, e.g. "/". The caller binds the key and calls focus(). */
    shortcut?: string
    disabled?: boolean
  }
  let { value = $bindable(''), label, shortcut, disabled = false }: Props = $props()

  let input: HTMLInputElement
  export const focus = () => input.focus()

  function clear() {
    value = ''
    input.focus()
  }
</script>

<div class="search">
  <Search size={14} />
  <input
    bind:this={input}
    bind:value
    class="ui-input"
    type="search"
    placeholder={label}
    aria-label={label}
    {disabled}
    spellcheck="false"
    onkeydown={(e) => {
      // Escape empties the field first; pressed again it reaches the dialog around it.
      if (e.key === 'Escape' && value) {
        e.preventDefault()
        clear()
      }
    }}
  />
  {#if value && !disabled}
    <button type="button" class="clear" aria-label={t('Clear search')} title={t('Clear search')} onclick={clear}><X size={14} /></button>
  {:else if shortcut}
    <kbd>{shortcut}</kbd>
  {/if}
</div>

<style>
  .search {
    position: relative;
    display: flex;
    align-items: center;
    min-width: 0;
  }
  .search > :global(svg) {
    position: absolute;
    left: var(--space-3);
    color: var(--text-3);
    pointer-events: none;
  }
  input {
    padding: 0 var(--space-7);
  }
  input::-webkit-search-cancel-button {
    appearance: none;
  }
  .clear,
  kbd {
    position: absolute;
    right: var(--space-1);
  }
  .clear {
    display: grid;
    place-items: center;
    width: var(--control-h-sm);
    height: var(--control-h-sm);
    border: 0;
    border-radius: var(--radius-xs);
    background: none;
    color: var(--text-3);
    cursor: pointer;
  }
  .clear:hover {
    background: var(--surface-hover);
    color: var(--text);
  }
  kbd {
    padding: 0 var(--space-2);
    border: var(--border-w) solid var(--border);
    border-radius: var(--radius-xs);
    color: var(--text-3);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
  }
</style>
