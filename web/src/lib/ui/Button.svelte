<script lang="ts">
  import type { Component, Snippet } from 'svelte'
  import type { HTMLButtonAttributes } from 'svelte/elements'
  import { router } from '../router.svelte'

  type Icon = Component<{ size?: number }>
  interface Props extends HTMLButtonAttributes {
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'danger-soft'
    size?: 'sm' | 'md' | 'lg'
    icon?: Icon
    iconRight?: Icon
    /** Icon-only button: its accessible name, and no text is shown. */
    label?: string
    loading?: boolean
    /** Renders a link instead. */
    href?: string
    children?: Snippet
  }
  let { variant = 'secondary', size = 'md', icon: Left, iconRight: Right, label, loading = false, href, children, class: extra, disabled, type = 'button', ...rest }: Props = $props()

  let px = $derived(size === 'sm' ? 14 : size === 'lg' ? 18 : 16)
  let classes = $derived(['ui-btn', variant, size, label && 'icon', extra])
</script>

{#snippet content()}
  {#if Left}<Left size={px} />{/if}
  {@render children?.()}
  {#if Right}<Right size={px} />{/if}
{/snippet}

{#if href && !disabled && !loading}
  <a class={classes} {href} aria-label={label} title={label} onclick={router.link}>{@render content()}</a>
{:else}
  <button {...rest} {type} class={classes} disabled={disabled || loading} aria-busy={loading || undefined} aria-label={label} title={rest.title ?? label}>
    {@render content()}
  </button>
{/if}
