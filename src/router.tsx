import type { RouterHistory, SearchSchemaInput } from '@tanstack/react-router'
import { createBrowserHistory, createRootRoute, createRoute, createRouter, redirect } from '@tanstack/react-router'
import { z } from 'zod'

import { CONFIRM_EMAIL_PATH } from '@/auth/confirmEmail'
import { AppShell } from '@/components/layout/AppShell'
import { RootLayout } from '@/components/layout/RootLayout'
import { SettingsLayout } from '@/components/settings/SettingsLayout'
import { AuditPage } from '@/pages/AuditPage'
import { ClientCreatePage } from '@/pages/ClientCreatePage'
import { ClientDetailPage } from '@/pages/ClientDetailPage'
import { ClientEditPage } from '@/pages/ClientEditPage'
import { ClientsPage } from '@/pages/ClientsPage'
import { ClientStatisticsPage } from '@/pages/ClientStatisticsPage'
import { ConfirmEmailPage } from '@/pages/ConfirmEmailPage'
import { DatacenterCreatePage } from '@/pages/DatacenterCreatePage'
import { DatacenterDetailPage } from '@/pages/DatacenterDetailPage'
import { DatacenterEditPage } from '@/pages/DatacenterEditPage'
import { DatacenterProviderCreatePage } from '@/pages/DatacenterProviderCreatePage'
import { DatacenterProviderEditPage } from '@/pages/DatacenterProviderEditPage'
import { DatacenterProviderServersPage } from '@/pages/DatacenterProviderServersPage'
import { DatacenterProvidersPage } from '@/pages/DatacenterProvidersPage'
import { DatacentersPage } from '@/pages/DatacentersPage'
import { DomainCreatePage } from '@/pages/DomainCreatePage'
import { DomainDetailPage } from '@/pages/DomainDetailPage'
import { DomainEditPage } from '@/pages/DomainEditPage'
import { DomainsPage } from '@/pages/DomainsPage'
import { EnginePage } from '@/pages/EnginePage'
import { GpusPage } from '@/pages/GpusPage'
import { HomePage } from '@/pages/HomePage'
import { InstanceCreatePage } from '@/pages/InstanceCreatePage'
import { InstanceDetailPage } from '@/pages/InstanceDetailPage'
import { InstanceEditPage } from '@/pages/InstanceEditPage'
import { InstancesPage } from '@/pages/InstancesPage'
import { LanDomainCreatePage } from '@/pages/LanDomainCreatePage'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { RegistrarCreatePage } from '@/pages/RegistrarCreatePage'
import { RegistrarEditPage } from '@/pages/RegistrarEditPage'
import { RegistrarsPage } from '@/pages/RegistrarsPage'
import { ServerDetailPage } from '@/pages/ServerDetailPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { SetupPage } from '@/pages/SetupPage'
import { SshIdentitiesPage } from '@/pages/SshIdentitiesPage'

/**
 * The route tree, written in code rather than generated from a `routes/` directory.
 *
 * File-based routing would emit a `routeTree.gen.ts` that is checked in, linted, type-checked and (the part that
 * decides it) measured by the coverage and mutation gates this repo runs at 100. A generated file cannot be tested,
 * so it would have to be excluded from both, and every exclusion is a hole someone can later hide real code in.
 *
 * It is a *factory* rather than a module-level constant, and that is a testing requirement rather than a
 * preference. Built at module scope, every path string, every `component:` reference and every search default is
 * evaluated once, when the module is first imported, before any test runs. Stryker's vitest runner keeps its module
 * registry between mutants, so none of that code re-executes for the mutant under test and a route whose path was
 * blanked keeps answering as though it had not been. Building the tree inside a call puts all of it back under the
 * test that asks for it.
 *
 * Called exactly once per router, from `createAppRouter`: the only caller anywhere, in the app and in the tests
 * alike, so the factory stays private to this module.
 *
 * `restoreSession` is what the guard asks (`src/auth/restoreSession.ts`); it is a parameter so the router knows nothing
 * about how a session is brought back.
 */
const createAppRouteTree = (restoreSession: () => Promise<boolean>) => {
  /**
   * Where to go once signed in, and whether a sign-out that led here went unconfirmed (`UNCONFIRMED_SIGN_OUT_PATH`).
   * Every field `.catch()`es to a default, which is what makes a hand-edited URL land on a usable page instead of a
   * validation crash.
   *
   * ⚠️ `redirect` is only a *candidate*: whoever reads it must check that it is a path of this app before navigating (an
   * absolute URL here would be an open redirect). The guard writes it, and the login page validates it at use.
   */
  const loginSearchSchema = z.object({
    redirect: z.string().optional().catch(undefined),
    signout: z.literal('unconfirmed').optional().catch(undefined)
  })

  /**
   * `validateSearch` is given as a function taking `Record<string, unknown>`, not as the zod schema itself, and that
   * is a type decision rather than a style one.
   *
   * TanStack Router works out which search params a `<Link>` is *required* to supply from the input type of
   * `validateSearch`. Handing it the schema makes every key required at every call site, even though each one
   * `.catch()`es to a default. The `& SearchSchemaInput` marker is how the router is told to read the parameter type
   * as the *input* side and the return type as the output side.
   */
  const validateLoginSearch = (search: Record<string, unknown> & SearchSchemaInput): z.infer<typeof loginSearchSchema> =>
    loginSearchSchema.parse(search)

  /**
   * The token of the mailed link. A candidate like `redirect` above: every way it can be wrong (absent, empty, not a
   * string) `.catch()`es to "no token", which the page answers with its dead-link sentence.
   *
   * ⚠️ TanStack Router reads each search value as JSON when it can, so a token that happens to be a JSON number would
   * arrive as a number and be refused here. The tokens are 43 characters of base64url, so that needs every one of them
   * to be a digit, which is about 1 in 10^34, and the failure is a link that says it is invalid, never a wrong token.
   */
  const confirmEmailSearchSchema = z.object({ token: z.string().min(1).optional().catch(undefined) })

  const validateConfirmEmailSearch = (
    search: Record<string, unknown> & SearchSchemaInput
  ): z.infer<typeof confirmEmailSearchSchema> => confirmEmailSearchSchema.parse(search)

  const rootRoute = createRootRoute({ component: RootLayout })

  const setupRoute = createRoute({ getParentRoute: () => rootRoute, path: '/setup', component: SetupPage })

  const loginRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/login',
    validateSearch: validateLoginSearch,
    component: LoginPage
  })

  /** Public, like the two above: the link is opened from a mail, by a visitor who may or may not be signed in. */
  const confirmEmailRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: CONFIRM_EMAIL_PATH,
    validateSearch: validateConfirmEmailSearch,
    component: ConfirmEmailPage
  })

  /**
   * The authenticated frame. Pathless (`id`, not `path`), so the guard below covers every page under it without
   * repetition, and the setup and login pages stay outside it.
   *
   * An empty session means one of two things: never signed in, or signed in and reloaded. Telling them apart takes a
   * round trip (only the service can say whether the httpOnly refresh cookie is still good), and the guard makes it:
   * `restoreSession` is one `refresh`, asked once per page load, and the guard waits for the answer before it decides
   * between the page and the login form, remembering where the admin was going.
   */
  const appRoute = createRoute({
    getParentRoute: () => rootRoute,
    id: 'app',
    component: AppShell,
    beforeLoad: async ({ location }) => {
      if (!(await restoreSession())) throw redirect({ to: '/login', search: { redirect: location.href } })
    }
  })

  const homeRoute = createRoute({ getParentRoute: () => appRoute, path: '/', component: HomePage })
  // Everything under `/settings` is a child of this one, which draws the tabs (`SettingsLayout`).
  const settingsRoute = createRoute({ getParentRoute: () => appRoute, path: '/settings', component: SettingsLayout })
  const settingsGeneralRoute = createRoute({ getParentRoute: () => settingsRoute, path: '/', component: SettingsPage })
  const auditRoute = createRoute({ getParentRoute: () => appRoute, path: '/audit', component: AuditPage })

  const registrarsRoute = createRoute({ getParentRoute: () => settingsRoute, path: '/registrars', component: RegistrarsPage })
  const registrarCreateRoute = createRoute({
    getParentRoute: () => settingsRoute,
    path: '/registrars/new',
    component: RegistrarCreatePage
  })
  const registrarEditRoute = createRoute({
    getParentRoute: () => settingsRoute,
    path: '/registrars/$id/edit',
    component: RegistrarEditPage
  })
  const providersRoute = createRoute({
    getParentRoute: () => settingsRoute,
    path: '/datacenter-providers',
    component: DatacenterProvidersPage
  })
  const providerCreateRoute = createRoute({
    getParentRoute: () => settingsRoute,
    path: '/datacenter-providers/new',
    component: DatacenterProviderCreatePage
  })
  const providerEditRoute = createRoute({
    getParentRoute: () => settingsRoute,
    path: '/datacenter-providers/$id/edit',
    component: DatacenterProviderEditPage
  })
  const gpusRoute = createRoute({ getParentRoute: () => settingsRoute, path: '/gpus', component: GpusPage })

  const clientsRoute = createRoute({ getParentRoute: () => appRoute, path: '/clients', component: ClientsPage })
  const clientCreateRoute = createRoute({ getParentRoute: () => appRoute, path: '/clients/new', component: ClientCreatePage })
  const clientDetailRoute = createRoute({ getParentRoute: () => appRoute, path: '/clients/$id', component: ClientDetailPage })
  const clientEditRoute = createRoute({ getParentRoute: () => appRoute, path: '/clients/$id/edit', component: ClientEditPage })
  const clientStatisticsRoute = createRoute({
    getParentRoute: () => appRoute,
    path: '/clients/$id/statistics',
    component: ClientStatisticsPage
  })
  const engineRoute = createRoute({ getParentRoute: () => appRoute, path: '/engines/$engine', component: EnginePage })

  const domainsRoute = createRoute({ getParentRoute: () => appRoute, path: '/domains', component: DomainsPage })
  const domainCreateRoute = createRoute({ getParentRoute: () => appRoute, path: '/domains/new', component: DomainCreatePage })
  const lanDomainCreateRoute = createRoute({
    getParentRoute: () => appRoute,
    path: '/domains/lan/new',
    component: LanDomainCreatePage
  })
  const domainDetailRoute = createRoute({ getParentRoute: () => appRoute, path: '/domains/$id', component: DomainDetailPage })
  const domainEditRoute = createRoute({ getParentRoute: () => appRoute, path: '/domains/$id/edit', component: DomainEditPage })

  const datacentersRoute = createRoute({ getParentRoute: () => appRoute, path: '/datacenters', component: DatacentersPage })
  const datacenterCreateRoute = createRoute({
    getParentRoute: () => appRoute,
    path: '/datacenters/new',
    component: DatacenterCreatePage
  })
  const datacenterDetailRoute = createRoute({
    getParentRoute: () => appRoute,
    path: '/datacenters/$id',
    component: DatacenterDetailPage
  })
  const datacenterEditRoute = createRoute({
    getParentRoute: () => appRoute,
    path: '/datacenters/$id/edit',
    component: DatacenterEditPage
  })

  const providerServersRoute = createRoute({
    getParentRoute: () => appRoute,
    path: '/datacenter-providers/$id/servers',
    component: DatacenterProviderServersPage
  })

  const serverDetailRoute = createRoute({ getParentRoute: () => appRoute, path: '/servers/$id', component: ServerDetailPage })

  const sshIdentitiesRoute = createRoute({
    getParentRoute: () => appRoute,
    path: '/ssh-identities',
    component: SshIdentitiesPage
  })

  const instancesRoute = createRoute({ getParentRoute: () => appRoute, path: '/instances', component: InstancesPage })
  const instanceCreateRoute = createRoute({
    getParentRoute: () => appRoute,
    path: '/instances/new',
    component: InstanceCreatePage
  })
  const instanceDetailRoute = createRoute({
    getParentRoute: () => appRoute,
    path: '/instances/$id',
    component: InstanceDetailPage
  })
  const instanceEditRoute = createRoute({
    getParentRoute: () => appRoute,
    path: '/instances/$id/edit',
    component: InstanceEditPage
  })

  return rootRoute.addChildren([
    setupRoute,
    loginRoute,
    confirmEmailRoute,
    appRoute.addChildren([
      homeRoute,
      settingsRoute.addChildren([
        settingsGeneralRoute,
        registrarsRoute,
        registrarCreateRoute,
        registrarEditRoute,
        providersRoute,
        providerCreateRoute,
        providerEditRoute,
        gpusRoute
      ]),
      auditRoute,
      clientsRoute,
      clientCreateRoute,
      clientDetailRoute,
      clientEditRoute,
      clientStatisticsRoute,
      engineRoute,
      domainsRoute,
      domainCreateRoute,
      lanDomainCreateRoute,
      domainDetailRoute,
      domainEditRoute,
      datacentersRoute,
      datacenterCreateRoute,
      datacenterDetailRoute,
      datacenterEditRoute,
      providerServersRoute,
      serverDetailRoute,
      sshIdentitiesRoute,
      instancesRoute,
      instanceCreateRoute,
      instanceDetailRoute,
      instanceEditRoute
    ])
  ])
}

export interface AppRouterOptions {
  /**
   * Defaults to the browser history, which is what production wants. A parameter so the tests go through this function
   * rather than around it: they need a memory history, and a router they built themselves would leave the one the app
   * actually runs on untested.
   */
  history?: RouterHistory
  /** Whether this page load has a session (`createSessionRestorer`). The guard of every authenticated page asks it. */
  restoreSession: () => Promise<boolean>
}

/**
 * The application router. Called once by `main.tsx`, and once per render by the test helper.
 *
 * ⚠️ **A page is mounted anew when its path params change** (`defaultRemountDeps`). Left to itself the router keeps the
 * component, and urql keeps the previous answer while the new one is read: a form would keep one row's values (they are
 * read once, at mount) and save them under another row's id, and a detail page would name the old row in its heading and
 * its delete dialog. A change of the search params alone keeps the page.
 */
export const createAppRouter = ({ history = createBrowserHistory(), restoreSession }: AppRouterOptions) =>
  createRouter({
    routeTree: createAppRouteTree(restoreSession),
    history,
    defaultNotFoundComponent: NotFoundPage,
    defaultRemountDeps: ({ params }) => params
  })

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
}
