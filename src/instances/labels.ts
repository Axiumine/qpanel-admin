import type { EnvironmentName } from '@/domains/environment'
import { ENVIRONMENT_LABEL } from '@/domains/environment'

/** What an instance with no environment is called: it serves every environment. */
export const SHARED_LABEL = 'Shared by every environment'

/** The environment of an instance as a person reads it. */
export const environmentText = (environment: EnvironmentName | null | undefined): string =>
  environment == null ? SHARED_LABEL : ENVIRONMENT_LABEL[environment]

/** How many nodes an instance has, for a table cell. */
export const nodesText = (count: number): string => `${String(count)} ${count === 1 ? 'node' : 'nodes'}`
