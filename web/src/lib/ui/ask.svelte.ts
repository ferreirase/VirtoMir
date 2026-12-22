// The app's own "are you sure?", in place of the browser's confirm() box. AskHost shows it.
export const asking = $state<{ q?: { title: string; confirm: string; text?: string; done: (yes: boolean) => void } }>({})

export function ask(title: string, confirm: string, text?: string): Promise<boolean> {
  asking.q?.done(false)
  return new Promise((resolve) => {
    asking.q = { title, confirm, text, done: (yes) => ((asking.q = undefined), resolve(yes)) }
  })
}
