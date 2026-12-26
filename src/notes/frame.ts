/** Where the note popup is on the window and how large it is, in pixels. */
export interface Frame {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

const MIN_WIDTH = 240
const MIN_HEIGHT = 160
/** How much of the popup stays on the window, however far it is dragged: enough to take it back. */
const KEPT_WIDTH = 80
const KEPT_HEIGHT = 40
const MARGIN = 8

const between = (value: number, least: number, most: number) => Math.max(least, Math.min(value, most))

/** The popup at its new place, never dragged out of reach. */
export const moved = (frame: Frame, left: number, top: number): Frame => ({
  ...frame,
  left: between(left, 0, window.innerWidth - KEPT_WIDTH),
  top: between(top, 0, window.innerHeight - KEPT_HEIGHT)
})

/** The popup at its new size: never too small to write in, never past the window's edge. */
export const resized = (frame: Frame, width: number, height: number): Frame => ({
  ...frame,
  width: between(width, MIN_WIDTH, window.innerWidth - frame.left),
  height: between(height, MIN_HEIGHT, window.innerHeight - frame.top)
})

/** Under the header, at the right edge: where the popup opens the first time. */
const firstFrame = (): Frame => {
  const width = Math.min(360, window.innerWidth - 2 * MARGIN)

  return { left: window.innerWidth - width - MARGIN, top: 64, width, height: 288 }
}

/** Where the popup opens: where it was left, brought back onto a window that has since shrunk. */
export const openingFrame = (left: Frame | null): Frame => {
  const frame = left ?? firstFrame()

  return moved(frame, frame.left, frame.top)
}
