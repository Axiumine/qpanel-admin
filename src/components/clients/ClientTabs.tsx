import { Link } from '@tanstack/react-router'

const TAB_CLASS =
  'border-b-2 border-transparent px-3 py-2 text-sm font-medium text-ink-muted aria-[current=page]:border-brand aria-[current=page]:text-ink'

/**
 * The two pages of one client, its details and its statistics, as tabs. They are links: each tab has its own address, and the router
 * marks the open one (`aria-current`), which is what draws it as open. The details tab matches its address exactly: every other
 * page of the client lives below it.
 */
export const ClientTabs = ({ id }: { id: string }) => {
  // The router merges the open route's params into a link's own, and both links go to a page with the same id: `{}` is the same
  // address. The object is there for the types.
  // Stryker disable next-line ObjectLiteral: equivalent, see above
  const params = { id }

  return (
    <nav aria-label="Client pages" className="flex gap-2 border-b border-line">
      <Link to="/clients/$id" params={params} activeOptions={{ exact: true }} className={TAB_CLASS}>
        Details
      </Link>
      <Link to="/clients/$id/statistics" params={params} className={TAB_CLASS}>
        Statistics
      </Link>
    </nav>
  )
}
