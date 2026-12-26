import { env } from '@/env'

/**
 * The installed release, to go right after the app's name. Nothing at all, not even the space, for a build that was given no
 * release tag: `yarn dev`, the tests and a build by hand.
 */
export const AppVersion = () =>
  env.appVersion === '' ? null : (
    <>
      {' '}
      <span className="text-xs font-normal opacity-75">{env.appVersion}</span>
    </>
  )
