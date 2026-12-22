<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements'

  interface Props extends HTMLInputAttributes {
    label: string
    value?: string | number
    hint?: string
    error?: string
  }
  let { label, value = $bindable(''), hint, error, class: extra, ...rest }: Props = $props()
  const id = $props.id()
</script>

<div class={['ui-field', extra]}>
  <label class="label" for={id}>{label}</label>
  <input {...rest} {id} class="ui-input" bind:value aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-note` : undefined} />
  {#if error}<span class="error" id="{id}-note">{error}</span>{:else if hint}<span class="hint" id="{id}-note">{hint}</span>{/if}
</div>
