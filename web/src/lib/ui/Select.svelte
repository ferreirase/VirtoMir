<script lang="ts" generics="V extends string | number">
  import type { HTMLSelectAttributes } from 'svelte/elements'

  interface Props extends Omit<HTMLSelectAttributes, 'value'> {
    label: string
    value: V
    options: { value: V; label: string; disabled?: boolean }[]
    hint?: string
    error?: string
  }
  let { label, value = $bindable(), options, hint, error, class: extra, ...rest }: Props = $props()
  const id = $props.id()
</script>

<div class={['ui-field', extra]}>
  <label class="label" for={id}>{label}</label>
  <select {...rest} {id} class="ui-input" bind:value aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-note` : undefined}>
    {#each options as o (o.value)}<option value={o.value} disabled={o.disabled}>{o.label}</option>{/each}
  </select>
  {#if error}<span class="error" id="{id}-note">{error}</span>{:else if hint}<span class="hint" id="{id}-note">{hint}</span>{/if}
</div>
