/**
 * Calls `move` with how far the pointer has gone since `down`, until it is released or the press is taken away. The listeners
 * are on the window, so a pointer that runs ahead of what it drags does not lose it.
 */
export const followPointer = (down: { clientX: number; clientY: number }, move: (dx: number, dy: number) => void) => {
  const released = new AbortController()
  const options = { signal: released.signal }

  window.addEventListener('pointermove', (event) => move(event.clientX - down.clientX, event.clientY - down.clientY), options)
  window.addEventListener('pointerup', () => released.abort(), options)
  window.addEventListener('pointercancel', () => released.abort(), options)
}
