import { ContentError } from '@/components/ui/ErrorToast'
import { Loading } from '@/components/ui/Loading'
import { DATABASES_LOAD_UNAVAILABLE } from '@/databases/messages'

interface InstanceStatusProps {
  /** The instance chosen, or `''` for none. */
  idInstance: string
  /** Whether the service could not answer for it. */
  failed: boolean
}

/** What stands where an instance's databases would be until they are there: nothing before a choice, then why they are not (or that they are on the way). */
export const InstanceStatus = ({ idInstance, failed }: InstanceStatusProps) => {
  if (idInstance === '') return null

  return failed ? <ContentError message={DATABASES_LOAD_UNAVAILABLE} /> : <Loading label="Loading the databases…" />
}
