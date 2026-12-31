# qpanel-admin

[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/Axiumine/qpanel-admin/badge)](https://scorecard.dev/viewer/?uri=github.com/Axiumine/qpanel-admin)
[![OpenSSF Best Practices of qPanel](https://www.bestpractices.dev/projects/17444/badge)](https://www.bestpractices.dev/projects/17444)

qPanel's only frontend: a React 19 single-page app for the one admin of the back office. It talks to four GraphQL services through
one origin and keeps no secret anywhere the browser could read it back.

Stack: Vite 8, React 19, TypeScript 6 strict, TanStack Router (code route tree), urql with `@urql/exchange-auth`, GraphQL Codegen
`client-preset`, Tailwind 4 and Radix. Tests: Vitest 5 (jsdom) and Stryker 10. Node `^26.15.1`, Yarn 4.18.1.

## Routes

| Path | Page | Guard |
|---|---|---|
| `/` | Dashboard, inside the app shell (sidebar, header, main): the figures of clients, domains, expiry, revenue, old passwords, database instances and application databases | restores the session from the refresh cookie first; with none, redirects to `/login?redirect=<where you were going>` |
| `/login` | Log in: email, password, "keep me signed in for 30 days" | none; sends the visitor to `/setup` while `setupStatus` says there is no admin |
| `/setup` | First-run setup: email, password typed twice, the setup token the service prints at boot | none; sends the visitor to `/login` once `setupStatus` says the admin exists |
| `/settings` | Settings, inside the app shell and the sidebar, under its tabs (*General*, *Registrars*, *Datacenter providers*, *GPUs*). *General*: change the password, change the email address, keep the list of ISO images | the same guard as `/` |
| `/settings/registrars` | Registrars: the list (search, sort, paging, icon thumbnails), edit and delete per row | the same guard as `/` |
| `/settings/registrars/new` | New registrar: name, website, icon | the same guard as `/` |
| `/settings/registrars/$id/edit` | Edit a registrar | the same guard as `/` |
| `/settings/datacenter-providers` | Datacenter providers: the list (search, sort, paging), the stored password masked until revealed, edit and delete per row | the same guard as `/` |
| `/settings/datacenter-providers/new` | New datacenter provider: name, website, username, password, logo, map color (only the name is required) | the same guard as `/` |
| `/settings/datacenter-providers/$id/edit` | Edit a datacenter provider: the stored password masked until revealed; an empty password field keeps it | the same guard as `/` |
| `/settings/gpus` | GPU models: a table by name (sort and filter), add, rename and delete in place | the same guard as `/` |
| `/clients` | Clients: the list (search, sort, paging, "Show archived") | the same guard as `/` |
| `/clients/new` | New client: identity, address, contacts, billing | the same guard as `/` |
| `/clients/$id` | One client: every field, archive or unarchive, delete, and its notes | the same guard as `/` |
| `/clients/$id/edit` | Edit a client | the same guard as `/` |
| `/clients/$id/statistics` | The "Statistics" tab of a client: counts, revenue, next expiry, application databases | the same guard as `/` |
| `/domains` | Domains: the list of public domains (search, sort, paging, client and registrar filters, "Expiring within"), and under it the LAN websites in a table of their own (sort, column filters, paging) | the same guard as `/` |
| `/domains/new` | New domain: name, registrar, client, expiry, price, invoicing | the same guard as `/` |
| `/domains/lan/new` | New LAN website: name, client (optional), notes | the same guard as `/` |
| `/domains/$id` | One domain or LAN website: its lines, edit, delete, and its tree of subdomains and services (add, edit, delete in place; a new subdomain with its services and database users in one save), with the database users of each subdomain (link, unlink, make in place, connection panel) and the credentials of each service | the same guard as `/` |
| `/domains/$id/edit` | Edit a domain, or a LAN website | the same guard as `/` |
| `/datacenters` | Datacenters: the list (search, sort, paging); the name and "Add or manage servers" open the datacenter's page; edit and delete per row; under it, the map | the same guard as `/` |
| `/datacenters/new` | New datacenter: name, provider (one of the list in Settings, or none), region and/or GEO Region, notes; saved, it opens the datacenter's page | the same guard as `/` |
| `/datacenters/$id` | One datacenter: its fields, its map, edit, its servers (add, edit, delete in place, each with its public, private and floating IP addresses, one per line) and its database instances | the same guard as `/` |
| `/datacenters/$id/edit` | Edit a datacenter | the same guard as `/` |
| `/datacenter-providers/$id/servers` | The servers of every datacenter of one provider, in the table of a datacenter's page (edit, delete, SSH access), and the instances with a node in one of them; opened from the provider's name in the list of datacenters | the same guard as `/` |
| `/servers/$id` | One server: its public (an IPv6 one with or without a prefix length, `/64`), private and floating IP addresses, its SSH address (port knocking, jump host), its other addresses, its host keys, its system users with their password, shell and notes, its SSH users with their ways to log in, passwords, keys, shared identities and ready-to-copy commands | the same guard as `/` |
| `/ssh-identities` | SSH identities shared by several users: the list (search, paging) with how many users have each, add, edit, delete in place | the same guard as `/` |
| `/instances` | Database instances: the list (search, sort, paging, engine, environment and datacenter filters) | the same guard as `/` |
| `/instances/new` | New instance: engine, topology, environments, TLS, SRV host (MongoDB), parameters, notes and its nodes | the same guard as `/` |
| `/instances/$id` | One instance: its fields, nodes and parameters, edit, delete, its management accounts and its application databases with their users (add, edit, delete in place, reveal a password, connection panel) | the same guard as `/` |
| `/instances/$id/edit` | Edit an instance (its engine is shown, not changed) | the same guard as `/` |
| `/engines/$engine` | One database engine (`mongodb`, `redis`, `postgres`, `mysql`, `neo4j`, `qdrant`): counts, versions, application databases | the same guard as `/` |
| `/audit` | Audit log: what was done and when, newest first (sort, action, entity and date filters, paging), each row opening its details | the same guard as `/` |
| `/confirm-email?token=…` | Confirm an email change: the page behind the link mailed to the new address | none: it works signed in or out, and never asks the session restorer |
| anything else | Page not found, with a link back | none |

The shell's header shows the signed-in email (when it is known) and two buttons: "Log out of this session" and "Sign out everywhere". The second one asks
first (an alert dialog: "Sign out everywhere?", "Every session of this account ends, this one included.", "Cancel sign-out" focused) and only the
confirm button calls `logoutAll`.

## Page notes

Every signed-in page has a **Note** button in the header, with a dot after the word when the page has a note. It opens a popup
that floats over the page: dragged by its head, resized by its corner, written on squared paper. The disk saves and closes, the
cross closes without saving, and a note saved blank is deleted. A note belongs to the page's path (`/clients/<id>`) and is kept
by the service (`savePageNote`), not in the browser. An open popup follows the admin to another page until something is typed in
it; it then stays with its page until saved or closed. The login, setup and email-confirmation pages have no note: they have no
session.

## Sign-in flows

- **Session restore.** The access token lives in memory, so a page load starts with none. The guard of every authenticated page waits for
  one `refresh` (`src/auth/restoreSession.ts`, asked once per page load) before it decides: a new access token means signed in, anything
  else (no cookie, a refusal, the rate limit, an unreachable or failing service) sends the visitor to the login page. `refresh` answers an access
  token and nothing else, so after a restore the admin is signed in without knowing who as; once the page is up the shell asks the
  resource service's `me` once (`src/auth/useIdentity.ts`) and the answer fills the session, so the header shows the email. If `me` fails
  the header shows no identity (never a placeholder) and nothing asks again.
- **Setup** (`setupAdmin(email, password, setupToken)`). Zod checks the email shape, the password policy (12 characters, at most 72
  bytes, three of four classes), that the repeated password is the same and that the token is filled in, so a typo does not spend one of
  the setup endpoint's few attempts, nor lock the only admin out. Only `password` is sent. The password fields, the setup token's too, are
  hidden at first and have a toggle that shows the text (§Password fields). The token proves that
  whoever sets the instance up controls the server: the public authorization service prints it in its log at each start while there is
  no admin (parent ADR-008). The service answers its own sentence for a policy it enforces and this form does not (the email's name part in the password), which the
  form shows. A wrong token is "The setup token is not valid. Copy it again from the log of the public authorization service." and nothing more. Setup also logs in: the token goes to the store and the
  admin to the dashboard.
- **Login** (`loginAdmin(email, password, rememberMe)`). One sentence for every refused login, "Invalid email or password. Check both and try again.", which never
  says which half was wrong and is the SPA's own text, not the service's. A 429 says to try later. After `?redirect=` is checked to be a
  path of this origin (`safeRedirect`) the admin goes back to where the guard turned them away.
- **Sign out.** "Log out of this session" calls `logout`, "Sign out everywhere" calls `logoutAll` (it needs a live access token, so an expired one is
  refreshed and the call is sent again). Either way the token store is cleared and the page is loaded afresh at `/login`, **even when
  the call fails**: a logout the server could refuse would leave a person who asked to leave looking at a signed-in screen. Only a
  `true` answer confirms it; otherwise the page is `/login?signout=unconfirmed`, which says "The server did not confirm the sign-out,
  so a session may still be open. Log in and use "Sign out everywhere" to end every session."
- **Settings** (`/settings`). Every page under it has the same tabs (`src/components/settings/SettingsLayout.tsx`): a new section is one row of its
  `SECTIONS` table and its routes as children of `settingsRoute` (`src/router.tsx`). The sidebar keeps Settings lit on all of them. *General*
  (`src/pages/SettingsPage.tsx`) is what follows. *ISO images* (`src/components/isoImages/`): the images a server can be installed
  from, each a name and an optional icon (as a registrar's), added, edited and deleted in place; one a server still names is not deleted. A server's
  form picks from them, beside its CPUs, RAM, disks (size and HDD, SATA or NVMe), RAID groups (hardware or software, RAID 0, 1, 5,
  6, 10, 50 or 60, each with its own disks), GPUs, monthly price (in EUR unless USD, GBP or CHF is chosen), renewal period, all optional, after its purchase date, from which the service counts the next renewal; the server's
  page shows them under *Server info*. *GPUs* (`src/pages/GpusPage.tsx`, `/settings/gpus`) is a tab of its own: the models a server can have,
  each a name, in a table sorted and filtered by it, added, renamed and deleted in place; one a server still has is not deleted. A server's form takes a row per model with how many of
  it (1 to 64, 16 models at most, none twice), and *Server info* writes the model alone for one and `model × N` for more. And two forms, each sent with `client.mutation(...).toPromise()`, and each emptying its
  password fields after every answer.
  - *Change password* (`changePassword(currentPassword, newPassword)`): the current password, the new one and its repeat. The new one is held
    to the services' policy before anything is sent (`checkPassword` of qpanel-common's `auth/credentials`, the same sentences, the name-part-of-the-email rule too once
    `me` has answered); the service's `WEAK_PASSWORD` says "The new password does not meet the password policy. Choose a stronger one." A toast says how many other
    sessions ended ("Password changed. Your other 2 sessions have ended."); when `signedOut` is true the service ended this one too and the
    admin leaves as for any sign-out, with a full page load to `/login`.
  - *Change email address* (`requestEmailChange(newEmail, currentPassword)`): a notice goes to the current address and a link to the new one.
    A toast says "Check <address> for a confirmation link. It expires in 24 hours. Your current address stays until you confirm." and the page
    changes nothing else: the address changes when the link is opened (`/confirm-email`).
  - Errors arrive as `extensions.code` in a 200 and end no session. Each has a sentence of the SPA's own (`src/auth/accountMessages.ts`):
    `INVALID_PASSWORD`, `WEAK_PASSWORD`, `BAD_USER_INPUT`, `MAIL_UNAVAILABLE`, `MAIL_FAILED`, `RATE_LIMITED`, and "could not, try again" for the rest.
- **Confirm email change** (`confirmEmailChange(token)`, `src/pages/ConfirmEmailPage.tsx`). The link mailed to the new address opens
  `/confirm-email?token=…`. The page reads the token into component state and takes it out of the address bar at once (the history entry is
  replaced, so it is not in the back stack either); it confirms nothing on load, because mail scanners and link previews open links nobody
  clicked, and sends the token only when the visitor presses "Confirm new email address". The service then makes the new address the
  admin's and ends every session, so the page drops the token store and the session, says "Your email address has changed. Sign in with the
  new address." and offers a plain link to `/login` (a full page load). A 400, whatever the reason, is the page's own "This link is invalid or has
  expired." with no second try; a 429 and a transport failure say to try again and keep the button, because the service deletes the token last.
  A page opened without a token, or reloaded after the address was cleaned, says the link is invalid.
- **Secrets.** The password, the setup token and the email-change token are form values and mutation variables, never cached by urql; the access token in an
  answer goes to the token store and nowhere else (the forms call `client.mutation(...).toPromise()` instead of `useMutation`, whose
  result would sit in component state). A refused password or token is emptied from its field.

## Actions: icon buttons and tooltips

Every action is an icon with no words: `IconButton` (`src/components/ui/IconButton.tsx`; the icons are inline SVG in `src/components/ui/icons.tsx`,
with no icon dependency), a square as high as a field. A new action is an `IconButton` too. Three buttons show their icon and a word instead: the one
that confirms in a popup, the one that saves a form (below, "Forms") and the two that send one off with another word, "Login" and "Send link"
(parent ADR-042).

- **Two texts.** `label` is the accessible name: the action, what it acts on and, in a row, the item ("Delete account root"; a client's note, which has
  no name, by the day it was written). `tooltip` is the shorter description ("Delete account"); without one the tooltip says the label. Neither is a
  bare verb.
- **The tooltip** (`Tooltip`, `@radix-ui/react-tooltip`) shows when the pointer rests on the button (0.3 s) and at once when the keyboard reaches it;
  Escape, a press and another tooltip close it. It is drawn at the end of `<body>`, so no table or dialog clips it, and it is never a `title`. It adds no
  `<style>` or `<script>` element, so the edge's Content-Security-Policy stays as it is.
- **Looks.** `primary` for the action a form or a page is for (save, search, apply, new, confirm), `danger` for a delete, `bare` (no border) for a
  button inside a box or beside a text (copy, the eye of a stored password) and for the cross of a popup, plain for the rest.
- **A button that belongs to a box sits in it**: the eye of a password input, the copy button of each connection output.
- **Links stay links.** An action that goes to a page is `IconButton asChild` around the link, which holds the icon.
- ⚠️ **Switched off is `aria-disabled`, not `disabled`.** A disabled element gets no pointer and no focus, so its tooltip could not be read. The button
  keeps both and stops the press: no handler runs and a submit button submits nothing. Tests use `expectOff` / `expectOn`, never `toBeDisabled`.
- **Popups** (`ConfirmDialog`) close by one cross, always at the top right corner ("Cancel deletion", "Cancel sign-out"), where focus starts, and
  have one button below, the action: its icon and a word ("Delete", "Sign out everywhere"), named after what it does ("Delete account"). There is no
  other cancel button. One Escape closes the dialog and the cross's tooltip, which stays closed when the popup opens: a pointer or the keyboard
  opens it. The button of a deletion is red; "Sign out everywhere" destroys nothing and is primary (`destroys={false}`). A toast's close button is
  a cross at its top right corner too.
- **Tests** assert each button with `expectIconButton` (`test/helpers/icons.tsx`): its icon, its look, its tooltip and no `title`; a button with a
  word (a popup's, a form's) with `expectWordButton`.

| Action | Icon |
|---|---|
| New, Add (an account, a node, a service, ...) | plus |
| Add user, New database user | person with a plus |
| Save (every form's button, with the word) | floppy disk |
| Cancel | cross |
| Edit, Rename | pencil |
| Delete, Remove (a role, a parameter, a node, a knock port, a login step, an icon, a stored secret) | trash, in the danger colour (a red button with the word "Delete" when it confirms) |
| Move node up, down | arrow up, down |
| Link a user, Unlink user | chain, broken chain |
| Reveal or show a password, Hide it | eye, eye struck through |
| Keep password (after "Remove password") | undo arrow |
| Copy | two sheets |
| Show connection, Hide connection | plug, chevron up |
| Show, Hide event details (audit log) | chevron down, chevron up |
| Previous page, Next page | chevron left, right |
| Search | magnifying glass |
| Apply filters, Clear filters | funnel, funnel struck through |
| Archive client, Unarchive client | box, box with an arrow |
| Log in, Go to the login page | arrow into a door |
| Log out | arrow out of a door |
| Sign out everywhere | screen with a cross |
| Confirm new email address | check mark |
| Send link (the email change, with the words) | envelope |

**What keeps its words** is data or a label rather than an action: the side menu, the tabs of a client and of Settings (navigation), the sortable column headers
(which have a tooltip all the same, §Sorting tables), the names
in lists, trees, details and statistics that link to their page, the other links inside a sentence (a website, "Back to the dashboard", the setup page's
"Go to the login page"), and the expiry filter's "30 days", "60 days", "90 days" and "Any time", which are the values of a choice.

## Forms

Every form is left and saved from the same two corners (parent ADR-042, `src/components/ui/FormButtons.tsx`):

- **The cross** that leaves it comes first, at the top right of its card (`FormCorner`). A form held inside another has none: the new database user of a
  subdomain has one cross for all it holds. The SSH address form's cross is in its card's heading. A form that is the page's own (a registrar, a domain, a
  datacenter) is drawn as a card.
- **The button that saves** comes last, at the bottom right (`SaveButton`): the floppy disk and "Save". Its accessible name begins with that word and says
  what is saved ("Save new server", "Save server", "Save linked user"). While it cannot be pressed it is `disabled`.
- A form that saves nothing yet says what it does instead: the email change's "Send link". Search and filters are not forms of a card: they keep their icons.

## Password fields

Every password input is a `PasswordField` (`src/components/ui/PasswordField.tsx`): login, setup (the password, its repetition and the setup token),
the two settings forms and the account and user forms. It starts hidden; the eye shows what was typed and the eye struck through hides it, each with a
tooltip that names the field ("Show setup token"). A shown password hides again after 30 seconds (`REVEAL_VISIBLE_MS`, the time of a revealed stored
secret); hiding it by hand drops that count, so the next showing has its full time. A remove button of a stored secret sits on the field's own line. ESLint refuses a password input anywhere else in `src/` (`eslint.config.js`, proved by
`test/restrictedSyntax.test.ts`). A password the service has stored is never in an input: `StoredPassword` writes it as text, masked until revealed
(below, "Datacenters, database instances and their accounts"). The rule holds everywhere: what the admin cannot edit in place is text, never a
read-only field.

## Sorting tables

Every column of data in every table can be sorted: the five lists, the audit log, the nodes of an instance, the tables of accounts and database
users, a subdomain's services and the statistics tables. Every header shows arrows (`↕` until the table is sorted by the column). The only columns
with no sort are those of buttons (actions, details), whose headers are for a screen reader alone. One header (`SortableHeader`, `src/components/ui/SortableHeader.tsx`) and one rule (`nextSort`,
`src/lists/sorting.ts`) serve them all; a new table uses them too.

| Press on a header | The column before | After |
|---|---|---|
| Click, Enter or Space | not sorted, or one of several | the only sort, ascending |
| Click, Enter or Space | the only sort | ascending, then descending, then the default order |
| the same with Shift | not in the sort | joins at the end, ascending |
| the same with Shift | in the sort | ascending, then descending in its place, then out |

- **The default order** is no column chosen, and every header shows both arrows. For a list it is the service's: by name (clients by legal name),
  Domains with "Expiring within" on soonest first, the audit log newest first. For a table sorted in the browser it is the order the rows come in:
  the nodes as saved, the other rows as the service answers them (the engines of the databases grid as the app lists them).
- **What a sorted header says.** An arrow, and its place in the sort when there is more than one. `aria-sort` is on the column of the first key
  only. The button's name says it in words ("Name, sorted ascending, priority 2 of 2"), and the tooltip explains the click and the Shift+click.
- **Lists** (the five `DataTable`s and the audit log, `useSortedPaging`) send `sort: [{ field, direction }]` in order, an empty list for the
  default. The service sorts, breaks ties and puts missing values last. Another sort goes back to page 1; a page turn, a search or a filter keeps
  the sort. A domain's "Time left" sorts by the expiry day, as "Expires" does: both headers show it, and "Expires" carries `aria-sort`.
- **Tables that have all their rows** (`FigureTable`, which the nodes table and the statistics use, `AppDatabaseGrid`, `CredentialTable`, `ServiceTable` and `GpuTable`;
  `useSortedRows`) are sorted in the browser, by the value and not the text of the cell (money by its cents). Numbers, and the numbers inside a text, compare as numbers
  (`9.6` before `17.2`); text without regard to case; a value there is none of (a dash, "Unknown") comes last in both directions; a total stays at
  the bottom; a column of the databases grid goes by databases, then users; the password column of accounts and users by whether one is stored,
  those without first. The sort lasts while the page is open. Sorting the nodes changes nothing
  else: the connection panels keep the saved order.

## Filtering tables

Every column of data in every table can be filtered too: a row of fields under the headers (`FilterRow`, `src/components/ui/FilterRow.tsx`), each
named "Filter <column>". All that is typed applies together, and with the list's search and other filters.

| Column | Field | Keeps the rows where |
|---|---|---|
| text | a text | the value contains it, whatever the case |
| one of a few values, yes or no | a choice | the value is the one chosen |
| date | from, to (days, UTC, both included) | the day is inside the range |
| number, price in euros | min, max | the number is inside the range |

- **Lists** (`toFilterInput`, `src/lists/filters.ts`) send `filter` to the service once the typing pauses (250 ms, `useSortedPaging`), from page 1.
  A date half typed or a text that is no number is left out. A client status filter on "Archived" asks for the archived clients whatever "Show
  archived" says. The export reads the list as filtered.
- **Tables that have all their rows** (`useFilteredRows`) filter in the browser, as typed. A choice offers the values the rows hold. A line with an
  open form, or with something open under it, stays whatever is typed. A total is not filtered. The databases grid counts the databases.
- Of a password only whether there is one is ever filtered.

## Narrow windows

No page scrolls sideways at 500 px or at 390 px.

- **The side menu** (`SideMenu.tsx`) stands beside the page from 768 px (Tailwind's `md`). Below that the header has an "Open menu" button and the
  menu opens over the page as a dialog (`MenuDrawer`, Radix): the focus goes to its first section and stays inside, a screen reader reads the dialog
  alone, and Escape, its cross, a click outside, a choice, another page or a window made wide close it.
- **Tables.** The lists, the audit log and the databases grid show every column in a 900 px window. Under 48rem of table width (a container query,
  `@3xl:`) the cells are closer and the text smaller. A long email address, website, action, subject or IP address is cut with an ellipsis and is whole
  in its tooltip (a line's details in the audit log write the subject and the IP address whole), and a domain's time left may take a second line.
  Under 36rem a table is **stacked** (`table.stacked`, `src/styles.css`): one row under the other, each value whole under the name of its column
  (the cell's `data-label`), the headers kept as a row of the buttons that sort and the filters wrapped under it, each under its name. Tables of accounts and users have a rule of their own ("One line
  stays one line").

## CSV export

"Export clients as CSV" and "Export domains as CSV", beside the button that adds one, save the list **as it is narrowed and sorted on the page**, every
page of it (`src/export/`). The file is read from the service at each press, 100 rows at a time; if any page fails nothing is saved and a toast says so.

- **Columns**: for a client, every field of the form, the day it was archived and the day it was made. For a domain, name, `xn--` name, registrar,
  client, expiry, price (with a point, two decimals), how often it is invoiced, days to pay, renewal and notes. No note of a client, no subdomain, no
  service, and **no secret**: neither query selects one.
- **Format**: UTF-8 with a byte order mark, commas, CRLF, every cell quoted, quotes doubled.
- **Formulas**: a cell, or a part of one after `;`, a tab or a line break (where a spreadsheet may split it), that starts with `=`, `+`, `-`, `@` or a
  tab, carriage return or full-width sign gets an apostrophe before it, so that it is read as text. A phone number such as `+39 …` is saved with it.

## Numbers, money and dates

The words of the app are English. Numbers, money, dates and times are written the browser's way: `Intl` with `navigator.languages`
(`src/lib/locale.ts`, asked each time; a tag `Intl` refuses is skipped).

- **Dates** are written in digits (`28/11/2026`, `11/28/2026`), so that no month name in another language appears among the English words, and are
  always the UTC day; the audit log shows the time to the second, marked "UTC" (`src/lib/format.ts`). A date input is the browser's own control and
  sends `YYYY-MM-DD`.
- **Quantities** (counts, statistics, "1–25 of 1,234") are grouped as the locale groups them (`formatNumber`, `countOf`). Ports, versions, ids,
  connection parameters and the words that say what a number field takes ("0 to 3650") stay as they are.
- **Money** is euro (`formatEur`: `€1,234.50`, `1.234,50 €`).
- **A price field** (`src/domains/money.ts`) takes the locale's decimal separator, with one or two decimals, and its grouping, and is filled the
  same way with two decimals; its hint and its refusal show an example the locale's way. A point also separates the decimals where it can mean
  nothing else: after plain digits (`12.50` in a locale that writes `12,50`). Groups of the wrong size, signs, symbols and a third decimal are
  refused; so is a comma where it groups thousands (`12,50` in English). The service is sent `priceCents`, made with integer arithmetic.
- **Tests** run in `en-GB` (`vitest.setup.ts`) and set another locale with `stubLocale` (`test/helpers/locale.ts`).

## Notices and errors: toasts

What was done, or could not be, is said in a toast: a copy ("Copied.", "Password copied.", "Nothing was copied." with why), a password changed, a
registrar deleted, and **every refusal and failure**: a refused save, delete, reveal, sign-in or other action, and a failed read. No page draws a
banner. `ToastProvider` (`src/components/ui/ToastProvider.tsx`, Radix Toast) sits in the root route (`RootLayout`), so every page has them, signed
in or not, and a toast stays while the admin moves between pages. A component calls `useToasts().show({ message, tone, channel })`
(`src/lib/toasts.ts`), or one of these:

| For | Use | The toast goes |
|---|---|---|
| a refused action | `useErrorToast` (`useSaveFailure` for a form, `useOneEditor().report` for a section) | when this place shows another, a new try starts or one works |
| a read with nothing left to show | `ContentError` (also `LoadFailure`, which adds "Try again"): a toast and one line in place of the content | with the line |
| a read the page can do without | `ErrorToast`: a picker's options, a filter | with the component |

- A notice goes after 6 seconds. **An error stays until it is closed**, is drawn in the danger colour and is an `alert`. Each toast has a close button,
  a cross at its top right corner; Escape closes the newest one, or the one the keyboard is on (F8 takes the keyboard to them). While an error is up
  the page has room below, so that nothing stays hidden under it (`src/styles.css`).
- There is one toast about the clipboard at a time (`channel`), and one per error sentence: a repeated refusal replaces its toast, and is read out again.
- A message is one of the app's own sentences, with names at most, and says what is wrong and what to do: never a password, a token or the service's
  text. Toasts live in memory only, so a full page load drops them.

**A refused field** has a red border and a light yellow ground, from one rule of `src/styles.css`: a control says it with `aria-invalid`, the box of
a group of controls (environments, parameters, the ways to log in, the nodes) with `data-invalid`. Its sentence stays under it. When the service's
answer names a field (a name or a label that is taken, a wrong current password or setup token) the field says it too, beside the toast
(`takenField`); an answer that could be about several fields marks none.

What stays on the page besides: the message under a field, "Loading…" lines, the button that archives a client which cannot be deleted, the link to
the login page when the admin already exists, the confirm-email page's answer with its link to the login page, "The password will be removed when
you save." and "The icon will be removed when you save.", and the connection panel's notes about the mask.

## Registrars

A tab of Settings (`/settings/registrars`), not a section of the sidebar. The pages of `registrars`, `registrar`, `createRegistrar`,
`updateRegistrar` and `deleteRegistrar` (the resource service, `src/modules/registrar/`).

- **The list** (`src/pages/RegistrarsPage.tsx`) is a TanStack Table (`src/components/ui/DataTable.tsx`) of one page of 25 rows. The table registers
  no feature: search, sort and paging are the service's work, and the page holds them in component state (`src/lists/`), so a list
  opened again starts from the first page, in the default order (§Sorting tables). Any change to the search or the sort goes back to page 1.
  The search is sent with its button, not on every key. Name, Website and Created are sortable.
- **Always the service.** The list and the edit form ask with `requestPolicy: 'network-only'`: a list drawn from urql's cache after a registrar
  was created, edited or deleted elsewhere shows the old rows, and an edit form that started from a cached copy would save the old values over
  the new ones. `deleteRegistrar` answers `true`, which names no type the cache could drop a list on, so the page asks again itself.
- **Delete** asks first (the alert dialog, "Cancel deletion" focused). `CONFLICT` is a domain that still names the registrar: "This registrar still has domains. Move or delete them first."
- **The icon.** The API takes no file upload, so the form sends `icon: { mime, base64 }`. A chosen file is checked from its type (PNG, JPEG, WebP
  or SVG) and size (128 KB, exactly) before a byte of it is read, then read once with `FileReader.readAsDataURL` into component state, and the file
  input is emptied. A PNG, JPEG or WebP is sent as the type its bytes say, not the
  one its name says, so a renamed file saves. The service checks again, from the bytes. The button of the file input is drawn as a button (`TextField`).
- **SVG.** An SVG is sent as chosen, never cut, after `DOMParser` has read it as an `svg` document. ⚠️ It can carry script: an icon is
  drawn through an `<img>` only, which runs none (parent ADR-105).
- **A square icon.** A PNG, JPEG or WebP that is not square is cut, before it is read, to the centred square whose side is its shorter one (whole pixels,
  no scaling; `src/registrars/squareIcon.ts`, `createImageBitmap` and a canvas). A square one is sent byte for byte as chosen. A cut one keeps its
  type and its transparency (JPEG and WebP at quality 0.92), is sent as the type the browser really produced (PNG where it cannot encode WebP), and
  is held to the 128 KB cap again. An animated PNG or WebP that is cut keeps one frame only. A file the browser cannot decode, or a canvas that
  fails, is "could not be read", and the icon chosen before stays. Until the file is ready the form cannot be saved, and only the last choice counts:
  a file that is ready after another was chosen, or after "Remove icon", is dropped.
- **Keep, replace, remove.** ⚠️ **Absent and `null` mean different things**: an `icon` that is absent leaves the saved
  icon alone, `null` removes it. The form's "Remove icon" sends `null`; a form that has not touched the icon sends no `icon` key at all
  (`src/registrars/iconChange.ts`). Icons are drawn as `<img src="data:...">`, so the edge's Content-Security-Policy needs `img-src 'self' data:` (the nginx phase).
- **Errors** are one fixed sentence per code (`src/registrars/messages.ts`): `BAD_USER_INPUT`, `CONFLICT` (the name is taken, or a domain names the
  registrar), `NOT_FOUND` (deleted from another tab). Never the service's text.

## Clients and their notes

The pages of `clients`, `client`, `createClient`, `updateClient`, `archiveClient`, `unarchiveClient`, `deleteClient` and the three note operations
(the resource service, `src/modules/client/`). The list works as the registrars' does (`DataTable`, `SearchBox`, `Pagination`, `network-only`), with a
"Show archived" toggle: archived clients are left out unless it is on, and turning it on or off starts again from the first page.

- **The form** is rendered from one list, `src/clients/fields.ts`: 23 fields in four groups (identity, address, contacts, billing). The detail page
  renders its lines from the same list, and a test keeps the list and the `Client` query's selection in step. Every input has `autoComplete="off"`: this is
  a back office, and the browser's idea of "email" is the admin's own. The Italian terms keep an English label and carry the Italian name in the hint:
  `pec` is "Certified email (PEC)", `sdiCode` "SDI code (e-invoicing)", `taxCode` "Tax code (codice fiscale)", `vatNumber` "VAT number (partita IVA)".
- **Validation** (`src/clients/schemas.ts`) is the service's, rule for rule, so that the form says what is wrong beside the field instead of one sentence
  for the whole form: every text trimmed, a blank one becomes `null`, the length caps of the service's columns, an email in the admin table's shape and in
  lower case, a country code of two letters in upper case, an IBAN without spaces in upper case once its ISO 7064 mod-97 check passes
  (`src/clients/iban.ts`, the service's function). The Italian codes are free text with a cap: foreign clients have none, so none is ever refused. The
  service checks everything again.
- **Italian checks** (`src/clients/italian.ts`): while the country code is `IT`, a VAT number (partita IVA), a tax code (codice fiscale) or an SDI code
  that fails qpanel-common's rule (`catalogues/italian`) gets a warning under its field as it is typed. A warning refuses nothing: the client is saved
  as typed.
- **Every field is sent, always.** `updateClient` reads an absent field as "leave it" and a `null` as "clear it", and the form is the whole truth about the
  client, so an emptied field is sent as `null`.
- **Archive** keeps the client, its domains and its notes, and leaves it out of the list. **Delete** asks first; a client that holds domains answers
  `CONFLICT`, and the page says "This client holds domains: archive it instead." with an "Archive client instead" button right there (not for a client that is archived).
- **Notes** (newest first, as the service answers them; in italic, as every note shown anywhere, `NoteText`): add one (the form empties when it is saved), edit one in place, delete one after a confirm.
  A refusal is said in a toast. `updateClient`, the archive calls and every note call are followed by a new read of the client.
- **Errors** are one fixed sentence per code (`src/clients/messages.ts`), never the service's text.

## Domains, subdomains and services

The pages of `domains`, `domain`, `createDomain`, `updateDomain` and `deleteDomain` (the resource service, `src/modules/domain/`), the "Domains" section
of a client's page (`Client.domains`), and the tree on a domain's page (`src/modules/subdomain/` and `src/modules/service/`). The list works as the clients' does (`DataTable`, `SearchBox`, `Pagination`, `network-only`), and a change of
search, sort or filter starts again from the first page.

- **Filters**: a client, a registrar (both a `SearchPicker`, as on the form below, with "All" first while nothing is typed, so that a chosen filter
  can be taken off; the client list includes archived clients) and "Expiring within": the presets 30, 60 and 90 days,
  a number field (0 to 3650) and "Any time". The service includes the domains that have already expired. With no sort chosen the page names none:
  the service orders by name, or soonest expiry first while the filter is on. A sort the admin chose is kept.
- **Columns**: the name (as a person reads it, `unicodeName`; the A-label is the link's tooltip when the two differ), registrar (its icon before the
  name; the icons are one query of their own, `RegistrarIcons`, so that no row carries one, and the list does not wait for it), client (a link), the
  day it expires, the time left (a green bar of the share of a year left, full from 365 days and empty once expired, before a badge: red once expired,
  amber from 30 days out, "Expires today" counts as amber) and the price in euro with how often it is invoiced, or "Free" for a price of 0.
- **The form** takes the name as a U-label or an A-label (`müller.de` or `xn--mller-kva.de`) and sends the A-label, normalised as the service does
  (`src/domains/dns.ts`: trim, lower case, `URL.parse` for the IDNA conversion, at least two labels, 63 per label, 253 in all, a TLD that is not all
  digits). The price is typed in euro the locale's way (§Numbers, money and dates) and sent as `priceCents` with integer arithmetic
  (`src/domains/money.ts`: a float would turn `1.15` into 114 cents). Every field is sent, always, as on the clients' form; a blank note is `null`. The edit form is filled with the
  readable name only when that rule reads it back as the stored one, else with the `xn--` form (a middle dot, an emoji).
- **The registrar and the client** are chosen by typing (`SearchPicker`, `src/components/ui/`): an ARIA combobox that asks `registrars` or `clients`
  with `search`, 250 ms after the last key, and lists the first 100 matches by name (it says when there are more). The form leaves archived clients out. The
  arrows move, Enter chooses, Escape and leaving the field put the chosen name back. The list is read only while it is open. The saved registrar and
  client are shown by the names the domain came with, so an archived holder stays.
- **Delete** asks first and says what goes with the domain: its subdomains and services.
- **LAN websites** (parent ADR-111) are domains of `kind` `LAN`: `LanDomains` under the list (`domains(kind: LAN)`), `LanDomainForm`, and the same
  detail page with its client and notes alone. A service of one has no "Billed on its own" switch. A client's page lists them apart from its
  domains. The CSV export, the expiry filter and the dashboard figures are the public domains' only: the service answers them so.
- **The tree** (`DomainTree`, on `/domains/$id`) is the one `domain(id)` answers: the subdomains (the FQDN as a person reads it, the A-label as its
  tooltip, an environment badge, notes). Each subdomain has two titled parts. **Services**, with "Add service" at its top right, is a table
  (`ServiceTable`) of one column per value: name, server with its datacenter, host, port, price, invoiced, days to pay and notes, a dash where a
  service has none, a rule between the lines, sorted by any column in the browser. **Databases** lists the database users the subdomain uses, each
  with its connection strings under its line (the password masked until revealed). Add, edit and delete
  work in place and are each followed by a new read of the domain. One form is open at a time: opening another drops the first (and what was typed
  in it). A domain with none says "No subdomains yet.", but not under the form of a new one. A delete asks first (a subdomain's confirm says its services go with it) and a refusal is said in a toast.
- **A label** is typed as the service takes it (`staging`, `api.staging`, an IDN label too) and sent as its A-label; the FQDN it makes with the domain is
  checked at 253 characters (`subdomainSchema(domain.name)`). **`@` is the domain itself**: its name is the domain's, and the tree shows it
  with no mark of its own. An empty environment is sent as `null`. In the tree a subdomain's name is a link to `https://<fqdn>`, in a new
  tab.
- **A new subdomain** (`SubdomainCreateForm`) is filled in whole and saved once (`createSubdomain`, all or nothing): label, environment, notes,
  services, existing database users to link and new ones (on a database of an instance, or on a new one named there). Each service and user is
  filled in a form of its own (the same fields and rules as elsewhere) and listed (`ServiceSummary` for a service: name, server, `host:port` from
  `src/domains/address.ts`, billing line, notes; a new user with its roles), with a button that takes it out
  again; nothing is sent before the save. While such a form is open the subdomain cannot be saved, so that nothing typed there is dropped unnoticed. A new user's password stays in the
  form's state until the save and is shown nowhere.
- **What a new subdomain is refused for before the save** (`src/domains/drafts.ts`). The service names no entry when it refuses, so each form refuses
  what it can know, beside the field: a service name already listed (Name); the host and port of a listed service on the same server (Port;
  `localhost` is `127.0.0.1`, an IPv6 address is one however it is written, and a service without a host or a port never clashes); a new database
  named like one of the instance's, or like one another listed user makes (Database name); a username the chosen database has, or another listed user
  of it (Username). Names are compared exactly, as the database does. A user cannot be linked twice. What the form cannot know (a label taken, an
  address taken elsewhere) is the service's `CONFLICT`, whose sentence names everything that may be taken.
- **A service's server and address** are optional. The server is chosen from `servers` (the first 100, by datacenter and name, each written
  "server (datacenter)"; the saved one is added when it is not among them), shown once the list is there so that the saved choice is selected (until
  then, and if it cannot be read, the form keeps what was saved). With no server at all the select gives way to "No servers yet. Add one on a
  datacenter's page.", whose link opens the datacenters. "IP or localhost" (the schema's `host`) is `localhost`, an IPv4 or an IPv6 address
  (`normalizeServiceHost`), and needs a server. A port on a chosen server needs it too, in both forms ("Enter the IP or localhost it listens on: a
  port on a server needs one.", beside the field). Server, address and port together are unique: the service answers `CONFLICT`.
- **A service's web address, version and repository** (`url`, `version`, `repositoryUrl`) are optional. The forms check them with
  qpanel-common's `catalogues/service`: the address is http or https with no user name or password, the version 1 to 100 characters, the
  repository an http or https URL with no user name or password, an ssh URL with no password, or `git@host:path`. The services table has
  a column for each; an http or https address with no user name is a link that opens in a new tab (`WebLink`), to the address as the URL parser spells
  it; anything else is text.
- **A service's billing** is one group: the switch "Billed on its own" decides, and the price, how often and the days to pay are in the form only
  while it is on. Off, the three are sent as `null` (which clears them on an edit), whatever the hidden fields hold; on, all three are checked
  and sent. The service answers `BAD_USER_INPUT` for a partial group, which the form cannot make.
- **Errors** are one fixed sentence per code (`src/domains/messages.ts`), never the service's text; `CONFLICT` is "A domain with this name already
  exists.". A `NOT_FOUND` on creating a subdomain or a service means its parent is gone, and says so.
- **Credentials of a service** (`ServiceCredentials`, parent ADR-039): the key button on a service's line opens them under that line, one service at
  a time. A credential has a kind (control panel, SFTP, FTP, API key, other), a label (unique in the service), an optional address, username and
  notes, and a secret. The address is `http`, `https`, `ftp`, `ftps` or `sftp` and never carries a username or a password (`isCredentialUrl`,
  `src/domains/credentialSchema.ts`). The secret is masked, revealed or copied by `revealSecret` alone and write-only in the form: an edit sends it
  only when something was typed. They come with the domain (`Domain.subdomains.services.credentials`), so every change reads the domain again.
  Sentences: `src/domains/credentialMessages.ts`.
- **Database users of a subdomain** (`SubdomainDatabases`, under each subdomain of the tree): the application database users it uses, in a table
  with one line each (`CredentialTable`): user, roles, password (`StoredPassword`), database, instance (a link, with its engine) and the line's
  buttons (connection, edit, unlink). Edit gives the line's place to
  `EditLinkedUserForm`: the user's form (`AccountForm variant="user"`) and the name of its database, each saved by its own button. "Link existing user" chooses an
  instance, then one of its users (listed under their database); "New database user" chooses an instance, then a database of it or "New database", which
  is made as soon as its name is saved and then chosen, then makes the user and links it. A user made and not linked (the link was refused) closes the
  form and a toast says so, so that the user is never made twice. Unlinking asks nothing: it only ends the subdomain's use of the user. Every change is followed
  by a new read of the domain. Sentences: `src/databases/messages.ts`.

## How the client talks to the services

`src/api/client.ts` builds one urql client with `cacheExchange`, then `authExchange`, then `mapExchange`, then `fetchExchange`.

- **Endpoints.** Four paths (`VITE_GRAPHQL_ENDPOINT_*`, defaults in `src/api/endpointPaths.ts`) on the page's own origin: nginx makes it one
  origin in production and the Vite proxy in development. That is what lets the httpOnly `SameSite=Strict` refresh cookie travel
  (`credentials: 'include'`) with no CORS. Each operation picks its service with a `CTX_*` constant from `src/api/endpoints.ts`.
- **Access token.** `Bearer access:<token>`, held in a module variable (`src/api/tokenStore.ts`), sent only to endpoints that check it.
- **Tabs** (`src/api/tabLink.ts`). Every tab presents the same refresh cookie, and each rotation ends the access token of the one before,
  so one tab refreshes at a time (the Web Locks API, lock `qpanel:refresh`) and sends the new token to the others over a
  `BroadcastChannel` (`qpanel:session`), in memory only. A signed-in tab takes it as it arrives; a tab that waited for the lock takes it
  instead of rotating again. A tab that leaves its session (sign-out, or a session that ended) tells the others over the same channel,
  with a message that carries nothing, and each of them leaves too, with a full page load to `/login`. Any other message is ignored, and a
  tab that has signed out takes no token. A browser without these APIs behaves as a single tab: it refreshes when it needs to.
- **Refresh.** An operation answered with 498 or `UNAUTHENTICATED`, or sent with no token at all, runs the `refresh` mutation (cookie
  `refresh_token`) and is retried. A 409 `REFRESH_RACE_RETRY` retries the refresh three times, after 250 ms, 1 s and 3 s, because the
  answer can arrive before the winner's new cookie does; lost every time, the session is kept (`src/api/refreshAccessToken.ts`, shared
  with the session restore).
- **Refresh breaker** (`src/api/refreshBreaker.ts`): one refresh in flight at a time. After a 429, a transport failure, a 500, 502,
  503 or 504, or a race lost to the end, the breaker opens for 1 s, doubling to 30 s, and the session is kept; success, or the browser's
  `online` event, resets it.
- **Session end.** 401, 412, 499 or `FORBIDDEN` from a service that needs a session, or a refresh the server refuses, clears the token and
  loads `/login` as a full page (`src/auth/leaveSession.ts`), which also drops the urql cache.
- **Method.** POST only (`preferGetMethod: false`): every service runs Apollo `csrfPrevention`.

## Error reports

Off unless the build has `VITE_SENTRY_DSN`; without it nothing is started and nothing is sent (parent `docs/adr/`, ADR-028).

- **What is heard** (`src/reporting/startReporting.ts`): uncaught errors, unhandled rejections and what a React error boundary catches
  (printed to the console too). No default Sentry integration runs: no breadcrumbs, no page address, no console, request or storage
  capture, no tracing, no replay.
- **What leaves** (`src/reporting/withholdText.ts`): the class of each error (its causes too), how it was caught, and the stack frames
  in files of the app's own origin, without query or fragment. No message or other text: the event is rebuilt from that list of fields.
  A frame whose file a message names is dropped, so a line of a message can never pass as a frame. To learn why something failed,
  reproduce it and read the console.
- **Where it goes**: `POST /sentry-tunnel` on the app's own origin, with no cookie and no referrer. nginx forwards it to the Sentry
  address it is given (parent `nginx/README.md`) and to nothing until then. `yarn dev` forwards nothing.

## Environment

Copy `env.example` to `.env` (gitignored) and fill it in. Print key names only: `grep -oE '^[A-Za-z_0-9]+' .env`.

| Key | Used by | What |
|---|---|---|
| `PORT` | Vite dev server | 3141 |
| `VITE_GRAPHQL_ENDPOINT_*` | bundle | the four endpoint paths, optional: the defaults match the services |
| `DEV_PROXY_TARGET_*` | Vite dev server only | where `yarn dev` forwards each endpoint; required for `yarn dev` |
| `VITE_SENTRY_DSN` | bundle | optional: turns error reporting on ("Error reports") |
| `VITE_MAP_TILE_URL` | bundle | the tiles of the datacenter map (`{z}`, `{x}`, `{y}`), OpenStreetMap's when empty; another server needs its origin in nginx's `img-src` |
| `VITE_SENTRY_ENVIRONMENT` | bundle | the environment a report is filed under, `development` when empty |
| `VITE_APP_VERSION` | bundle | the installed release tag (`v1.2.3`), shown beside the app's name in the menu and on the sign-in pages; set by a deploy (parent `ops/deploy/`), nothing is shown when it is empty or not a release tag |

Every `VITE_` value is compiled into the public bundle: never put a secret in one (Semgrep refuses the obvious names).

The tests need no setting: whatever a `VITE_` variable holds is public.

## Commands

| Command | What |
|---|---|
| `yarn dev` | Vite dev server on 127.0.0.1:3141, with the four services proxied |
| `yarn build` | codegen, type-check, `vite build` |
| `yarn codegen` | regenerate `src/gql/` from `schema/*.graphql` and `src/api/operations/` |
| `yarn typecheck` | `tsc --noEmit` over `src/`, `test/` and the configs |
| `yarn lint` / `yarn lint:check` | eslint and prettier, writing / checking |
| `yarn test` | Vitest |
| `yarn test:cov` | Vitest with 100% on statements, branches, functions and lines, then `scripts/coverage-audit.mjs` |
| `yarn semgrep` / `yarn semgrep:ci` | native Semgrep over `src/`, vendored rules in `semgrep/` |

`yarn test:mutation` is for CI on a `v*` tag only.

## Datacenters, database instances and their accounts

The pages of the resource service's `datacenter`, `dbInstance` and `dbAccount` modules. The two lists work as the domains' does (`DataTable`,
`SearchBox`, `Pagination`, `network-only`; search, sort and every filter start again from the first page). Deleting a datacenter that still hosts nodes
or servers is `CONFLICT`: "This datacenter still hosts instance nodes or servers. Move or delete them first." Deleting an instance asks first and says its nodes and its accounts,
passwords included, go with it; an application database that still uses it is `CONFLICT`.

- **Provider.** A select of the datacenter providers of Settings (`/settings/datacenter-providers`), or none: there is no free text.
  It lists the first 100 by name and always the saved one. A provider a datacenter names cannot be deleted ("A datacenter still uses
  this provider."). A provider's password is write-only on its form, as an account's, and shown only by `revealSecret` (`StoredPassword`).
  A provider may have a **logo**, chosen as a registrar's icon is (the same checks and square cut), shown beside its name in the
  lists, on a datacenter's page and in the map's popup (`useProviderLogos`); and a **color** (a box, then a color input and a "Hex code" field that takes a pasted `#rrggbb` or `#rgb`, `#` optional) that paints
  its datacenters' points on the map. Datacenters on the very same coordinates hide one another, so each of their points shows every
  color of that spot, in equal slices; a datacenter with no color counts there as the map's own color.
- **Region and GEO Region.** A datacenter needs one of the two, or both. "GEO Region" (`GeoRegionField`) searches OpenStreetMap through the
  service on its button or Enter, never while typing (their usage policy), and keeps the chosen place's name and coordinates.
- **The flag.** The list and the datacenter's page show the flag of the country before the GEO Region's name (`GeoPlaceName`).
- **The map** (`DatacenterMap`, Leaflet, under the list) has a marker per datacenter with a GEO Region; its popup names its servers and opens
  it. After every move or zoom, once the map has rested half a second, the centre and zoom level are saved in the database, and the map opens
  there next time, on any machine. Tiles come from `VITE_MAP_TILE_URL`, OpenStreetMap's by default.
- **A datacenter's page** (`DatacenterDetailPage`, `/datacenters/$id`) shows its fields (the note in italics), the button that edits it and its
  servers. A datacenter with a GEO Region has, at the side of its card, a square map of its point (`DatacenterSiteMap`), zoomed and moved while
  the pointer is on it; its centre and zoom level are saved per datacenter, and forgotten when the datacenter's coordinates change. The GEO
  Region follows the flag of its country, told from the coordinates in the browser (`countryFlags.ts`: nothing is asked of a server). The list reaches it from the name and from the row's "Add or manage servers" button; a new datacenter opens on it, and the edit form
  goes back to it.
- **The instances of a datacenter** (`DatacenterInstances`, on its page under the servers): every instance with a node there, asked with
  `dbInstances(idDatacenter)`, with the columns, sort and column filters of the instance list, read only. A link to another datacenter of an
  instance opens that page with nothing carried over.
- **A server's hardware** (the server form, `src/servers/hardware.ts`): the machine's model; the kind of CPU, which every server says
  (virtual: vCPUs; physical: sockets, cores and threads per CPU, all required), and the one CPU model; disks with a model, a PCIe
  generation (NVMe) or a link speed (SATA); network cards with their ports, port speed and model.
- **Servers** (`DatacenterServers`, on a datacenter's page, `src/modules/server/` of the service): the machines services run on.
  A table (the picture of its ISO image, then its name with its note in italics under it, its CPUs, RAM, first disk with the capacity of all disks, and the day it was added), sorted, filtered and paged by the service, `network-only`; a server is added and edited in a
  form above the table, one at a time, and deleted after a confirm. A name is unique in its datacenter; a server a service still runs on, or that
  another server is reached through, cannot be deleted. The name and the key button of a row open the server's page
  ([SSH access](#ssh-access-of-a-server)). That page edits the server too: a pen beside its name opens the same form. Sentences:
  `src/servers/messages.ts`.

- **The instance list** has a "Datacenter" column: the names of the datacenters of the instance's nodes, each once, in the order of the nodes,
  with commas between them (`datacentersOf`, `src/instances/labels.ts`), each a link to the datacenter's page. They are told apart by id, so two
  datacenters that share a name are named twice. A long list wraps inside its column.
- **MySQL partial revokes** is a switch above the parameters of a MySQL instance. On, the parameters hold `partialRevokes` as the boolean "Yes",
  which is what the connection strings read; off, they do not hold it.
- **A Redis instance that moves to "Redis Cluster"** while it has databases under an index other than `0` gets a warning that names them: a cluster
  has database `0` only. The save is not stopped, and the service does not refuse it either.
- **The instance form** keeps the engine fixed after the instance is created (the edit page shows it and sends no `engine`). The topologies on offer are
  the engine's (`src/instances/engines.ts`, the service's table), each under the engine's own name for it (the form, the list and the instance page):

  | Engine | Topologies, in the order of the picker |
  |---|---|
  | MongoDB | Standalone, Replica set, Sharded cluster |
  | PostgreSQL | Standalone, Primary with standbys, High-availability cluster |
  | MySQL | Standalone, Source with replicas, Cluster (InnoDB, Galera, NDB) |
  | Redis | Standalone, Master with replicas, Sentinel, Redis Cluster |
  | Neo4j | Standalone, Cluster |
  | Qdrant | Standalone, Distributed cluster |

  Changing the engine puts a topology the new engine lacks back on standalone, and clears the role of every node and the name.
- **The name** (`replicaSetName`) exists for a MongoDB replica set ("Replica set name") and for Redis Sentinel ("Master name": the name the Sentinels
  know the master by, `mymaster` in the connection outputs when empty). **The SRV host** is MongoDB's. Anywhere else the field is not shown, on the form
  or on the instance page, and is sent as `null`, whatever a hidden field holds.
- **The environments** are four switches (`EnvironmentsField`): an instance serves one or more of them, and a new one starts with none on, so one
  has to be chosen ("Choose at least one environment."). They are sent in the order of the form. The list and the instance page name every environment of
  an instance, and the list's environment filter keeps each instance that serves the one chosen. In the statistics, "Shared" counts the databases and users
  of the instances that serve more than one environment.
- **A node's IP** left blank is the server's address. When the server has none, the form does not send the node: each blank IP says "This server has no
  IP address: write one.", the service's own rule (it answers `BAD_USER_INPUT`). The form knows the addresses of the servers its pickers have listed
  (the first 100 of a datacenter); for any other, and while a list is loading, the service still judges.
- **A standalone instance has one node**, whatever the engine: the form offers no second one. Several already there (the topology was switched, or
  the instance was saved so before) stay, with a field error over the nodes, and are not sent until one is left.
- **A node's role** is a choice, "No role" or one of those of the engine and topology (`src/instances/nodeRoles.ts`). The service keeps free text, so the
  list is the web app's. Where failover is automatic, which node is primary changes by itself, so no such role is offered there. A Neo4j cluster
  offers both: primary and secondary are what a server is set up to host.

  | Layout | Roles (with the saved value where the label does not say it) |
  |---|---|
  | MongoDB replica set | Data node (`data`), Arbiter, Hidden member (`hidden`), Delayed member (`delayed`) |
  | MongoDB sharded cluster | mongos router (`mongos`), Config server (`config`), Shard member (`shard`), Arbiter, Hidden member, Delayed member |
  | PostgreSQL primary with standbys | Primary, Standby (`replica`), Proxy |
  | PostgreSQL high-availability cluster | Data node (`data`), Witness, Proxy |
  | MySQL source with replicas | Source (`primary`), Replica, Router |
  | MySQL cluster | Data node (`data`), Arbitrator, Router |
  | Redis master with replicas | Master, Replica |
  | Redis Sentinel | Data node (`data`), Sentinel |
  | Neo4j cluster | Primary, Secondary |

  Every standalone, a Redis Cluster and a distributed Qdrant cluster (its nodes are peers) have none, and the form then shows no role field. Changing the topology clears each role the new one does not
  offer; changing the engine clears them all. A saved role the list lacks (an old one, or free text) is not lost: its node keeps offering it while the
  engine and topology are the saved ones, even where there is no other role, so that saving keeps it. The instance page shows the engine's label for a
  role, or the saved text for one the engine does not know.
- **The nodes** are 1 to 50 rows (datacenter, host, port, role), added, removed (never the last one) and moved up or down; the order is kept. Hosts are
  written as the service writes them (`normalizeHost` in `src/domains/dns.ts`: lower case, an IPv4 or IPv6 literal as it is, else a host name of valid labels
  with one final dot dropped; no port, scheme or path). The datacenter pickers list the first 100 datacenters, and add the instance's own when it is
  not among them.
- **The parameters** are key and value rows, each a text, a number or a yes-or-no; the form sends the flat object the service stores (at most 4096 bytes of
  JSON, a key used once, a key a letter and up to 63 letters, digits or underscores). Never put a password there.
- **The accounts** (`InstanceAccounts`, on `/instances/$id`) are a table with one line each (`CredentialTable`): user, roles, password,
  authentication database (MongoDB) or host part (MySQL), notes (only when some account has any) and the line's buttons (connection, edit, delete).
  Accounts are added, edited and deleted in place, one form open at a time (an edited account's line gives way to the form), each change followed by a
  new read of the instance. Roles come from `ROLE_CATALOGUES` of `@axiumine/qpanel-common` (a picker of the engine's catalogue and a free field);
  one the catalogue does not know is allowed and shown with a warning. The authentication database is MongoDB's, the host part is MySQL's.
- **One line stays one line** (`CredentialTable`, every table of accounts and users). No cell wraps, a revealed password excepted (below). The
  columns of text share the width the password and the buttons leave (the roles take the most, then the username; a linked user's database
  and instance the least), so that every column is in sight from a 900 px window up with nothing revealed; a text longer than its room is cut
  with an ellipsis and is whole in its tooltip (`OneLine`). **Roles are never cut** (`RoleLine`): the chips that fit whole are drawn, then
  how many more there are (`+3`). The line's tooltip says them all, a screen reader reads them all, and the count follows the width
  (`ResizeObserver`). A role the catalogue does not know is marked, with a warning sign in front of the line. Under 48rem of table width (a
  container query, as in "Narrow windows") the table is closer and smaller, and a credential with no password shows no buttons. A linked
  user's engine stands whole beside the instance's name, which is cut first; in a cell with no room for both it is in the name's tooltip. The
  line's buttons stay at the right edge, should a table ever be wider than its room. What stands across the table (the connection panel, an
  edit form, a refusal) is as wide as the part that is seen and stays in it.
- **Passwords are write-only.** No query returns one: an account has `hasPassword` and `secretId`. On the form an empty password field means "no change"
  (no `password` key is sent), a typed one replaces the stored one, and "Remove password" sends `null`, hiding the field meanwhile so that what is shown is what
  is sent. The field is emptied after every attempt and never filled from the service.
- **A stored password** (`StoredPassword`, `src/components/instances/StoredPassword.tsx`). Wherever an account or an application database user is
  listed (the instance page, and the users of a subdomain in the domain tree) its password is text showing `********`, never a field, with an eye and a
  copy button beside it. The eye calls `revealSecret(secretId)` with `client.mutation(...).toPromise()` (never `useMutation`, and a mutation is never
  cached), keeps the value in component state, writes it in the line, and drops it after 30 seconds, on the eye again and when the component goes. The
  copy button copies without showing: it asks for the value (one reveal each press: audited, and counted against the rate limit), writes it to the
  clipboard and keeps it nowhere; a shown password is copied as it is, with no request. A toast says "Password copied.", or "Nothing was copied." with
  why. While shown, the value is a text of the page only (`translate="no"`), never in an attribute, a log, a URL, an error, a toast or storage; tests
  use an obviously fake value. It is written whole, never cut, with its spaces as they are: its column grows to hold it on one line, up to the
  room a password may take of its table (its width less 48rem, and 8rem at least), and a longer one goes on in the lines below, the other columns
  giving way. "Hidden again after 30 seconds." is its tooltip, and is read out with it. A credential with no stored password says "No password
  stored", with both buttons off (a narrow table leaves them out).
- **A refused reveal** is said under the line: `RATE_LIMITED` (or a 429) is "Too many reveals. Wait a minute."; a secret that is gone and any other
  failure have a fixed sentence of their own.
- **qpanel-common** is a dependency, and the SPA may import only its browser-safe folders, `auth/*`, `catalogues/*` and `connection/*` (ADR-010): ESLint's
  `no-restricted-imports` (`eslint.config.js`) and a selector for dynamic `import()` refuse every other subpath and the bare package name, proved by
  `test/restrictedImports.test.ts`.
- **Errors** are one fixed sentence per code (`src/datacenters/messages.ts`, `src/instances/messages.ts`, `src/accounts/messages.ts`), never the service's text.

## SSH access of a server

`ServerDetailPage` (`/servers/$id`, parent ADR-039) reads one query, `SshServer`, `network-only`, and asks it again after every change.
Components are in `src/components/ssh/`, the rules, sentences and command inputs in `src/ssh/`.

- **IP addresses** (`ServerIpTable`, rows of `src/servers/ipRows.ts`): every address of the public, private and floating lists in one
  table with its version, its type and, for a public one, its reverse DNS name. IPv4 first and then IPv6, each by its value; every column
  sorts and filters in the browser.

- **SSH address** (`SshEndpointCard`, `SshEndpointForm`): host, port, "Reached through" (directly, or an SSH user of another server, asked
  from `SshJumpUsers` each time the form opens), and the port knock: ordered ports with their protocol, an optional closing sequence, the pause
  between knocks and how long the port stays open. The closing sequence and the times exist only with a knock, and go with its last port.
- **Ways to log in** (`LoginsEditor`): any one way is enough, and the steps of a way are asked in order (public key, password, one-time
  code, Kerberos (GSSAPI), host-based), as sshd's `AuthenticationMethods`. The rules are qpanel-common's (`catalogues/ssh`), checked before the save.
- **Each way has its own password, one-time code secret and note** (parent ADR-043), edited in the way's box and shown in its box on the
  user's card, where the password's line stands for a way that asks a password or stores one. A saved way is sent with its id, which is what keeps its secrets: a secret left empty stays, the trash beside it sends
  `null`, and a way left out of the list is deleted with what it stores. What is typed in each way is checked by `sshWaySchema`
  (`readWays`, `SshUserForm`), and the problems show under the fields of that way.
- **System users** (`SystemUsers`, `SystemUserForm`): the accounts of the server's operating system, a list apart from the SSH users,
  each with an optional password, shell (`/bin/bash`, `/bin/sh`) and notes. A table with one line each (`LineTable`), every column sorted
  and filtered in the browser. One form at a time, in the line's place; the password is write-only and behaves as every stored one.
- **Users and keys** (`SshUsers`, `SshUserCard`, `SshKeys`): any number of users, each with any number of keys (key file, security key
  or passkey, certificate). One form at a time in each list; a user's keys stay in reach while its form is open.
- **Secrets** (a way's password and one-time code secret; a key's private key, passphrase and PIN) behave as every stored password: masked,
  revealed or copied by `revealSecret` alone (`StoredSecret`, `useSecretReveal`), write-only in the forms, emptied after every attempt, and
  removed only by asking ("Remove …", sent as `null`).
- **Commands** (`SshCommands`, `src/ssh/outputs.ts`): the knock of each host, one `ssh` command per way to log in and an `~/.ssh/config`
  block, built in the browser by qpanel-common's `connection/ssh`. They hold no secret. On a server with other addresses a `<select>` chooses the
  one the commands are written for: its host and port replace the endpoint's, the knock and the jump hosts stay.
- **Send knock** (`KnockButtons`): for a server that knocks and is reached directly, the commands of a user have a button that has qPanel
  send the opening sequence and, when there is one, a button for the closing one (`knockServer`). The packets go to the stored main
  address, whatever address the commands are written for. Success only says they were sent. While one sequence of a server is being sent
  its buttons are off under every user, so two sequences cannot mix; a refusal that comes after the commands were closed is a toast.
- **Other addresses** (`SshAddressesCard`, shown once the server has an SSH address): a private network, a VPN, IPv6. At most eight, ordered,
  each with a label unique on the server; the whole list is edited and saved at once (`setSshAddresses`). Deleting the SSH address deletes them.
- **Host keys** (`SshHostKeysCard`): a pasted public key line (`ssh_host_ed25519_key.pub`; the service drops its comment) is shown with its type
  and the fingerprint the service computes. They are public: copied and deleted, never revealed. With an SSH address recorded, the card also gives
  the `known_hosts` lines to copy: one for each key, naming every address of the server (`knownHostsLines` of qpanel-common).
- **Shared identities** (`/ssh-identities`, `SshIdentitiesPage`; `UserIdentities` on a user's card): the same fields as a user's key, held once and
  linked to many users. The page shows how many users have each, and the service refuses to delete one that is linked. On a user's card one is
  linked, found by searching its label, or unlinked (`setSshUserIdentities` sends the whole list, at most sixteen), and the commands use a linked
  identity's key file as they use the user's own.

## Application databases, their users and connection panels

**Qdrant has no users** (`src/instances/words.ts`, `ENGINE_WORDS`): an account of a Qdrant instance, management or application, is one API key,
so the pages call its `username` "Key name" and its `password` "API key", in the forms, the tables, the reveal and copy buttons, the connection
panel and the refusals. It has no authentication database and no host part, and its application databases are **collections**. Every other
engine says user, password and database. The service's fields keep their names, and the Neo4j and Qdrant connection outputs are qpanel-common's.

The resource service's `appDatabase` module. `AppDatabases` (on `/instances/$id`, under the management accounts) lists the instance's databases, each with
its users: add, rename and delete a database, add, edit and delete a user, one form open at a time, each change followed by a new read of the instance.
A database's buttons, "Add user" first, stand at the top right of its card.
Under them the card says which subdomains use the database ("Used by", `DatabaseSubdomains`: each a link to its domain's page, a subdomain
once whatever the number of its users; the service answers them as `AppDatabase.subdomains`).
Deleting a database says its users, their passwords and their subdomain links go with it.

- **A database's name** is checked against its engine before the service is asked (`src/databases/schemas.ts`, the service's rules): PostgreSQL up to 63
  bytes, MySQL up to 64 characters, MongoDB up to 63 bytes with no space and none of `/ \ . " $ * < > : | ?`, Neo4j 3 to 63 ASCII letters, digits,
  `.` and `-` that start with a letter and not with `system` (sent in lower case), a Qdrant collection up to 255 characters with none of
  `< > : " / \ | ? *` and no control character, Redis an index `0` to `15`; a NUL is refused everywhere. A Redis Cluster has database `0` only: the form of a new database starts with it, says why, and takes nothing else, and a rename takes
  only `0` too (a database saved there under another index stays until it is renamed). A name the instance already has is `CONFLICT` ("A database with
  this name already exists on the instance.").
- **A user** has the fields of a management account (`AccountForm variant="user"`): username, authentication database (MongoDB), roles,
  host part (MySQL), write-only password, notes. Each database lists its users in a table of its own, the same as the accounts'
  (`CredentialTable`, `credentialColumns`).
- **The connection panel** (`useConnectionDisclosure`: a "Show connection" button on every line of accounts and users, on the instance page and in a
  subdomain's table, and the panel in a row of its own under that line; on a domain's page the panels are open from the start,
  `connectionsOpen`, and the button closes them)
  asks the service for the credential's connection data (`dbAccount(id)` or `appDatabaseUser(id)`: engine, topology, nodes in order, TLS, SRV host,
  parameters, never a password), maps it (`src/connection/describe.ts`; the engine and the topology in lower case) and hands it to
  qpanel-common's `buildConnectionOutputs`. The library knows nothing of node roles, so the SPA chooses the nodes: of a MongoDB sharded cluster with a
  node marked `mongos`, only those routers; of a Redis Sentinel deployment with a node marked `sentinel`, only those Sentinels; otherwise every node.
  The order is the instance's.
- **First node or By role** (`ConnectionPanel`, the library's `nodeChoice`): which nodes the outputs name, and in what order. "First node"
  is the default and keeps the instance's order; "By role" puts the node that takes writes first and never names a witness or an arbiter.
  The choice lasts while the panel is open, and is there only where it changes an output (`hasNodeChoice`).
- **A MongoDB SRV host** (`src/connection/outputs.ts`). The library writes `mongodb+srv` alone for an instance that has one, so the SPA asks it twice.
  The connection through the nodes is always shown, first, exactly as for an instance with no SRV host (`mongodb://`, `tls=true` and `MONGODB_TLS`
  when the instance uses TLS, `tls=false` when it does not, `mongosh` with `--host`). When an SRV host is saved, what the library writes with it follows in each group, each
  output labelled "(SRV)"; one whose text is already shown (the create script) is not listed again. One reveal puts the password in both. If the
  library can write only one of the two, that one is shown.
- **The outputs.** Every output is shown grouped by kind (connection strings, commands, environment variables, code, create
  script), each in a box with its copy button inside it. **It is masked by default**: the password is `********`. "Reveal password" calls
  `revealSecret(secretId)` as a stored password's eye does, rebuilds every output with the value, and hides it again after 30 seconds, on "Hide password", when the panel closes and when the
  component goes. A user with no stored password says so and shows the masked outputs only. The query is `network-only`, so the nodes are the current ones.
- **Copy gives what works, revealed or not.** An output that carries the password (the library's `secret` flag) is copied with it. While the panel is
  masked, Copy calls `revealSecret` (each press is one reveal: audited, and counted against the rate limit), puts the value in that one output and
  writes it to the clipboard; the screen stays masked. When the password is shown, Copy takes what is shown and asks for nothing. When it cannot be had,
  **nothing is copied**, never the masked text, and a toast says "Nothing was copied." with why. A credential with no stored password copies the mask and
  says to replace it. An output without a password is copied as it is. The browser takes a clipboard write only from inside a click, so the write starts at
  once and is handed the text as a promise (`ClipboardItem`, `src/lib/clipboard.ts`; a browser without it gets `writeText` when the text is ready). The
  last Copy pressed is the one that counts: an earlier one that ends late, or one still waiting when the panel closes, writes nothing
  (`src/lib/useCopyNotice.ts`).
- **Where the plaintext is**: in `useSecretReveal`'s state (`client.mutation(...).toPromise()`, never `useMutation`), in the outputs built from it on
  each render, which nothing keeps, and, for a Copy of a masked output, in that call alone (`read`) on its way to the clipboard. It never reaches the
  urql cache, a log, an error, a URL or storage. Tests use `FAKE_PASSWORD`.
- **Errors** are one fixed sentence per code (`src/databases/messages.ts`), never the service's text.

## Audit log

`/audit` reads the resource service's `audit` module and writes nothing. The events are listed newest first until a column is chosen
(§Sorting tables), 25 to a page (`auditEvents`, `network-only`): when (UTC, to the second), the action, what it is about (entity type
and id) and the address it came from; a button on each row opens the
subject and the IP address in full, the user agent and the event's facts as a name and value list, every value rendered as text. The filters (`src/audit/filter.ts`) are sent together
with "Apply filters": any number of actions (the choices are `auditActions`), an entity type and an entity id (exact, trimmed), and a first and a
last UTC day, both included; a first day after the last is refused before the service is asked. New filters start again from the first page. Errors
are one fixed sentence each (`src/audit/messages.ts`).

## Statistics

Three pages read the resource service's `stats` module and write nothing, every time they are opened (`network-only`): the service counts again on
each call. Money is whole euro cents, shown in euro.

- **The dashboard** (`/`): the headline counts; the domains expired and expiring within 30, 60 and 90 days (counted from today, UTC; each window
  includes the shorter ones and none includes an expired domain); the passwords unchanged for more than 12 months, of management accounts, of
  application database users and in all (counts only); yearly recurring and one-off revenue, per registrar (domains only) and for the
  top clients; the instances and nodes of each engine, which links to that engine's page; the application databases and users of each engine in each
  environment, "Shared" being the instances that serve more than one.
- **A client's statistics** (`/clients/$id/statistics`, a tab beside "Details"): its counts and revenue, the domain that expires next, and the
  application databases linked to its subdomains.
- **An engine** (`/engines/$engine`, the engine in lower case): instances, nodes, datacenters, management accounts and clients using it, the
  instances of each version ("Unknown" for those with none recorded) and the application databases per environment. An address naming no engine
  says so and asks nothing.

The tables can be sorted (§Sorting tables). The charts are `BarList` (`src/components/stats/`): bars drawn in CSS, one colour, every value
written beside its bar, in the service's order. There is no chart library.
Errors are one fixed sentence each (`src/stats/messages.ts`).

## GraphQL schemas and codegen

`schema/*.graphql` are committed copies of the four services' schemas (printed from their source on 2026-11-27, the resource one again on
2026-11-30 from the service's commit `e159339`); codegen reads them instead of a running service, so it works offline and in CI.
Documents live in `src/api/operations/<service>/`. `yarn codegen` writes one directory per service under `src/gql/` (`gql.ts`, `graphql.ts`,
`index.ts`), all committed.

## Gates

The local hooks (`.githooks/`, armed by `yarn install`: its `postinstall` sets `core.hooksPath`) do the light work; the tests run in
`.github/workflows/gates.yml`, on `runner4` (owner, 2026-12-22):

- `pre-commit`: secret guard, lint and format of the staged files.
- `pre-push`: lint and format of the whole tree, type-check.
- A pull request, `main` and a `v*` tag: lint and type-check again, plus Semgrep and trivy.
- A pull request alone: the tests with coverage (100 on all four metrics). They do not run again on `main` or on a tag (parent ADR-096).
- A `v*` tag: plus mutation (score 100) and Qodana (parent ADR-057; there is no local Qodana gate), which reads the coverage report of the
  pull request run that tested the tagged tree.

No hook runs a test or a scan, so run `yarn test:cov` yourself before a push. CI runs on `runner4`, the owner's dedicated CI server, a Dependabot pull request included.

**In CI the mutation run is a job of its own.** `checks` runs every other gate, then `qodana`, then `mutation` mutates the whole of
`src/` in one job, asking a score of 100. The job `gates`, the one a pull request requires, passes only if all of them did.

A change that only adds or edits Markdown runs no gate and no CodeQL analysis in CI, and lint alone in `pre-push` (workspace
ADR-085, `.githooks/docs-only.sh`). A `*.md` under `src/`, `test/`, `migrations/`, `sql/` or `redis/`, a new root `README*` or
`LICENSE*`, and anything in doubt runs every gate.

Never lower a threshold, never exclude a file from Stryker or coverage (`coverage-exempt.txt` takes exact paths with a reason), never skip
a gate. The traps of this repo are in [`docs/traps.md`](./docs/traps.md); what every change must know is in [`CLAUDE.md`](./CLAUDE.md).

## Security

Report a vulnerability in private: see [`SECURITY.md`](./SECURITY.md).

## License

AGPL-3.0-or-later (parent ADR-047): the full text is in [`LICENSE`](./LICENSE).

The agent skills vendored under `.agents/` (linked from `.claude/`) are not part of the application and keep their own licences:
read the `LICENSE` files inside each skill.
