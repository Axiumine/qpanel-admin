/** Where a subdomain or a database instance runs: the service's `Environment`, in the order a picker lists it. */
export const ENVIRONMENTS = ['DEVELOPMENT', 'TESTING', 'STAGING', 'PRODUCTION'] as const

export type EnvironmentName = (typeof ENVIRONMENTS)[number]

export const ENVIRONMENT_LABEL: Record<EnvironmentName, string> = {
  DEVELOPMENT: 'Development',
  TESTING: 'Testing',
  STAGING: 'Staging',
  PRODUCTION: 'Production'
}

/** The environment a filter's `<select>` chose, or `''` for "all": a value that is none of the environments is "all" too. */
export const environmentOf = (value: string): EnvironmentName | '' => ENVIRONMENTS.find((name) => name === value) ?? ''
