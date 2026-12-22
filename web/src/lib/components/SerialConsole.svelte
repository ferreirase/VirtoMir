<script lang="ts">
  import { t } from '../i18n.svelte'
  import { wsURL } from '../api'
  // Text console (serial port / virtio console) with xterm.js over virtomird's WebSocket bridge.
  // Reconnects by itself; takes over a console someone else left open (virsh console).
  import RefreshCw from '@lucide/svelte/icons/refresh-cw'
  import Eraser from '@lucide/svelte/icons/eraser'
  import StatusBadge from '../ui/StatusBadge.svelte'
  import { theme } from '../theme.svelte'
  import type { Terminal as TerminalType } from '@xterm/xterm'
  import type { FitAddon as FitType } from '@xterm/addon-fit'

  let { uuid, devices = [], standalone = false }: { uuid: string; devices?: string[]; standalone?: boolean } = $props()

  let el = $state<HTMLDivElement>()
  let device = $state('')
  let conn = $state<'connecting' | 'connected' | 'disconnected'>('connecting')
  let term: TerminalType | null = null
  let fit: FitType | null = null
  let ws: WebSocket | null = null
  let retry = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let destroyed = false

  function colors() {
    const css = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim()
    return {
      background: css('--term-bg'),
      foreground: css('--term-fg'),
      cursor: css('--term-cursor'),
      selectionBackground: css('--term-selection'),
      black: css('--term-black'),
      red: css('--term-red'),
      green: css('--term-green'),
      yellow: css('--term-yellow'),
      blue: css('--term-blue'),
      magenta: css('--term-magenta'),
      cyan: css('--term-cyan'),
      white: css('--term-white'),
      brightBlack: css('--term-bright-black'),
      brightRed: css('--term-bright-red'),
      brightGreen: css('--term-bright-green'),
      brightYellow: css('--term-bright-yellow'),
      brightBlue: css('--term-bright-blue'),
      brightMagenta: css('--term-bright-magenta'),
      brightCyan: css('--term-bright-cyan'),
      brightWhite: css('--term-bright-white'),
    }
  }

  function open() {
    if (destroyed || !term) return
    clearTimeout(timer)
    conn = 'connecting'
    const q = device ? `?device=${encodeURIComponent(device)}` : ''
    const sock = new WebSocket(wsURL(`/api/v1/domains/${encodeURIComponent(uuid)}/console/serial${q}`))
    sock.binaryType = 'arraybuffer'
    ws = sock
    sock.onopen = () => {
      conn = 'connected'
      retry = 0
      term?.focus()
      // Nudge a fresh prompt out of the guest.
      sock.send(new TextEncoder().encode('\r'))
    }
    sock.onmessage = (e) => term?.write(new Uint8Array(e.data as ArrayBuffer))
    sock.onclose = (e) => {
      if (ws !== sock || destroyed) return
      ws = null
      conn = 'disconnected'
      if (e.reason) term?.write(`\r\n\x1b[2m[${e.reason}]\x1b[0m\r\n`)
      const wait = Math.min(15, 2 ** retry) * 1000
      retry++
      timer = setTimeout(open, wait)
    }
  }

  $effect(() => {
    if (!el) return
    let ro: ResizeObserver | undefined
    let disposed = false
    void (async () => {
      const [{ Terminal }, { FitAddon }] = await Promise.all([import('@xterm/xterm'), import('@xterm/addon-fit')])
      await import('@xterm/xterm/css/xterm.css')
      if (disposed || !el) return
      term = new Terminal({
        fontFamily: getComputedStyle(document.documentElement).getPropertyValue('--font-mono'),
        fontSize: 13,
        cursorBlink: true,
        scrollback: 5000,
        theme: colors(),
        convertEol: false,
      })
      fit = new FitAddon()
      term.loadAddon(fit)
      term.open(el)
      fit.fit()
      term.onData((d) => ws?.readyState === WebSocket.OPEN && ws.send(new TextEncoder().encode(d)))
      ro = new ResizeObserver(() => fit?.fit())
      ro.observe(el)
      open()
    })()
    return () => {
      disposed = true
      destroyed = true
      clearTimeout(timer)
      ro?.disconnect()
      ws?.close()
      term?.dispose()
      term = null
    }
  })

  // Follow theme changes.
  $effect(() => {
    void theme.resolved
    if (term) term.options.theme = colors()
  })

  function switchDevice(d: string) {
    device = d
    retry = 0
    const old = ws
    ws = null
    old?.close()
    term?.clear()
    open()
  }
</script>

<div class="serial" class:standalone>
  <div class="bar">
    <StatusBadge tone={conn === 'connected' ? 'ok' : 'info'}>{conn === 'connected' ? 'Connected' : conn === 'connecting' ? 'Connecting…' : 'Reconnecting…'}</StatusBadge>
    {#if devices.length > 1}
      <select class="ui-input dev" value={device || devices[0]} onchange={(e) => switchDevice(e.currentTarget.value)} aria-label={t('Console device')}>
        {#each devices as d (d)}<option value={d}>{d}</option>{/each}
      </select>
    {/if}
    <span class="spacer"></span>
    <span class="hint">{t('Text console of the guest (serial / virtio). Shows boot messages and a login if the guest offers one there.')}</span>
    <button class="tb" onclick={() => term?.clear()} title={t('Clear the screen')}><Eraser size={14} /></button>
    <button class="tb" onclick={() => switchDevice(device)} title={t('Reconnect')}><RefreshCw size={14} /></button>
  </div>
  <div class="term" bind:this={el}></div>
</div>

<style>
  .serial {
    display: flex;
    flex-direction: column;
    background: var(--surface);
    border: var(--border-w) solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
    box-shadow: var(--shadow-sm);
  }
  .serial.standalone {
    height: 100dvh;
    border: 0;
    border-radius: var(--radius-sm);
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-bottom: 1px solid var(--border);
  }
  .dev {
    width: auto;
    height: 30px;
  }
  .spacer {
    flex: 1;
  }
  .hint {
    color: var(--text-3);
    font-size: var(--fs-label);
  }
  .tb {
    display: grid;
    place-items: center;
    width: var(--control-h-sm);
    height: var(--control-h-sm);
    border: var(--border-w) solid var(--border-strong);
    border-radius: var(--radius-sm);
    background: var(--surface-2);
    color: var(--text-2);
    font-size: var(--fs-label);
    cursor: pointer;
  }
  .tb:hover {
    color: var(--text);
  }
  .term {
    height: max(460px, calc(100dvh - 300px));
    min-height: 0;
    padding: var(--space-3);
    background: var(--term-bg);
  }
  .standalone .term {
    flex: 1;
    height: auto;
  }
  @media (max-width: 760px) {
    .hint {
      display: none;
    }
  }
</style>
