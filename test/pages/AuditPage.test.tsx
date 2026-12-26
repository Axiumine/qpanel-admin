import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { act } from 'react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { AUDIT_ACTIONS_UNAVAILABLE, AUDIT_LOAD_UNAVAILABLE, AUDIT_RANGE_REVERSED } from '@/audit/messages'
import { IconChevronDown, IconChevronUp, IconFilter, IconFilterOff } from '@/components/ui/icons'

import { auditActions, auditEvent, auditEvents, auditPage } from '../helpers/audit'
import { fill, press, tick } from '../helpers/forms'
import type { GraphQLCall, GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectIconButton } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { pressHeader, sortableColumns, sortedColumns } from '../helpers/sorting'

const callsOf = (calls: readonly GraphQLCall[], name: string) => calls.filter((call) => call.operationName === name)
const listCalls = (calls: readonly GraphQLCall[]) => callsOf(calls, 'AuditEvents')

const waitForCalls = async (calls: readonly GraphQLCall[], count: number) => {
  await waitFor(() => {
    expect(listCalls(calls)).toHaveLength(count)
  })
}

/** What the page asks for when nothing is chosen. */
const NO_FILTER = { actions: [], entityType: null, entityId: null, from: null, to: null }
const FIRST_PAGE = { filter: NO_FILTER, sort: [], limit: 25, offset: 0 }

/** The page with its list and its actions in. */
const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ AuditEvents: auditPage(auditEvents(9, 2)), AuditActions: auditActions(), ...replies })
  const rendered = await renderRoute('/audit')
  await screen.findByRole('table', { name: 'Audit log events' })
  await screen.findByRole('checkbox', { name: 'secret_revealed' })

  return { stub, ...rendered }
}

const table = () => screen.getByRole('table', { name: 'Audit log events' })
/** The cells of the rows of the table, without its header row and its filters. */
const cells = () =>
  within(table())
    .getAllByRole('row')
    .slice(2)
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    )

const toggleDetails = (id: number, verb: 'Show' | 'Hide' = 'Show') => {
  press(`${verb} details of event ${String(id)}`)
}

describe('the audit log page', () => {
  it('shows the log in the shell, and asks for its first page and its actions', async () => {
    const { stub } = await open()

    expect(screen.getByRole('heading', { level: 1, name: 'Audit log' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Audit log' })).toHaveClass('font-semibold')
    expect(listCalls(stub.calls)).toHaveLength(1)
    expect(listCalls(stub.calls)[0]).toMatchObject({
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: FIRST_PAGE
    })
    expect(listCalls(stub.calls)[0]?.variables).toStrictEqual(FIRST_PAGE)
    expect(callsOf(stub.calls, 'AuditActions')).toHaveLength(1)
    expect(callsOf(stub.calls, 'AuditActions')[0]).toMatchObject({ url: ENDPOINT.adminResource })
    expectIconButton(screen.getByRole('button', { name: 'Apply filters' }), 'Apply filters', IconFilter, 'primary')
    expectIconButton(screen.getByRole('button', { name: 'Clear filters' }), 'Clear filters', IconFilterOff)
  })

  it('asks the service again each time it is opened, for the log and for the actions', async () => {
    const { stub, router } = await open()

    await act(() => router.navigate({ to: '/' }))
    await act(() => router.navigate({ to: '/audit' }))

    await waitForCalls(stub.calls, 2)
    await waitFor(() => {
      expect(callsOf(stub.calls, 'AuditActions')).toHaveLength(2)
    })
  })

  it('says it is loading until the service has answered, and shows no table', async () => {
    stubGraphQL({ AuditEvents: { pending: true }, AuditActions: auditActions() })
    await renderRoute('/audit')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the audit log…')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByText('No events found.')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('says nothing of loading, of a failure or of emptiness once the events are there', async () => {
    await open()

    expect(screen.queryByText('Loading the audit log…')).not.toBeInTheDocument()
    expect(screen.queryByText('No events found.')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('says its own sentence when the log cannot be read, and shows no table', async () => {
    stubGraphQL({ AuditEvents: refusedWithCode('INTERNAL', 'a message of the service'), AuditActions: auditActions() })
    await renderRoute('/audit')

    expect(await screen.findByRole('alert')).toHaveTextContent(AUDIT_LOAD_UNAVAILABLE)
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the audit log…')).not.toBeInTheDocument()
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
  })

  it('says so when the actions cannot be listed, offers none of them, and still shows the log', async () => {
    stubGraphQL({ AuditEvents: auditPage(auditEvents(9, 2)), AuditActions: refusedWithCode('INTERNAL', 'a message') })
    await renderRoute('/audit')

    expect(await screen.findByRole('alert')).toHaveTextContent(AUDIT_ACTIONS_UNAVAILABLE)
    expect(await screen.findByRole('table', { name: 'Audit log events' })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  })

  it('offers no action while the service has not listed them', async () => {
    stubGraphQL({ AuditEvents: auditPage(auditEvents(9, 2)), AuditActions: { pending: true } })
    await renderRoute('/audit')

    await screen.findByRole('table', { name: 'Audit log events' })
    expect(screen.getByRole('group', { name: 'Actions' })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  })

  it('keeps the hidden text of a header inside the area the table scrolls in', async () => {
    await open()

    expect(table().parentElement).toHaveClass('relative', 'overflow-x-auto')
  })

  it('offers each action of the service, none chosen', async () => {
    await open({ AuditActions: auditActions('admin_setup', 'password_changed', 'secret_revealed') })

    const boxes = within(screen.getByRole('group', { name: 'Actions' })).getAllByRole('checkbox')
    expect(boxes.map((box) => box.closest('label')?.textContent)).toEqual(['admin_setup', 'password_changed', 'secret_revealed'])
    for (const box of boxes) expect(box).not.toBeChecked()
  })

  describe('the events', () => {
    it('lists them in the order the service gave, with when, what, about what and from where', async () => {
      await open({
        AuditEvents: auditPage([
          auditEvent(3, {
            occurredAt: '2026-11-28T14:05:09.987Z',
            action: 'secret_revealed',
            entityType: 'secret',
            entityId: 'sec-7'
          }),
          auditEvent(2, { action: 'master_key_rewrapped', entityType: 'secret', entityId: null, ip: null }),
          auditEvent(1, { action: 'login_failed', entityType: null, entityId: null })
        ])
      })

      expect(
        within(table())
          .getAllByRole('columnheader')
          .map((header) => header.textContent)
      ).toEqual(['When↕', 'Action↕', 'About↕', 'IP address↕', 'Details'])
      expect(cells()).toEqual([
        ['28/11/2026, 14:05:09 UTC', 'secret_revealed', 'secret sec-7', '192.0.2.3', ''],
        ['28/11/2026, 09:30:02 UTC', 'master_key_rewrapped', 'secret', '—', ''],
        ['28/11/2026, 09:30:01 UTC', 'login_failed', '—', '192.0.2.1', '']
      ])
      expect(within(table()).getByText('28/11/2026, 14:05:09 UTC')).toHaveAttribute('datetime', '2026-11-28T14:05:09.987Z')
    })

    it('cuts what is long in a row, whole in its tooltip, and writes it whole in the details', async () => {
      await open({
        AuditEvents: auditPage([auditEvent(3, { action: 'secret_revealed', entityType: 'secret', entityId: 'sec-7', ip: null })])
      })
      const [when, action, about, ip, button] = within(table())
        .getAllByRole('cell')
        .filter((cell) => cell.closest('tbody') !== null)

      for (const cell of [when, action, about, ip, button]) expect(cell).toHaveClass('px-2', 'py-2')
      for (const header of within(table()).getAllByRole('columnheader')) expect(header).toHaveClass('px-2', 'py-2')
      expect(within(table()).getByRole('columnheader', { name: 'About' })).toHaveClass('font-semibold')
      expect(when).toHaveClass('whitespace-nowrap')
      expect(button).toHaveClass('text-right')
      expect(action?.firstElementChild).toHaveAttribute('title', 'secret_revealed')
      expect(about?.firstElementChild).toHaveClass('truncate')
      expect(about?.firstElementChild).toHaveAttribute('title', 'secret sec-7')
      expect(ip?.firstElementChild).toHaveAttribute('title', '—')
      toggleDetails(3)
      expect(screen.getByText('About: secret sec-7')).toBeInTheDocument()
      expect(screen.getByText('IP address: —')).toBeInTheDocument()
    })

    it('says nothing of emptiness of an empty page of a log that has events', async () => {
      await open({ AuditEvents: auditPage([], 25) })

      expect(screen.queryByText('No events found.')).not.toBeInTheDocument()
    })

    it('says there is none, under a table with only its header', async () => {
      await open({ AuditEvents: auditPage([]) })

      expect(screen.getByText('No events found.')).toBeInTheDocument()
      expect(cells()).toEqual([])
    })
  })

  describe('the details of an event', () => {
    const FACTS = auditPage([
      auditEvent(2, { detail: { newEmail: 'new@example.test', endedSessions: 3, rememberMe: false, nested: { a: 1 } } }),
      auditEvent(1, { detail: {}, userAgent: null })
    ])

    it('are closed until asked for', async () => {
      await open({ AuditEvents: FACTS })

      const button = screen.getByRole('button', { name: 'Show details of event 2' })
      expect(button).toHaveAttribute('aria-expanded', 'false')
      expectIconButton(button, 'Show event details', IconChevronDown)
      expect(screen.queryByText(/User agent/)).not.toBeInTheDocument()
      expect(screen.queryByText('newEmail')).not.toBeInTheDocument()
    })

    it('show the user agent and each fact as a name and its value in text, for that event only', async () => {
      await open({ AuditEvents: FACTS })

      toggleDetails(2)

      const list = screen.getByText('newEmail').closest('dl') as HTMLElement
      expect(list).toHaveAttribute('aria-label', 'Details of event 2')
      expect(
        within(list)
          .getAllByRole('term')
          .map((term) => term.textContent)
      ).toEqual(['newEmail', 'endedSessions', 'rememberMe', 'nested'])
      expect(
        within(list)
          .getAllByRole('definition')
          .map((definition) => definition.textContent)
      ).toEqual(['new@example.test', '3', 'false', '{"a":1}'])
      expect(screen.getByText('User agent: Browser 2')).toBeInTheDocument()
      expect(screen.getByText('IP address: 192.0.2.2')).toBeInTheDocument()
      expect(screen.queryByText('No further details.')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Hide details of event 2' })).toHaveAttribute('aria-expanded', 'true')
      expectIconButton(screen.getByRole('button', { name: 'Hide details of event 2' }), 'Hide event details', IconChevronUp)
      expect(screen.getByRole('button', { name: 'Show details of event 1' })).toHaveAttribute('aria-expanded', 'false')
    })

    it('render a value as text, never as markup', async () => {
      await open({ AuditEvents: auditPage([auditEvent(1, { detail: { newEmail: '<img src=x onerror=alert(1)>' } })]) })

      toggleDetails(1)

      expect(screen.getByRole('definition')).toHaveTextContent('<img src=x onerror=alert(1)>')
      expect(screen.getByRole('definition').querySelector('img')).toBeNull()
    })

    it('say there is nothing more for an event without facts, and a dash for a missing user agent', async () => {
      await open({ AuditEvents: FACTS })

      toggleDetails(1)

      expect(screen.getByText('No further details.')).toBeInTheDocument()
      expect(screen.getByText('User agent: —')).toBeInTheDocument()
      expect(screen.queryByRole('term')).not.toBeInTheDocument()
    })

    it('close again', async () => {
      await open({ AuditEvents: FACTS })
      toggleDetails(1)

      toggleDetails(1, 'Hide')

      expect(screen.queryByText('No further details.')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Show details of event 1' })).toHaveAttribute('aria-expanded', 'false')
    })
  })

  describe('filtering', () => {
    // A form the browser sends itself loads the page afresh, and with it goes the access token and everything typed.
    it('keeps the browser from sending the form itself', async () => {
      await open()

      const sentByTheBrowser = fireEvent.submit(screen.getByRole('form', { name: 'Filter the audit log' }))

      expect(sentByTheBrowser).toBe(false)
    })

    it('asks nothing until the form is sent', async () => {
      const { stub } = await open()

      tick('login_failed')
      fill('Entity type', 'admin')
      fill('From (UTC)', '2026-11-01')

      expect(listCalls(stub.calls)).toHaveLength(1)
    })

    it('asks for what is chosen: the actions ticked, the entity trimmed and the days', async () => {
      const { stub } = await open()
      tick('login_failed')
      tick('admin_setup')
      fill('Entity type', '  admin ')
      fill('Entity id', ' 1 ')
      fill('From (UTC)', '2026-11-01')
      fill('To (UTC)', '2026-11-30')

      press('Apply filters')

      await waitForCalls(stub.calls, 2)
      expect(listCalls(stub.calls)[1]?.variables).toStrictEqual({
        filter: {
          actions: ['login_failed', 'admin_setup'],
          entityType: 'admin',
          entityId: '1',
          from: '2026-11-01',
          to: '2026-11-30'
        },
        sort: [],
        limit: 25,
        offset: 0
      })
    })

    it('leaves out an action that was unticked', async () => {
      const { stub } = await open()
      tick('login_failed')
      tick('admin_setup')
      tick('login_failed')

      expect(screen.getByLabelText('admin_setup')).toBeChecked()
      expect(screen.getByLabelText('login_failed')).not.toBeChecked()
      press('Apply filters')

      await waitForCalls(stub.calls, 2)
      expect(listCalls(stub.calls)[1]?.variables).toMatchObject({ filter: { actions: ['admin_setup'] } })
    })

    it('holds the entity texts to the lengths the service takes', async () => {
      await open()

      expect(screen.getByLabelText('Entity type')).toHaveAttribute('maxlength', '64')
      expect(screen.getByLabelText('Entity id')).toHaveAttribute('maxlength', '128')
      expect(screen.getByLabelText('From (UTC)')).toHaveAttribute('type', 'date')
      expect(screen.getByLabelText('To (UTC)')).toHaveAttribute('type', 'date')
    })

    it('refuses a first day after the last one without asking the service, and drops the sentence once it is put right', async () => {
      const { stub } = await open()
      fill('From (UTC)', '2026-11-30')
      fill('To (UTC)', '2026-11-01')

      press('Apply filters')

      expect(screen.getByRole('alert')).toHaveTextContent(AUDIT_RANGE_REVERSED)
      // Both days are wrong together: the first says why, the two are drawn as refused.
      expect(screen.getByLabelText('From (UTC)')).toHaveAccessibleDescription(AUDIT_RANGE_REVERSED)
      expect(screen.getByLabelText('From (UTC)')).toBeInvalid()
      expect(screen.getByLabelText('To (UTC)')).toBeInvalid()
      expect(screen.getByLabelText('To (UTC)')).not.toHaveAccessibleDescription()
      expect(listCalls(stub.calls)).toHaveLength(1)

      fill('To (UTC)', '2026-11-30')
      press('Apply filters')

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.getByLabelText('From (UTC)')).toBeValid()
      expect(screen.getByLabelText('To (UTC)')).toBeValid()
      await waitForCalls(stub.calls, 2)
      expect(listCalls(stub.calls)[1]?.variables).toMatchObject({ filter: { from: '2026-11-30', to: '2026-11-30' } })
    })

    it('empties the form and shows everything again on Clear filters, and drops a refusal', async () => {
      const { stub } = await open()
      tick('login_failed')
      fill('Entity type', 'admin')
      fill('Entity id', '1')
      press('Apply filters')
      await waitForCalls(stub.calls, 2)
      fill('From (UTC)', '2026-11-30')
      fill('To (UTC)', '2026-11-01')
      press('Apply filters')
      expect(screen.getByRole('alert')).toHaveTextContent(AUDIT_RANGE_REVERSED)

      press('Clear filters')

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.getByLabelText('login_failed')).not.toBeChecked()
      expect(screen.getByLabelText('Entity type')).toHaveValue('')
      expect(screen.getByLabelText('Entity id')).toHaveValue('')
      expect(screen.getByLabelText('From (UTC)')).toHaveValue('')
      expect(screen.getByLabelText('To (UTC)')).toHaveValue('')
      await waitForCalls(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toStrictEqual(FIRST_PAGE)
    })
  })

  describe('the filters of the columns', () => {
    it('asks once, when the typing pauses, with them beside the filter of the form', async () => {
      const { stub } = await open()

      fill('Filter When from', '2026-11-01')
      fill('Filter When to', '2026-11-30')
      fill('Filter Action', 'secret')
      fill('Filter About', 'admin 1')
      fill('Filter IP address', '10.0.')

      expect(listCalls(stub.calls)).toHaveLength(1)
      await waitForCalls(stub.calls, 2)
      expect(listCalls(stub.calls)[1]?.variables).toEqual({
        ...FIRST_PAGE,
        filter: {
          ...NO_FILTER,
          occurredAt: { from: '2026-11-01', to: '2026-11-30' },
          action: 'secret',
          about: 'admin 1',
          ip: '10.0.'
        }
      })
    })
  })

  describe('sorting', () => {
    const sortAsked = async (calls: readonly GraphQLCall[], count: number) => {
      await waitForCalls(calls, count)

      return listCalls(calls)[count - 1]?.variables.sort
    }

    it('offers every column but the details one, and shows no sort while the order is the default one', async () => {
      await open()

      expect(sortableColumns(table())).toEqual(['When', 'Action', 'About', 'IP address'])
      expect(sortedColumns(table())).toEqual([])
    })

    it('asks the service for the field of the column that is pressed, and that one alone', async () => {
      const { stub } = await open()

      for (const [index, [words, field]] of (
        [
          ['When', 'OCCURRED_AT'],
          ['Action', 'ACTION'],
          ['About', 'ENTITY'],
          ['IP address', 'IP']
        ] as const
      ).entries()) {
        pressHeader(table(), words)

        expect(await sortAsked(stub.calls, index + 2)).toEqual([{ field, direction: 'ASC' }])
        expect(sortedColumns(table())).toEqual([[words, '▲', 'ascending']])
      }
    })

    it('asks for several columns in the order they were added with Shift+click', async () => {
      const { stub } = await open()
      pressHeader(table(), 'Action')
      await sortAsked(stub.calls, 2)
      pressHeader(table(), 'When', true)
      await sortAsked(stub.calls, 3)

      pressHeader(table(), 'When', true)

      expect(await sortAsked(stub.calls, 4)).toEqual([
        { field: 'ACTION', direction: 'ASC' },
        { field: 'OCCURRED_AT', direction: 'DESC' }
      ])
      expect(sortedColumns(table())).toEqual([
        ['When', '▼2', null],
        ['Action', '▲1', 'ascending']
      ])
    })

    it('starts again from the first page, and keeps the sort when the page turns or the filters are sent', async () => {
      const { stub } = await open({ AuditEvents: auditPage(auditEvents(40, 25), 40) })
      press('Next page')
      await sortAsked(stub.calls, 2)

      pressHeader(table(), 'Action')
      await sortAsked(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({ offset: 0 })
      fireEvent.click(await screen.findByRole('button', { name: 'Next page' }))
      expect(await sortAsked(stub.calls, 4)).toEqual([{ field: 'ACTION', direction: 'ASC' }])
      expect(listCalls(stub.calls)[3]?.variables).toMatchObject({ offset: 25 })
      fill('Entity type', 'admin')
      press('Apply filters')

      expect(await sortAsked(stub.calls, 5)).toEqual([{ field: 'ACTION', direction: 'ASC' }])
      expect(listCalls(stub.calls)[4]?.variables).toMatchObject({ offset: 0 })
    })
  })

  describe('paging', () => {
    const PAGES = { AuditEvents: auditPage(auditEvents(40, 25), 40) }

    it('says which events these are, and turns the page forwards and back', async () => {
      const { stub } = await open(PAGES)
      expect(screen.getByText('1–25 of 40')).toBeInTheDocument()

      press('Next page')

      await waitForCalls(stub.calls, 2)
      expect(listCalls(stub.calls)[1]?.variables).toStrictEqual({ ...FIRST_PAGE, offset: 25 })

      fireEvent.click(await screen.findByRole('button', { name: 'Previous page' }))

      await waitForCalls(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toStrictEqual(FIRST_PAGE)
    })

    it('starts again from the first page when the filters are sent', async () => {
      const { stub } = await open(PAGES)
      press('Next page')
      await waitForCalls(stub.calls, 2)
      fill('Entity type', 'admin')

      press('Apply filters')

      await waitForCalls(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({ filter: { entityType: 'admin' }, offset: 0 })
    })
  })
})
