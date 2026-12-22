import { dayOf } from '@/lib/format'

/** The foot of a page about one record: the days it was made and last changed. */
export const RecordDates = ({ createdAt, updatedAt }: { createdAt: string; updatedAt: string }) => (
  <p className="text-xs text-ink-muted">
    Created {dayOf(createdAt)}. Last changed {dayOf(updatedAt)}.
  </p>
)
