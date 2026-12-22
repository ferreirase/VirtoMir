<script lang="ts">
  // "Are you sure?" with the consequence spelled out. The dialog stays open, busy, until run()
  // settles; a failure is shown and the dialog waits. For type-the-name guards on the worst
  // actions use components/DestructiveGuardrailModal.
  import type { Snippet } from 'svelte'
  import { errorText } from '../api'
  import { t } from '../i18n.svelte'
  import Dialog from '../components/Dialog.svelte'
  import Button from './Button.svelte'

  interface Props {
    open?: boolean
    title: string
    /** The verb on the confirming button, e.g. "Delete". */
    confirm: string
    run: () => Promise<unknown> | unknown
    danger?: boolean
    children: Snippet
  }
  let { open = $bindable(false), title, confirm, run, danger = false, children }: Props = $props()

  let busy = $state(false)
  let failure = $state('')

  function close() {
    if (busy) return
    open = false
    failure = ''
  }
  async function go() {
    busy = true
    failure = ''
    try {
      await run()
      open = false
    } catch (e) {
      failure = errorText(e)
    } finally {
      busy = false
    }
  }
</script>

<Dialog bind:open {title} width={420} onclose={close} locked={busy}>
  {@render children()}
  {#if failure}<div class="ui-error-box" role="alert">{failure}</div>{/if}
  {#snippet footer()}
    <!-- Cancel comes first, so it takes the focus: Enter must not destroy anything. -->
    <Button variant="ghost" disabled={busy} autofocus onclick={close}>{t('Cancel')}</Button>
    <Button variant={danger ? 'danger' : 'primary'} loading={busy} onclick={go}>{confirm}</Button>
  {/snippet}
</Dialog>
