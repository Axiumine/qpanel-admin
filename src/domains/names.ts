/**
 * The tooltip of a name shown as a person reads it: the A-label form (`xn--mller-kva.de`) when it differs from what is shown
 * (`müller.de`), and nothing for a name with no IDN label.
 */
export const aLabelTitle = (shown: string, aLabel: string): string | undefined => (shown === aLabel ? undefined : aLabel)
