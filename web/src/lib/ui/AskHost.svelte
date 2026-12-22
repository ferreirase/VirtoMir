<script lang="ts">
  import ConfirmDialog from './ConfirmDialog.svelte'
  import { asking } from './ask.svelte'

  // Read through the store, not a template const: the answer arrives while the block is leaving.
  // A yes runs first, so the close that follows finds nothing left to answer.
  const answer = (yes: boolean) => asking.q?.done(yes)
</script>

{#if asking.q}
  <ConfirmDialog bind:open={() => true, (v) => !v && answer(false)} title={asking.q?.title ?? ''} confirm={asking.q?.confirm ?? ''} run={() => answer(true)} danger>
    {#if asking.q?.text}<p>{asking.q.text}</p>{/if}
  </ConfirmDialog>
{/if}
