import type { EnvironmentName } from '@/domains/environment'
import { ENVIRONMENT_LABEL } from '@/domains/environment'

/** The environments of an instance as a person reads them, in the order the service answers them. */
export const environmentsText = (environments: readonly EnvironmentName[]): string =>
  environments.map((name) => ENVIRONMENT_LABEL[name]).join(', ')

/** How many nodes an instance has, for a table cell. */
export const nodesText = (count: number): string => `${String(count)} ${count === 1 ? 'node' : 'nodes'}`
