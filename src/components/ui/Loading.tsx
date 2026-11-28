/** What a page says while its data is on the way. A `role="status"` is read out by a screen reader when it appears. */
export const Loading = ({ label }: { label: string }) => (
  <p role="status" className="text-sm text-ink-muted">
    {label}
  </p>
)
