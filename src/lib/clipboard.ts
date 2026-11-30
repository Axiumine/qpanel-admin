/**
 * Puts on the clipboard a text that is still being made. ⚠️ Call it from inside the click that asked: a browser lets a page write
 * only then (Safari to the letter), so the write is started at once and handed the text as a promise (`ClipboardItem`). A browser
 * without `ClipboardItem` is handed the text when it is ready. When the promise fails, nothing is written, and this fails too.
 */
export const writeWhenReady = async (text: Promise<string>): Promise<void> => {
  if (typeof ClipboardItem === 'undefined') return navigator.clipboard.writeText(await text)

  const blob = text.then((value) => new Blob([value], { type: 'text/plain' }))
  // A write can be refused before it looks at the text, whose failure must not then go unheard.
  blob.catch(() => undefined)

  await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })])
}
