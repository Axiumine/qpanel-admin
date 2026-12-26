import { useLayoutEffect, useRef } from 'react'

/** The heading of the nearest section, or of the page, among these elements that are still in the page. */
const focusHeading = (around: readonly Element[]) => {
  const home = around.find((element) => element.isConnected && element.matches('section, main'))
  const heading = home?.querySelector<HTMLElement>('h1, h2, h3, h4, h5')

  // A heading takes no focus by itself.
  heading?.setAttribute('tabindex', '-1')
  heading?.focus()
}

/**
 * For a button that its own action takes off the page (the bin of a row that goes, the retry of a load that works): the focus would
 * fall to `<body>`, where a screen reader says nothing. It goes to the heading above what was there instead, which is read out.
 * `ref` goes on the button, and `arm` is called when the action is asked for: a button that goes for another reason moves nothing,
 * and neither does this one once the focus is somewhere else. `disarm` goes on its `onBlur` and takes the asking back: a delete
 * that was refused leaves its button, and once the focus has left that, a row that goes later is not the delete's doing.
 */
export const useFocusHandover = () => {
  const ref = useRef<HTMLButtonElement>(null)
  const armed = useRef(false)

  // Stryker disable ArrayDeclaration: equivalent, a constant dependency runs the effect once, as none does
  useLayoutEffect(() => {
    const button = ref.current as HTMLButtonElement

    // Runs while the button is still in the page, which is the last time its ancestors can be told.
    return () => {
      const held = document.activeElement

      // `<body>`: a dialog that asked first may not have given the focus back to the button yet.
      if (!armed.current || (held !== button && held !== document.body)) return

      const around: Element[] = []
      for (let element = button.parentElement; element !== null; element = element.parentElement) around.push(element)

      // After React has taken out what goes and put in what replaces it.
      queueMicrotask(() => {
        focusHeading(around)
      })
    }
  }, [])
  // Stryker restore ArrayDeclaration

  const arm = () => {
    armed.current = true
  }
  // Another window or tab blurs the button too, which stays the focused element of the page: that takes nothing back.
  const disarm = () => {
    if (document.activeElement !== ref.current) armed.current = false
  }

  return { ref, arm, disarm }
}
