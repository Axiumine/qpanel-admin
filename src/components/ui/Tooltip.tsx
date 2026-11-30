import * as RadixTooltip from '@radix-ui/react-tooltip'
import type { ReactElement } from 'react'

/** How long the pointer rests on an element before its tooltip shows, in milliseconds. A focus from the keyboard shows it at once. */
const HOVER_DELAY_MS = 300

interface TooltipProps {
  /** What the element does, in words. */
  text: string
  /** The one element that is explained: it must pass the `ref` and the props it is given to the page. */
  children: ReactElement
}

/**
 * Says what an element that shows no words does, while the pointer is on it or the keyboard focus is: Radix's `Tooltip`, which Escape,
 * a press on the element and a second tooltip close. It is drawn at the end of `<body>` (a portal), so that no table or dialog clips it.
 *
 * It names nothing: the element carries its accessible name itself.
 */
export const Tooltip = ({ text, children }: TooltipProps) => (
  <RadixTooltip.Provider delayDuration={HOVER_DELAY_MS}>
    <RadixTooltip.Root>
      <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          sideOffset={6}
          collisionPadding={8}
          className="z-50 max-w-xs rounded-box bg-ink px-2 py-1 text-xs font-medium text-white shadow-lg"
        >
          {text}
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  </RadixTooltip.Provider>
)
