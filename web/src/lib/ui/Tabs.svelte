<script lang="ts" generics="K extends string">
  // Segmented control: one choice out of a few (time range, a card's inner views).
  interface Props {
    options: { key: K; label: string; title?: string }[]
    value: K
    /** What is being chosen, for screen readers. */
    label: string
    onchange?: (key: K) => void
  }
  let { options, value = $bindable(), label, onchange }: Props = $props()

  function pick(key: K) {
    value = key
    onchange?.(key)
  }
  // Arrows move the choice, as in a native radio group.
  function onkeydown(e: KeyboardEvent & { currentTarget: HTMLElement }) {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const at = options.findIndex((o) => o.key === value)
    const next = (Math.max(at, 0) + step + options.length) % options.length
    pick(options[next].key)
    e.currentTarget.querySelectorAll('button')[next]?.focus()
  }
</script>

<div class="tabs" role="radiogroup" aria-label={label} tabindex="-1" {onkeydown}>
  {#each options as o, i (o.key)}
    <button
      type="button"
      role="radio"
      aria-checked={value === o.key}
      tabindex={value === o.key || (i === 0 && !options.some((x) => x.key === value)) ? 0 : -1}
      title={o.title}
      onclick={() => pick(o.key)}>{o.label}</button
    >
  {/each}
</div>

<style>
  .tabs {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 2px;
    padding: 2px;
    border: var(--border-w) solid var(--border);
    border-radius: var(--radius-sm);
    background: var(--bg-elev);
  }
  button {
    height: var(--control-h-sm);
    padding: 0 var(--space-3);
    border: 0;
    border-radius: var(--radius-xs);
    background: transparent;
    color: var(--text-2);
    font-size: var(--fs-label);
    font-weight: var(--fw-medium);
    white-space: nowrap;
    cursor: pointer;
  }
  button:hover {
    color: var(--text);
  }
  button[aria-checked='true'] {
    background: var(--surface-selected);
    color: var(--text);
  }
</style>
