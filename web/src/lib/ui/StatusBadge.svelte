<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { Tone } from './level'

  interface Props {
    tone?: Tone
    dot?: boolean
    /** The dot breathes: something is alive right now. */
    pulse?: boolean
    /** A spinner instead of the dot: an operation is under way. */
    busy?: boolean
    title?: string
    children: Snippet
  }
  let { tone = 'idle', dot = true, pulse = false, busy = false, title, children }: Props = $props()
</script>

<span class={['badge', busy ? 'info' : tone]} {title}>
  {#if busy}<span class="spin"></span>{:else if dot}<span class="dot" class:pulse></span>{/if}
  {@render children()}
</span>

<style>
  .badge {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    padding: 2px var(--space-2);
    border-radius: var(--radius-pill);
    background: var(--idle-soft);
    color: var(--idle);
    font-size: var(--fs-label);
    font-weight: var(--fw-medium);
    white-space: nowrap;
  }
  .ok {
    background: var(--ok-soft);
    color: var(--ok);
  }
  .warn {
    background: var(--warn-soft);
    color: var(--warn);
  }
  .danger {
    background: var(--danger-soft);
    color: var(--danger);
  }
  .info {
    background: var(--info-soft);
    color: var(--info);
  }
  .dot,
  .spin {
    flex: none;
    width: var(--space-2);
    height: var(--space-2);
    border-radius: var(--radius-pill);
    background: currentColor;
  }
  .pulse {
    animation: pulse 2s ease-in-out infinite;
  }
  .spin {
    border: var(--focus-w) solid currentColor;
    border-right-color: transparent;
    background: none;
    animation: spin 0.8s linear infinite;
  }
  @keyframes pulse {
    50% {
      opacity: 0.35;
    }
  }
  @keyframes spin {
    to {
      rotate: 360deg;
    }
  }
</style>
