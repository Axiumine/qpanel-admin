/**
 * Every flag of `flag-icons` as a file of the app's own, by its path. Never inlined: only the flag on screen is downloaded.
 *
 * ⚠️ Outside `src/` on purpose. Vite reads this call as the app is built and takes literals alone, while the mutation run rewrites
 * every literal of a file it mutates: in `src/`, the module would not load there, and the flag's lazy import would take the page down.
 * Nothing but this call belongs here, as the mutation gate does not see it.
 */
export const FLAG_FILES = import.meta.glob<string>('/node_modules/flag-icons/flags/4x3/*.svg', {
  eager: true,
  import: 'default',
  query: '?url&no-inline'
})
