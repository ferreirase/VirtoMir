<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements'

  interface Props extends HTMLInputAttributes {
    label: string
    checked?: boolean
  }
  let { label, checked = $bindable(false), ...rest }: Props = $props()
</script>

<label class="ui-switch"><input {...rest} type="checkbox" role="switch" bind:checked /> {label}</label>
