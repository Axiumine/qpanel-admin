import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconPen, IconPlus, IconTrash } from '@/components/ui/icons'
import {
  DOMAIN_GONE,
  SERVICE_DELETE_UNAVAILABLE,
  SERVICE_GONE,
  SERVICE_REFUSED,
  SERVICE_SAVE_UNAVAILABLE,
  SERVICE_TAKEN,
  SUBDOMAIN_DELETE_UNAVAILABLE,
  SUBDOMAIN_EXISTS,
  SUBDOMAIN_GONE,
  SUBDOMAIN_REFUSED,
  SUBDOMAIN_SAVE_UNAVAILABLE
} from '@/domains/messages'
import { REPOSITORY_URL_MESSAGE, SERVICE_URL_MESSAGE } from '@/domains/schemas'
import { SERVER_OPTIONS_UNAVAILABLE } from '@/servers/messages'

import { domainReply, serviceRow, subdomainRow } from '../helpers/domains'
import { fill, press, tick } from '../helpers/forms'
import type { GraphQLCall, GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectDeleteAnswers, expectFormCross, expectIconButton, expectSaveButton } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { serverOptions } from '../helpers/servers'
import { findErrorToast } from '../helpers/toasts'

const callsOf = (calls: readonly GraphQLCall[], name: string) => calls.filter((call) => call.operationName === name)

const waitForCalls = async (calls: readonly GraphQLCall[], name: string, count: number) => {
  await waitFor(() => {
    expect(callsOf(calls, name)).toHaveLength(count)
  })
}

/** Every request but the one the pickers of servers make. */
const asked = (calls: readonly GraphQLCall[]) => calls.filter((call) => call.operationName !== 'ServerOptions')

const choose = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

/** The page of `dom-1` with this tree, the first answer being the first read and the second the read after a change. */
const open = async (subdomains: readonly unknown[], replies: GraphQLReplies = {}, after?: readonly unknown[]) => {
  const stub = stubGraphQL({
    Domain:
      after === undefined ? domainReply({ subdomains }) : [domainReply({ subdomains }), domainReply({ subdomains: after })],
    ServerOptions: serverOptions(),
    ...replies
  })
  const rendered = await renderRoute('/domains/dom-1')
  await screen.findByRole('heading', { level: 1, name: 'müller.de' })

  return { stub, ...rendered }
}

const tree = () => within(screen.getByRole('region', { name: 'Subdomains' }))
const subdomainItem = (fqdn: string) => tree().getByRole('heading', { level: 3, name: fqdn }).closest('li') as HTMLElement
/** The part of a subdomain that holds its services, and the table in it. */
const servicesRegion = (fqdn = 'label1.müller.de') => screen.getByRole('region', { name: `Services of ${fqdn}` })
const servicesTable = (fqdn = 'label1.müller.de') => screen.getByRole('table', { name: `Services of ${fqdn}` })
/** The line of a service, found by its name. */
const serviceLine = (name: string) => within(servicesTable()).getByRole('rowheader', { name }).closest('tr') as HTMLElement
const queryServiceLine = (name: string) => screen.queryByRole('rowheader', { name })
/** What each cell of a service's line says, but for the cell of its buttons. */
const valuesOf = (name: string) => [...serviceLine(name).children].slice(0, -1).map((cell) => cell.textContent)
const confirm = async (title: string) => {
  fireEvent.click(
    within(await screen.findByRole('alertdialog', { name: title })).getByRole('button', {
      name: `Delete ${title.slice('Delete this '.length, -1)}`
    })
  )
}

/** What a subdomain made with its fields alone sends beside them. */
const NOTHING_MORE = { services: [], idAppDatabaseUsers: [], newDatabaseUsers: [] }

const SERVICES = [
  serviceRow('sub-1', 1, {
    name: 'api',
    idServer: null,
    host: null,
    port: 8080,
    url: null,
    version: null,
    repositoryUrl: null,
    priceCents: 550,
    invoiceFrequency: 'MONTHLY',
    paymentTermsDays: 15,
    notes: 'Behind the proxy.'
  }),
  serviceRow('sub-1', 2, { name: 'web' })
]

const TWO = [
  subdomainRow(1, SERVICES, { environment: 'STAGING', notes: 'The staging area.' }),
  subdomainRow(2, [], { label: 'xn--mnchen-3ya', fqdn: 'xn--mnchen-3ya.xn--mller-kva.de', unicodeFqdn: 'münchen.müller.de' })
]

describe('the tree of a domain', () => {
  describe('what it shows', () => {
    it('says there are no subdomains yet, and offers to add one', async () => {
      await open([])

      expect(tree().getByRole('heading', { level: 2, name: 'Subdomains' })).toBeInTheDocument()
      expect(tree().getByText('No subdomains yet.')).toBeInTheDocument()
      expect(tree().queryByRole('list')).not.toBeInTheDocument()
      expect(tree().getByRole('button', { name: 'Add subdomain' })).toBeInTheDocument()
      expect(screen.queryByLabelText('Label')).not.toBeInTheDocument()
    })

    it('does not say so under the open form of the first one, and says it again when that is cancelled', async () => {
      await open([])

      press('Add subdomain')
      expect(screen.getByLabelText('Label')).toHaveFocus()
      expect(screen.getByLabelText('Label')).toBeInTheDocument()
      expect(tree().queryByText('No subdomains yet.')).not.toBeInTheDocument()
      press('Cancel subdomain form')

      expect(tree().getByText('No subdomains yet.')).toBeInTheDocument()
    })

    it('lists each subdomain as a person reads it, with its environment, its notes and its services', async () => {
      await open(TWO)
      const list = tree().getByRole('list', { name: 'Domain subdomains' })

      expect(
        within(list)
          .getAllByRole('heading', { level: 3 })
          .map((heading) => heading.textContent)
      ).toEqual(['label1.müller.de', 'münchen.müller.de'])
      const first = within(subdomainItem('label1.müller.de'))
      expect(first.getByText('Staging')).toHaveClass('border-line')
      expect(first.getByText('The staging area.')).toBeInTheDocument()
      expect(first.getByRole('table', { name: 'Services of label1.müller.de' })).toBeInTheDocument()
      expect(first.queryByText('No services.')).not.toBeInTheDocument()
      const second = within(subdomainItem('münchen.müller.de'))
      expect(second.queryByText('Staging')).not.toBeInTheDocument()
      expect(second.getByText('No services.')).toBeInTheDocument()
      expect(second.queryByRole('table')).not.toBeInTheDocument()
      expect(second.queryByRole('list')).not.toBeInTheDocument()
    })

    it('says the A-label of a name that has one, as its tooltip, and nothing for a name that has none', async () => {
      await open([subdomainRow(1), TWO[1]])

      expect(tree().getByRole('heading', { level: 3, name: 'münchen.müller.de' })).toHaveAttribute(
        'title',
        'xn--mnchen-3ya.xn--mller-kva.de'
      )
      expect(tree().getByRole('heading', { level: 3, name: 'label1.müller.de' })).toHaveAttribute(
        'title',
        'label1.xn--mller-kva.de'
      )
    })

    it('makes the name of a subdomain a link to it over https, in a new tab that is told nothing of this one', async () => {
      await open(TWO)

      const link = tree().getByRole('link', { name: 'münchen.müller.de' })
      expect(link).toHaveAttribute('href', 'https://xn--mnchen-3ya.xn--mller-kva.de')
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      expect(link.parentElement).toBe(tree().getByRole('heading', { level: 3, name: 'münchen.müller.de' }))
    })

    it('writes the name of a domain that has no IDN label once, with no tooltip', async () => {
      stubGraphQL({
        Domain: domainReply({
          name: 'example.com',
          unicodeName: 'example.com',
          subdomains: [subdomainRow(1, [], { fqdn: 'www.example.com', unicodeFqdn: 'www.example.com' })]
        })
      })
      await renderRoute('/domains/dom-1')

      expect(await screen.findByRole('heading', { level: 3, name: 'www.example.com' })).not.toHaveAttribute('title')
    })

    it('gives each subdomain a part for its services and one for its databases, each under its own heading', async () => {
      await open(TWO)

      for (const fqdn of ['label1.müller.de', 'münchen.müller.de']) {
        const item = within(subdomainItem(fqdn))
        expect(item.getAllByRole('heading', { level: 4 }).map((heading) => heading.textContent)).toEqual([
          'Services',
          'Databases'
        ])
        expect(item.getByRole('region', { name: `Services of ${fqdn}` })).toBe(servicesRegion(fqdn))
        // The button that adds a service stands on the heading's line, at its right.
        const heading = within(servicesRegion(fqdn)).getByRole('heading', { level: 4, name: 'Services' })
        const add = within(servicesRegion(fqdn)).getByRole('button', { name: `Add service to ${fqdn}` })
        expect(add.parentElement).toBe(heading.parentElement)
        expect(heading.parentElement).toHaveClass('flex', 'justify-between')
        expect(heading.parentElement?.lastElementChild).toBe(add)
        expect(servicesRegion(fqdn).firstElementChild).toBe(heading.parentElement)
      }
    })

    it('shows each service on a line, with a column for each of its values and a dash for one it has not', async () => {
      await open(TWO)

      expect(
        within(servicesTable())
          .getAllByRole('columnheader')
          .map((header) => (header.querySelector('button') ?? header).firstChild?.textContent)
      ).toEqual([
        'Name',
        'Server',
        'Host',
        'Port',
        'URL',
        'Version',
        'Repository',
        'Price',
        'Invoiced',
        'Days to pay',
        'Notes',
        'Actions'
      ])
      expect(within(servicesTable()).getAllByRole('row')).toHaveLength(4)
      expect(valuesOf('api')).toEqual([
        'api',
        '—',
        '—',
        '8080',
        '—',
        '—',
        '—',
        '€5.50',
        'Monthly',
        '15 days',
        'Behind the proxy.'
      ])
      expect(valuesOf('web')).toEqual(['web', ...Array<string>(10).fill('—')])
    })

    it('offers the actions of each subdomain and service as icons, named after it', async () => {
      await open(TWO)

      expectIconButton(tree().getByRole('button', { name: 'Edit subdomain label1.müller.de' }), 'Edit subdomain', IconPen)
      expectIconButton(tree().getByRole('button', { name: 'Delete subdomain label1.müller.de' }), 'Delete subdomain', IconTrash)
      expectIconButton(tree().getByRole('button', { name: 'Edit service api' }), 'Edit service', IconPen)
      expectIconButton(tree().getByRole('button', { name: 'Delete service api' }), 'Delete service', IconTrash)
      expectIconButton(tree().getByRole('button', { name: 'Add subdomain' }), 'Add subdomain', IconPlus)
      expectIconButton(tree().getByRole('button', { name: 'Add service to label1.müller.de' }), 'Add service', IconPlus)
    })

    it('shows each of the four environments by its name', async () => {
      await open(
        ['DEVELOPMENT', 'TESTING', 'STAGING', 'PRODUCTION'].map((environment, index) =>
          subdomainRow(index + 1, [], { environment })
        )
      )

      expect(['Development', 'Testing', 'Staging', 'Production'].map((name) => tree().getByText(name).tagName)).toEqual([
        'SPAN',
        'SPAN',
        'SPAN',
        'SPAN'
      ])
    })

    it('draws the whole tree', async () => {
      const { container } = await open(TWO)

      expect(container).toMatchSnapshot()
    })

    it('asks for the tree with the domain, in the same request', async () => {
      const { stub } = await open(TWO)

      expect(asked(stub.calls)).toHaveLength(1)
      expect(stub.calls[0]).toMatchObject({ operationName: 'Domain', variables: { id: 'dom-1' } })
    })
  })

  describe('adding a subdomain', () => {
    it('opens a form under the heading, and closes it again on Cancel without sending anything', async () => {
      const { stub } = await open(TWO)

      press('Add subdomain')

      expect(screen.getByLabelText('Label')).toHaveValue('')
      expect(screen.getByLabelText('Environment')).toHaveValue('')
      expect(screen.getByLabelText('Notes')).toHaveValue('')
      expect(screen.getByLabelText('Label')).toHaveAccessibleDescription(
        'Such as staging or api.staging: the name of the domain follows it. @ is the domain itself.'
      )
      expect(
        Array.from((screen.getByLabelText('Environment') as HTMLSelectElement).options).map((option) => option.textContent)
      ).toEqual(['No environment', 'Development', 'Testing', 'Staging', 'Production'])
      expect(screen.getByRole('button', { name: 'Save new subdomain' })).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()

      expectSaveButton(screen.getByRole('button', { name: 'Save new subdomain' }), 'Save new subdomain')
      expectFormCross(screen.getByRole('button', { name: 'Cancel subdomain form' }), 'Cancel subdomain form')
      press('Cancel subdomain form')

      expect(screen.queryByLabelText('Label')).not.toBeInTheDocument()
      expect(asked(stub.calls)).toHaveLength(1)
    })

    it('says what is missing or wrong beside the label, and sends nothing', async () => {
      const { stub } = await open([])
      press('Add subdomain')

      press('Save new subdomain')
      expect(await screen.findByText('Enter the label.')).toBeInTheDocument()

      fill('Label', 'not a label')
      press('Save new subdomain')
      expect(
        await screen.findByText('Enter a label such as staging or api.staging, or @ for the domain itself.')
      ).toBeInTheDocument()
      expect(screen.getByLabelText('Label')).toBeInvalid()
      expect(callsOf(stub.calls, 'CreateSubdomain')).toHaveLength(0)
    })

    it('checks the label against the name of the domain: the name they make is at most 253 characters', async () => {
      const { stub } = await open([])
      press('Add subdomain')

      fill('Label', [63, 63, 63, 50].map((length) => 'a'.repeat(length)).join('.'))
      press('Save new subdomain')

      expect(
        await screen.findByText('Enter a label such as staging or api.staging, or @ for the domain itself.')
      ).toBeInTheDocument()
      expect(callsOf(stub.calls, 'CreateSubdomain')).toHaveLength(0)
    })

    it('sends the label in its A-label form with the domain, the environment and the notes, then reads the domain again', async () => {
      const added = [
        ...TWO,
        subdomainRow(3, [], { label: 'api.staging', fqdn: 'api.staging.xn--mller-kva.de', unicodeFqdn: 'api.staging.müller.de' })
      ]
      const { stub } = await open(TWO, { CreateSubdomain: { data: { createSubdomain: { id: 'sub-3' } } } }, added)
      press('Add subdomain')

      fill('Label', '  API.Staging  ')
      choose('Environment', 'STAGING')
      fill('Notes', '  A note.  ')
      press('Save new subdomain')

      expect(await screen.findByRole('heading', { level: 3, name: 'api.staging.müller.de' })).toBeInTheDocument()
      expect(screen.queryByLabelText('Label')).not.toBeInTheDocument()
      expect(callsOf(stub.calls, 'CreateSubdomain')[0]).toMatchObject({
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1',
        variables: { input: { idDomain: 'dom-1', label: 'api.staging', environment: 'STAGING', notes: 'A note.' } }
      })
      expect(callsOf(stub.calls, 'CreateSubdomain')[0]?.variables).toStrictEqual({
        input: { idDomain: 'dom-1', label: 'api.staging', environment: 'STAGING', notes: 'A note.', ...NOTHING_MORE }
      })
      expect(callsOf(stub.calls, 'Domain')).toHaveLength(2)
    })

    it('sends null for the environment and the notes that were left empty, and an IDN label as its A-label', async () => {
      const { stub } = await open([], { CreateSubdomain: { data: { createSubdomain: { id: 'sub-3' } } } })
      press('Add subdomain')

      fill('Label', 'München')
      press('Save new subdomain')

      await waitForCalls(stub.calls, 'CreateSubdomain', 1)
      expect(callsOf(stub.calls, 'CreateSubdomain')[0]?.variables).toStrictEqual({
        input: { idDomain: 'dom-1', label: 'xn--mnchen-3ya', environment: null, notes: null, ...NOTHING_MORE }
      })
    })

    it.each([
      ['a label the service refused', 'BAD_USER_INPUT', SUBDOMAIN_REFUSED],
      ['a label the domain already has', 'CONFLICT', SUBDOMAIN_EXISTS],
      ['a domain that is gone', 'NOT_FOUND', DOMAIN_GONE],
      ['any other refusal', 'INTERNAL', SUBDOMAIN_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, and keeps the form with what was typed', async (_label, code, sentence) => {
      const { stub } = await open([], { CreateSubdomain: refusedWithCode(code, 'a message of the service') })
      press('Add subdomain')

      fill('Label', 'staging')
      press('Save new subdomain')

      await findErrorToast(sentence)
      expect(screen.getByLabelText('Label')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(screen.getByLabelText('Label')).toHaveValue('staging')
      expect(callsOf(stub.calls, 'Domain')).toHaveLength(1)
    })

    it('says its own sentence when the service cannot be reached', async () => {
      await open([], { CreateSubdomain: { networkError: 'offline' } })
      press('Add subdomain')

      fill('Label', 'staging')
      press('Save new subdomain')

      expect(await screen.findByRole('alert')).toHaveTextContent(SUBDOMAIN_SAVE_UNAVAILABLE)
    })

    it('drops the sentence of a refusal when the next try works', async () => {
      const { stub } = await open(
        [],
        { CreateSubdomain: [refusedWithCode('CONFLICT', 'x'), { data: { createSubdomain: { id: 'sub-3' } } }] },
        []
      )
      press('Add subdomain')

      fill('Label', 'staging')
      press('Save new subdomain')
      await screen.findAllByRole('alert')
      press('Save new subdomain')

      await waitForCalls(stub.calls, 'Domain', 2)
      await waitFor(() => {
        expect(screen.queryByLabelText('Label')).not.toBeInTheDocument()
      })
    })
  })

  describe('editing a subdomain', () => {
    it('turns that subdomain, and no other, into a form with what is saved', async () => {
      await open(TWO)

      fireEvent.click(screen.getByRole('button', { name: 'Edit subdomain label1.müller.de' }))

      expect(screen.getAllByLabelText('Label')).toHaveLength(1)
      expect(screen.getByLabelText('Label')).toHaveValue('label1')
      expect(screen.getByLabelText('Environment')).toHaveValue('STAGING')
      expect(screen.getByLabelText('Notes')).toHaveValue('The staging area.')
      expect(screen.queryByRole('heading', { level: 3, name: 'label1.müller.de' })).not.toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 3, name: 'münchen.müller.de' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Edit subdomain münchen.müller.de' })).toBeInTheDocument()
      expect(within(subdomainItem('münchen.müller.de')).queryByLabelText('Label')).not.toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expectSaveButton(screen.getByRole('button', { name: 'Save subdomain' }), 'Save subdomain')
      expectFormCross(screen.getByRole('button', { name: 'Cancel subdomain form' }), 'Cancel subdomain form')
    })

    it('still shows the services of the subdomain being edited', async () => {
      await open(TWO)

      fireEvent.click(screen.getByRole('button', { name: 'Edit subdomain label1.müller.de' }))

      expect(servicesTable()).toBeInTheDocument()
    })

    it('puts the form back to what is saved, and sends nothing, on Cancel', async () => {
      const { stub } = await open(TWO)
      fireEvent.click(screen.getByRole('button', { name: 'Edit subdomain label1.müller.de' }))

      fill('Label', 'changed')
      press('Cancel subdomain form')

      expect(screen.getByRole('heading', { level: 3, name: 'label1.müller.de' })).toBeInTheDocument()
      expect(asked(stub.calls)).toHaveLength(1)
    })

    it('shows empty fields for the environment and the notes a subdomain does not have', async () => {
      await open([subdomainRow(1)])

      fireEvent.click(screen.getByRole('button', { name: 'Edit subdomain label1.müller.de' }))

      expect(screen.getByLabelText('Environment')).toHaveValue('')
      expect(screen.getByLabelText('Notes')).toHaveValue('')
    })

    it('sends every field, then reads the domain again and shows what the service has', async () => {
      const after = [
        subdomainRow(1, SERVICES, { label: 'api', fqdn: 'api.xn--mller-kva.de', unicodeFqdn: 'api.müller.de' }),
        TWO[1]
      ]
      const { stub } = await open(TWO, { UpdateSubdomain: { data: { updateSubdomain: { id: 'sub-1' } } } }, after)
      fireEvent.click(screen.getByRole('button', { name: 'Edit subdomain label1.müller.de' }))

      fill('Label', 'API')
      choose('Environment', '')
      fill('Notes', '   ')
      press('Save subdomain')

      expect(await screen.findByRole('heading', { level: 3, name: 'api.müller.de' })).toBeInTheDocument()
      expect(screen.queryByLabelText('Label')).not.toBeInTheDocument()
      expect(callsOf(stub.calls, 'UpdateSubdomain')[0]).toMatchObject({
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1'
      })
      expect(callsOf(stub.calls, 'UpdateSubdomain')[0]?.variables).toStrictEqual({
        id: 'sub-1',
        input: { label: 'api', environment: null, notes: null }
      })
    })

    it('does not let the label be emptied', async () => {
      const { stub } = await open(TWO)
      fireEvent.click(screen.getByRole('button', { name: 'Edit subdomain label1.müller.de' }))

      fill('Label', ' ')
      press('Save subdomain')

      expect(await screen.findByText('Enter the label.')).toBeInTheDocument()
      expect(callsOf(stub.calls, 'UpdateSubdomain')).toHaveLength(0)
    })

    it.each([
      ['a label the service refused', 'BAD_USER_INPUT', SUBDOMAIN_REFUSED],
      ['a label the domain already has', 'CONFLICT', SUBDOMAIN_EXISTS],
      ['a subdomain that was deleted meanwhile', 'NOT_FOUND', SUBDOMAIN_GONE],
      ['any other refusal', 'INTERNAL', SUBDOMAIN_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, and keeps the form', async (_label, code, sentence) => {
      await open(TWO, { UpdateSubdomain: refusedWithCode(code, 'a message of the service') })
      fireEvent.click(screen.getByRole('button', { name: 'Edit subdomain label1.müller.de' }))

      press('Save subdomain')

      await findErrorToast(sentence)
      expect(screen.getByLabelText('Label')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(screen.getByLabelText('Label')).toHaveValue('label1')
    })
  })

  describe('deleting a subdomain', () => {
    it('asks first, says what goes with it, and sends nothing when the admin cancels', async () => {
      const { stub } = await open(TWO)

      fireEvent.click(screen.getByRole('button', { name: 'Delete subdomain label1.müller.de' }))
      const dialog = await screen.findByRole('alertdialog', { name: 'Delete this subdomain?' })
      expect(dialog).toHaveTextContent('Deleting this subdomain also deletes its services. This cannot be undone.')
      expectDeleteAnswers(dialog, 'Delete subdomain')
      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel deletion' }))

      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      })
      expect(asked(stub.calls)).toHaveLength(1)
    })

    it('deletes on confirmation, then reads the domain again', async () => {
      const { stub } = await open(TWO, { DeleteSubdomain: { data: { deleteSubdomain: true } } }, [TWO[1]])

      fireEvent.click(screen.getByRole('button', { name: 'Delete subdomain label1.müller.de' }))
      await confirm('Delete this subdomain?')

      await waitFor(() => {
        expect(screen.queryByRole('heading', { level: 3, name: 'label1.müller.de' })).not.toBeInTheDocument()
      })
      expect(callsOf(stub.calls, 'DeleteSubdomain')[0]).toMatchObject({
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1',
        variables: { id: 'sub-1' }
      })
      expect(callsOf(stub.calls, 'Domain')).toHaveLength(2)
    })

    it.each([
      ['a subdomain that is gone', refusedWithCode('NOT_FOUND', 'x'), SUBDOMAIN_GONE],
      ['any other refusal', refusedWithCode('INTERNAL', 'x'), SUBDOMAIN_DELETE_UNAVAILABLE],
      ['a service that cannot be reached', { networkError: 'offline' }, SUBDOMAIN_DELETE_UNAVAILABLE],
      ['an answer that is not true', { data: { deleteSubdomain: false } }, SUBDOMAIN_DELETE_UNAVAILABLE]
    ])('says its own sentence for %s, and reads nothing again', async (_label, reply, sentence) => {
      const { stub } = await open(TWO, { DeleteSubdomain: reply })

      fireEvent.click(screen.getByRole('button', { name: 'Delete subdomain label1.müller.de' }))
      await confirm('Delete this subdomain?')

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(callsOf(stub.calls, 'Domain')).toHaveLength(1)
    })

    it('drops the sentence when another delete works, and when another form is opened', async () => {
      await open(TWO, { DeleteSubdomain: [refusedWithCode('INTERNAL', 'x'), { data: { deleteSubdomain: true } }] })

      fireEvent.click(screen.getByRole('button', { name: 'Delete subdomain label1.müller.de' }))
      await confirm('Delete this subdomain?')
      await screen.findByRole('alert')
      fireEvent.click(screen.getByRole('button', { name: 'Delete subdomain münchen.müller.de' }))
      await confirm('Delete this subdomain?')

      await waitFor(() => {
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })
    })

    it('drops the sentence when a form is opened', async () => {
      await open(TWO, { DeleteSubdomain: refusedWithCode('INTERNAL', 'x') })

      fireEvent.click(screen.getByRole('button', { name: 'Delete subdomain label1.müller.de' }))
      await confirm('Delete this subdomain?')
      await screen.findByRole('alert')
      press('Add subdomain')

      expect(screen.queryByText(SUBDOMAIN_DELETE_UNAVAILABLE)).not.toBeInTheDocument()
    })
  })

  describe('adding a service', () => {
    it('opens a form under that subdomain only, with no billing fields until the box is ticked', async () => {
      await open(TWO)

      fireEvent.click(screen.getByRole('button', { name: 'Add service to münchen.müller.de' }))
      expect(screen.getByLabelText('Name')).toHaveFocus()

      expect(screen.getAllByLabelText('Name')).toHaveLength(1)
      expect(within(subdomainItem('münchen.müller.de')).getByLabelText('Name')).toHaveValue('')
      expect(screen.getByLabelText('Port')).toHaveValue('')
      expect(screen.getByLabelText('Port')).toHaveAccessibleDescription('1 to 65535, or empty for none.')
      expect(screen.getByLabelText('Billed on its own')).not.toBeChecked()
      expect(screen.queryByLabelText('Price (EUR)')).not.toBeInTheDocument()
      expect(screen.queryByLabelText('Invoiced')).not.toBeInTheDocument()
      expect(screen.queryByLabelText('Days to pay')).not.toBeInTheDocument()
      expect(screen.getByLabelText('Notes')).toHaveValue('')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(within(subdomainItem('label1.müller.de')).queryByLabelText('Name')).not.toBeInTheDocument()
      expect(
        within(subdomainItem('label1.müller.de')).getByRole('button', { name: 'Add service to label1.müller.de' })
      ).toBeInTheDocument()
      // The button stays where it is, and the form stands under the heading's line.
      const add = within(servicesRegion('münchen.müller.de')).getByRole('button', { name: 'Add service to münchen.müller.de' })
      expect(servicesRegion('münchen.müller.de').children[1]).toBe(screen.getByLabelText('Name').closest('form'))
      expect(add.parentElement).toBe(servicesRegion('münchen.müller.de').children[0])
    })

    it('keeps the form above the services the subdomain has, and as it is when the button is pressed again', async () => {
      await open(TWO)
      const add = () => screen.getByRole('button', { name: 'Add service to label1.müller.de' })

      fireEvent.click(add())
      fill('Name', 'typed')
      fireEvent.click(add())

      expect(screen.getAllByLabelText('Name')).toHaveLength(1)
      expect(screen.getByLabelText('Name')).toHaveValue('typed')
      const form = screen.getByLabelText('Name').closest('form') as HTMLFormElement
      expect(servicesRegion().children[1]).toBe(form)
      expect(servicesRegion().children[2]).toBe(servicesTable().parentElement)
    })

    it('shows the billing group with its defaults when the box is ticked, and takes it away when it is not', async () => {
      await open(TWO)
      fireEvent.click(screen.getByRole('button', { name: 'Add service to münchen.müller.de' }))

      tick('Billed on its own')

      expect(screen.getByLabelText('Price (EUR)')).toHaveValue('')
      expect(screen.getByLabelText('Price (EUR)')).toHaveAccessibleDescription('The amount of each invoice, in euro: 12.50.')
      expect(screen.getByLabelText('Invoiced')).toHaveValue('ANNUAL')
      expect(screen.getByLabelText('Days to pay')).toHaveValue('30')
      expect(screen.getByLabelText('Days to pay')).toHaveAccessibleDescription('0 to 365 days from the invoice.')
      expect(
        Array.from((screen.getByLabelText('Invoiced') as HTMLSelectElement).options).map((option) => option.textContent)
      ).toEqual(['Monthly', 'Quarterly', 'Every six months', 'Annual', 'One-off'])

      tick('Billed on its own')

      expect(screen.queryByLabelText('Price (EUR)')).not.toBeInTheDocument()
      expect(screen.queryByLabelText('Invoiced')).not.toBeInTheDocument()
      expect(screen.queryByLabelText('Days to pay')).not.toBeInTheDocument()
    })

    it('closes on Cancel and sends nothing', async () => {
      const { stub } = await open(TWO)
      fireEvent.click(screen.getByRole('button', { name: 'Add service to münchen.müller.de' }))

      expectSaveButton(screen.getByRole('button', { name: 'Save new service' }), 'Save new service')
      expectFormCross(screen.getByRole('button', { name: 'Cancel service form' }), 'Cancel service form')
      press('Cancel service form')

      expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Add service to münchen.müller.de' })).toBeInTheDocument()
      expect(asked(stub.calls)).toHaveLength(1)
    })

    it('says what is missing or wrong beside each field, and sends nothing', async () => {
      const { stub } = await open(TWO)
      fireEvent.click(screen.getByRole('button', { name: 'Add service to münchen.müller.de' }))

      fill('Name', '   ')
      fill('Port', '70000')
      fill('Notes', 'n'.repeat(10_001))
      press('Save new service')

      expect(await screen.findByText('Enter the service name.')).toBeInTheDocument()
      expect(screen.getByText('Enter a port from 1 to 65535.')).toBeInTheDocument()
      expect(screen.getByText('Use at most 10000 characters.')).toBeInTheDocument()
      expect(callsOf(stub.calls, 'CreateService')).toHaveLength(0)
    })

    it('says what is wrong with the billing group once it is on', async () => {
      const { stub } = await open(TWO)
      fireEvent.click(screen.getByRole('button', { name: 'Add service to münchen.müller.de' }))

      fill('Name', 'api')
      tick('Billed on its own')
      fill('Price (EUR)', '12.505')
      fill('Days to pay', '400')
      press('Save new service')

      expect(await screen.findByText('Enter the price in euro, such as 12.50.')).toBeInTheDocument()
      expect(screen.getByText('Enter a whole number of days, 0 to 365.')).toBeInTheDocument()
      expect(callsOf(stub.calls, 'CreateService')).toHaveLength(0)
    })

    it('sends a service that is not billed on its own with the three billing fields null, whatever the hidden ones hold', async () => {
      const { stub } = await open(TWO, { CreateService: { data: { createService: { id: 'svc-9' } } } }, TWO)
      fireEvent.click(screen.getByRole('button', { name: 'Add service to münchen.müller.de' }))

      fill('Name', '  Web  ')
      tick('Billed on its own')
      fill('Price (EUR)', 'not a price')
      tick('Billed on its own')
      press('Save new service')

      await waitForCalls(stub.calls, 'CreateService', 1)
      expect(callsOf(stub.calls, 'CreateService')[0]).toMatchObject({
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1'
      })
      expect(callsOf(stub.calls, 'CreateService')[0]?.variables).toStrictEqual({
        input: {
          idSubdomain: 'sub-2',
          name: 'Web',
          idServer: null,
          host: null,
          port: null,
          url: null,
          version: null,
          repositoryUrl: null,
          notes: null,
          priceCents: null,
          invoiceFrequency: null,
          paymentTermsDays: null
        }
      })
    })

    it('sends the port as a number and the billing group in cents, then reads the domain again', async () => {
      const { stub } = await open(TWO, { CreateService: { data: { createService: { id: 'svc-9' } } } }, [
        TWO[0],
        { ...TWO[1], services: [serviceRow('sub-2', 9, { name: 'api' })] }
      ])
      fireEvent.click(screen.getByRole('button', { name: 'Add service to münchen.müller.de' }))

      fill('Name', 'api')
      fill('Port', ' 8080 ')
      fill('Notes', '  A note.  ')
      tick('Billed on its own')
      fill('Price (EUR)', '5.5')
      choose('Invoiced', 'MONTHLY')
      fill('Days to pay', '15')
      press('Save new service')

      expect(await within(subdomainItem('münchen.müller.de')).findByText('api')).toBeInTheDocument()
      expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
      expect(callsOf(stub.calls, 'CreateService')[0]?.variables).toStrictEqual({
        input: {
          idSubdomain: 'sub-2',
          name: 'api',
          idServer: null,
          host: null,
          port: 8080,
          url: null,
          version: null,
          repositoryUrl: null,
          notes: 'A note.',
          priceCents: 550,
          invoiceFrequency: 'MONTHLY',
          paymentTermsDays: 15
        }
      })
      expect(callsOf(stub.calls, 'Domain')).toHaveLength(2)
    })

    it.each([
      ['a field the service refused', 'BAD_USER_INPUT', SERVICE_REFUSED],
      ['a name the subdomain already has', 'CONFLICT', SERVICE_TAKEN],
      ['a subdomain that is gone', 'NOT_FOUND', SUBDOMAIN_GONE],
      ['any other refusal', 'INTERNAL', SERVICE_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, and keeps the form with what was typed', async (_label, code, sentence) => {
      const { stub } = await open(TWO, { CreateService: refusedWithCode(code, 'a message of the service') })
      fireEvent.click(screen.getByRole('button', { name: 'Add service to münchen.müller.de' }))

      fill('Name', 'api')
      press('Save new service')

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(screen.getByLabelText('Name')).toHaveValue('api')
      expect(callsOf(stub.calls, 'Domain')).toHaveLength(1)
    })

    it('says its own sentence when the service cannot be reached', async () => {
      await open(TWO, { CreateService: { networkError: 'offline' } })
      fireEvent.click(screen.getByRole('button', { name: 'Add service to münchen.müller.de' }))

      fill('Name', 'api')
      press('Save new service')

      expect(await screen.findByRole('alert')).toHaveTextContent(SERVICE_SAVE_UNAVAILABLE)
    })
  })

  describe('editing a service', () => {
    const edit = (name: string) => {
      fireEvent.click(screen.getByRole('button', { name: `Edit service ${name}` }))
    }

    it('turns that service, and no other, into a form with what is saved, the billing group on', async () => {
      await open(TWO)

      edit('api')

      expect(screen.getAllByLabelText('Name')).toHaveLength(1)
      expect(screen.getByLabelText('Name')).toHaveValue('api')
      expect(screen.getByLabelText('Port')).toHaveValue('8080')
      expect(screen.getByLabelText('Billed on its own')).toBeChecked()
      expect(screen.getByLabelText('Price (EUR)')).toHaveValue('5.50')
      expect(screen.getByLabelText('Invoiced')).toHaveValue('MONTHLY')
      expect(screen.getByLabelText('Days to pay')).toHaveValue('15')
      expect(screen.getByLabelText('Notes')).toHaveValue('Behind the proxy.')
      expect(screen.getByRole('button', { name: 'Edit service web' })).toBeInTheDocument()
      // The form stands in the place of the service's line, across the table.
      expect(queryServiceLine('api')).not.toBeInTheDocument()
      const form = screen.getByLabelText('Name').closest('td') as HTMLElement
      expect(form).toHaveAttribute('colspan', '12')
      expect(form.closest('tr')?.nextElementSibling).toBe(serviceLine('web'))
      expectSaveButton(screen.getByRole('button', { name: 'Save service' }), 'Save service')
      expectFormCross(screen.getByRole('button', { name: 'Cancel service form' }), 'Cancel service form')
    })

    it('shows the billing group off, and empty fields, for a service that has none of it', async () => {
      await open(TWO)

      edit('web')

      expect(screen.getByLabelText('Port')).toHaveValue('')
      expect(screen.getByLabelText('Billed on its own')).not.toBeChecked()
      expect(screen.queryByLabelText('Price (EUR)')).not.toBeInTheDocument()
      expect(screen.getByLabelText('Notes')).toHaveValue('')
    })

    it('shows a price of nothing as 0.00 with the billing group on', async () => {
      await open([
        subdomainRow(1, [
          serviceRow('sub-1', 1, { name: 'free', priceCents: 0, invoiceFrequency: 'ONE_OFF', paymentTermsDays: 0 })
        ])
      ])

      edit('free')

      expect(screen.getByLabelText('Billed on its own')).toBeChecked()
      expect(screen.getByLabelText('Price (EUR)')).toHaveValue('0.00')
      expect(screen.getByLabelText('Invoiced')).toHaveValue('ONE_OFF')
      expect(screen.getByLabelText('Days to pay')).toHaveValue('0')
    })

    it('puts the service back, and sends nothing, on Cancel', async () => {
      const { stub } = await open(TWO)
      edit('api')

      fill('Name', 'changed')
      press('Cancel service form')

      expect(valuesOf('api')).toContain('8080')
      expect(asked(stub.calls)).toHaveLength(1)
    })

    it('sends every field, then reads the domain again', async () => {
      const after = [{ ...TWO[0], services: [SERVICES[1]] }, TWO[1]]
      const { stub } = await open(TWO, { UpdateService: { data: { updateService: { id: 'svc-1' } } } }, after)
      edit('api')

      fill('Name', 'api2')
      fill('Port', '')
      fill('Price (EUR)', '7')
      choose('Invoiced', 'QUARTERLY')
      fill('Days to pay', '0')
      fill('Notes', '  ')
      press('Save service')

      await waitFor(() => {
        expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
      })
      expect(callsOf(stub.calls, 'UpdateService')[0]).toMatchObject({
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1'
      })
      expect(callsOf(stub.calls, 'UpdateService')[0]?.variables).toStrictEqual({
        id: 'svc-1',
        input: {
          name: 'api2',
          idServer: null,
          host: null,
          port: null,
          url: null,
          version: null,
          repositoryUrl: null,
          notes: null,
          priceCents: 700,
          invoiceFrequency: 'QUARTERLY',
          paymentTermsDays: 0
        }
      })
      // The form closes before the new read is sent.
      await waitFor(() => {
        expect(callsOf(stub.calls, 'Domain')).toHaveLength(2)
      })
    })

    it('shows where a service is opened, its version and its repository, takes them back in the form and sends them', async () => {
      const links = {
        url: 'https://shop.example.test',
        version: '2.4.1',
        repositoryUrl: 'git@git.example.test:agency/shop.git'
      }
      const tree = [subdomainRow(1, [serviceRow('sub-1', 1, { name: 'shop', ...links })])]
      const { stub } = await open(tree, { UpdateService: { data: { updateService: { id: 'svc-1' } } } }, tree)

      expect(valuesOf('shop').slice(4, 7)).toEqual([links.url, links.version, links.repositoryUrl])
      expect(within(serviceLine('shop')).getByRole('link', { name: links.url })).toHaveAttribute('rel', 'noopener noreferrer')

      edit('shop')

      expect(screen.getByLabelText('URL')).toHaveValue(links.url)
      expect(screen.getByLabelText('URL')).toHaveAccessibleDescription('Where it is opened, or empty.')
      expect(screen.getByLabelText('URL')).toHaveAttribute('inputmode', 'url')
      expect(screen.getByLabelText('URL')).toHaveAttribute('placeholder', 'https://example.com')
      expect(screen.getByLabelText('Version')).toHaveValue(links.version)
      expect(screen.getByLabelText('Repository')).toHaveValue(links.repositoryUrl)
      expect(screen.getByLabelText('Repository')).toHaveAccessibleDescription('An http, https or ssh address, or git@host:path.')
      expect(screen.getByLabelText('Repository')).toHaveAttribute('placeholder', 'git@host:owner/repository.git')
      for (const label of ['URL', 'Version', 'Repository']) {
        expect(screen.getByLabelText(label)).toHaveAttribute('autocomplete', 'off')
      }

      fill('URL', 'https://new.example.test')
      fill('Version', '3.0.0')
      fill('Repository', '')
      press('Save service')

      await waitForCalls(stub.calls, 'UpdateService', 1)
      expect(callsOf(stub.calls, 'UpdateService')[0]?.variables).toMatchObject({
        input: { url: 'https://new.example.test', version: '3.0.0', repositoryUrl: null }
      })
    })

    it('says beside its field why an address or a version is refused, and sends nothing', async () => {
      const { stub } = await open(TWO)
      edit('web')

      fill('URL', 'ftp://example.test')
      fill('Version', 'v'.repeat(101))
      fill('Repository', 'example.test/site')
      press('Save service')

      await waitFor(() => {
        expect(screen.getByLabelText('URL')).toHaveAccessibleDescription(SERVICE_URL_MESSAGE)
      })
      expect(screen.getByLabelText('Version')).toHaveAccessibleDescription('Use at most 100 characters.')
      expect(screen.getByLabelText('Repository')).toHaveAccessibleDescription(REPOSITORY_URL_MESSAGE)
      expect(asked(stub.calls)).toHaveLength(1)
    })

    it('clears the whole billing group when the box is unticked', async () => {
      const { stub } = await open(TWO, { UpdateService: { data: { updateService: { id: 'svc-1' } } } }, TWO)
      edit('api')

      tick('Billed on its own')
      press('Save service')

      await waitForCalls(stub.calls, 'UpdateService', 1)
      expect(callsOf(stub.calls, 'UpdateService')[0]?.variables).toStrictEqual({
        id: 'svc-1',
        input: {
          name: 'api',
          idServer: null,
          host: null,
          port: 8080,
          url: null,
          version: null,
          repositoryUrl: null,
          notes: 'Behind the proxy.',
          priceCents: null,
          invoiceFrequency: null,
          paymentTermsDays: null
        }
      })
    })

    it('sets the whole billing group when the box is ticked', async () => {
      const { stub } = await open(TWO, { UpdateService: { data: { updateService: { id: 'svc-2' } } } }, TWO)
      edit('web')

      tick('Billed on its own')
      fill('Price (EUR)', '3')
      press('Save service')

      await waitForCalls(stub.calls, 'UpdateService', 1)
      expect(callsOf(stub.calls, 'UpdateService')[0]?.variables).toStrictEqual({
        id: 'svc-2',
        input: {
          name: 'web',
          idServer: null,
          host: null,
          port: null,
          url: null,
          version: null,
          repositoryUrl: null,
          notes: null,
          priceCents: 300,
          invoiceFrequency: 'ANNUAL',
          paymentTermsDays: 30
        }
      })
    })

    it('does not let the name be emptied', async () => {
      const { stub } = await open(TWO)
      edit('api')

      fill('Name', ' ')
      press('Save service')

      expect(await screen.findByText('Enter the service name.')).toBeInTheDocument()
      expect(callsOf(stub.calls, 'UpdateService')).toHaveLength(0)
    })

    it.each([
      ['a field the service refused', 'BAD_USER_INPUT', SERVICE_REFUSED],
      ['a name the subdomain already has', 'CONFLICT', SERVICE_TAKEN],
      ['a service that was deleted meanwhile', 'NOT_FOUND', SERVICE_GONE],
      ['any other refusal', 'INTERNAL', SERVICE_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, and keeps the form', async (_label, code, sentence) => {
      await open(TWO, { UpdateService: refusedWithCode(code, 'a message of the service') })
      edit('api')

      press('Save service')

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(screen.getByLabelText('Name')).toHaveValue('api')
    })
  })

  describe('deleting a service', () => {
    it('asks first, and sends nothing when the admin cancels', async () => {
      const { stub } = await open(TWO)

      fireEvent.click(screen.getByRole('button', { name: 'Delete service api' }))
      const dialog = await screen.findByRole('alertdialog', { name: 'Delete this service?' })
      expect(dialog).toHaveTextContent('The service will be deleted. This cannot be undone.')
      expectDeleteAnswers(dialog, 'Delete service')
      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel deletion' }))

      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      })
      expect(asked(stub.calls)).toHaveLength(1)
    })

    it('deletes on confirmation, then reads the domain again', async () => {
      const { stub } = await open(TWO, { DeleteService: { data: { deleteService: true } } }, [
        { ...TWO[0], services: [SERVICES[1]] },
        TWO[1]
      ])

      fireEvent.click(screen.getByRole('button', { name: 'Delete service api' }))
      await confirm('Delete this service?')

      await waitFor(() => {
        expect(queryServiceLine('api')).not.toBeInTheDocument()
      })
      expect(callsOf(stub.calls, 'DeleteService')[0]).toMatchObject({
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1',
        variables: { id: 'svc-1' }
      })
      expect(callsOf(stub.calls, 'Domain')).toHaveLength(2)
    })

    it.each([
      ['a service that is gone', refusedWithCode('NOT_FOUND', 'x'), SERVICE_GONE],
      ['any other refusal', refusedWithCode('INTERNAL', 'x'), SERVICE_DELETE_UNAVAILABLE],
      ['a service that cannot be reached', { networkError: 'offline' }, SERVICE_DELETE_UNAVAILABLE],
      ['an answer that is not true', { data: { deleteService: false } }, SERVICE_DELETE_UNAVAILABLE]
    ])('says its own sentence for %s, and reads nothing again', async (_label, reply, sentence) => {
      const { stub } = await open(TWO, { DeleteService: reply })

      fireEvent.click(screen.getByRole('button', { name: 'Delete service api' }))
      await confirm('Delete this service?')

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(callsOf(stub.calls, 'Domain')).toHaveLength(1)
    })

    it('drops the sentence when another delete works', async () => {
      await open(TWO, { DeleteService: [refusedWithCode('INTERNAL', 'x'), { data: { deleteService: true } }] })

      fireEvent.click(screen.getByRole('button', { name: 'Delete service api' }))
      await confirm('Delete this service?')
      await screen.findByRole('alert')
      fireEvent.click(screen.getByRole('button', { name: 'Delete service web' }))
      await confirm('Delete this service?')

      await waitFor(() => {
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })
    })
  })

  describe('one form at a time', () => {
    it('drops the form that is open when another is opened', async () => {
      await open(TWO)

      press('Add subdomain')
      expect(screen.getAllByLabelText('Label')).toHaveLength(1)

      fireEvent.click(screen.getByRole('button', { name: 'Edit service web' }))
      expect(screen.queryByLabelText('Label')).not.toBeInTheDocument()
      expect(screen.getAllByLabelText('Name')).toHaveLength(1)

      fireEvent.click(screen.getByRole('button', { name: 'Add service to münchen.müller.de' }))
      expect(screen.getAllByLabelText('Name')).toHaveLength(1)
      expect(screen.getByRole('button', { name: 'Edit service web' })).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Edit subdomain label1.müller.de' }))
      expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
      expect(screen.getAllByLabelText('Label')).toHaveLength(1)
    })
  })

  describe('the domain itself, as @', () => {
    it('is named as the domain and linked as it, with no mark of its own', async () => {
      await open([subdomainRow(1), subdomainRow(2, [], { label: '@', fqdn: 'xn--mller-kva.de', unicodeFqdn: 'müller.de' })])

      const apex = within(subdomainItem('müller.de'))
      expect(apex.getByRole('heading', { level: 3, name: 'müller.de' })).toHaveAttribute('title', 'xn--mller-kva.de')
      expect(apex.getByRole('link', { name: 'müller.de' })).toHaveAttribute('href', 'https://xn--mller-kva.de')
      expect(screen.queryByText(/the domain itself/)).not.toBeInTheDocument()
    })

    it('keeps its label in the form, and saves it as it is', async () => {
      const apex = subdomainRow(2, [], { label: '@', fqdn: 'xn--mller-kva.de', unicodeFqdn: 'müller.de' })
      const { stub } = await open([apex], { UpdateSubdomain: { data: { updateSubdomain: { id: 'sub-2' } } } }, [apex])
      press('Edit subdomain müller.de')

      expect(screen.getByLabelText('Label')).toHaveValue('@')
      press('Save subdomain')

      await waitForCalls(stub.calls, 'UpdateSubdomain', 1)
      expect(callsOf(stub.calls, 'UpdateSubdomain')[0]?.variables).toMatchObject({ input: { label: '@' } })
    })
  })

  describe('a service on a server', () => {
    const HOSTED = [
      subdomainRow(1, [
        serviceRow('sub-1', 1, {
          name: 'db',
          idServer: 'srv-2',
          server: { id: 'srv-2', name: 'web-2', datacenterName: 'Falkenstein' },
          host: 'fd00::1',
          port: 5432
        })
      ])
    ]
    const SAVED = { data: { updateService: { id: 'svc-1' } } }
    const optionsOf = (label: string) =>
      Array.from((screen.getByLabelText(label) as HTMLSelectElement).options).map((option) => option.textContent)
    const editDb = () => {
      press('Edit service db')
    }

    it('says its server, and the address it listens on', async () => {
      await open(HOSTED)

      expect(valuesOf('db')).toEqual(['db', 'web-2 (Falkenstein)', 'fd00::1', '5432', ...Array<string>(7).fill('—')])
    })

    it('shows a dash for the server of a service on none', async () => {
      await open(TWO)

      expect(valuesOf('api')[1]).toBe('—')
    })

    it('offers the servers by datacenter, on the saved one, and sends it with the host', async () => {
      const { stub } = await open(HOSTED, { UpdateService: SAVED }, HOSTED)

      editDb()
      await screen.findByRole('option', { name: 'web-1 (Falkenstein)' })

      expect(screen.getByLabelText('Server')).toHaveValue('srv-2')
      expect(optionsOf('Server')).toEqual(['No server', 'web-1 (Falkenstein)', 'web-2 (Falkenstein)'])
      expect(screen.getByLabelText('Server')).not.toHaveAccessibleDescription()
      expect(screen.getByLabelText('IP or localhost')).toHaveValue('fd00::1')
      expect(screen.getByLabelText('IP or localhost')).toHaveAccessibleDescription(
        'Where it listens. Needed with a server and a port.'
      )
      press('Save service')

      await waitForCalls(stub.calls, 'UpdateService', 1)
      expect(callsOf(stub.calls, 'UpdateService')[0]?.variables).toMatchObject({
        input: { idServer: 'srv-2', host: 'fd00::1', port: 5432 }
      })
    })

    it('offers the saved server even when it is not among the first listed, and says that there are more', async () => {
      await open(HOSTED, { ServerOptions: serverOptions(['web-1'], 130) })

      editDb()
      await screen.findByRole('option', { name: 'web-1 (Falkenstein)' })

      expect(optionsOf('Server')).toEqual(['No server', 'web-2 (Falkenstein)', 'web-1 (Falkenstein)'])
      expect(screen.getByLabelText('Server')).toHaveValue('srv-2')
      expect(screen.getByLabelText('Server')).toHaveAccessibleDescription('Only the first 1 of 130 are listed.')
    })

    it('takes it off its server and its host', async () => {
      const { stub } = await open(HOSTED, { UpdateService: SAVED }, HOSTED)
      editDb()
      await screen.findByRole('option', { name: 'web-1 (Falkenstein)' })

      choose('Server', '')
      fill('IP or localhost', '')
      press('Save service')

      await waitForCalls(stub.calls, 'UpdateService', 1)
      expect(callsOf(stub.calls, 'UpdateService')[0]?.variables).toMatchObject({ input: { idServer: null, host: null } })
    })

    it('wants a server for a host, and says it beside the server', async () => {
      const { stub } = await open(HOSTED)
      editDb()
      await screen.findByRole('option', { name: 'web-1 (Falkenstein)' })

      choose('Server', '')
      press('Save service')

      expect(await screen.findByText('Choose the server this address is on.')).toBeInTheDocument()
      expect(screen.getByLabelText('Server')).toBeInvalid()
      expect(callsOf(stub.calls, 'UpdateService')).toHaveLength(0)
    })

    it('says what a host must be beside the host', async () => {
      const { stub } = await open(HOSTED)
      editDb()

      fill('IP or localhost', 'db.example.com')
      press('Save service')

      expect(await screen.findByText('Enter localhost or an IP address, such as 10.0.0.5 or fd00::1.')).toBeInTheDocument()
      expect(screen.getByLabelText('IP or localhost')).toBeInvalid()
      expect(callsOf(stub.calls, 'UpdateService')).toHaveLength(0)
    })

    it('keeps the saved server while the servers are on their way, and says they are', async () => {
      const { stub } = await open(HOSTED, { ServerOptions: { pending: true }, UpdateService: SAVED }, HOSTED)

      editDb()

      expect(screen.getByText('Loading the servers…')).toBeInTheDocument()
      expect(screen.queryByLabelText('Server')).not.toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      press('Save service')
      await waitForCalls(stub.calls, 'UpdateService', 1)
      expect(callsOf(stub.calls, 'UpdateService')[0]?.variables).toMatchObject({ input: { idServer: 'srv-2' } })
    })

    it('keeps the saved server when the servers cannot be listed, and says so', async () => {
      const { stub } = await open(HOSTED, { ServerOptions: refusedWithCode('INTERNAL', 'x'), UpdateService: SAVED }, HOSTED)

      editDb()
      expect(await screen.findByRole('alert')).toHaveTextContent(SERVER_OPTIONS_UNAVAILABLE)

      expect(screen.queryByText('Loading the servers…')).not.toBeInTheDocument()
      press('Save service')
      await waitForCalls(stub.calls, 'UpdateService', 1)
      expect(callsOf(stub.calls, 'UpdateService')[0]?.variables).toMatchObject({ input: { idServer: 'srv-2' } })
    })

    it('says there is no server yet, with a link to the datacenters, and saves a service on none', async () => {
      const created = { data: { createService: { id: 'svc-9' } } }
      const { stub } = await open(TWO, { ServerOptions: serverOptions([]), CreateService: created }, TWO)
      press('Add service to münchen.müller.de')

      const link = await screen.findByRole('link', { name: "Add one on a datacenter's page." })

      expect(link).toHaveAttribute('href', '/datacenters')
      expect(link.parentElement).toHaveTextContent("No servers yet. Add one on a datacenter's page.")
      expect(link.closest('[data-invalid]')).toBeNull()
      expect(screen.queryByLabelText('Server')).not.toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.queryByText('Loading the servers…')).not.toBeInTheDocument()
      expect(screen.getByLabelText('IP or localhost')).toHaveAttribute('placeholder', '10.0.0.5 or localhost')
      fill('Name', 'api')
      press('Save new service')
      await waitForCalls(stub.calls, 'CreateService', 1)
      expect(callsOf(stub.calls, 'CreateService')[0]?.variables).toMatchObject({ input: { idServer: null, host: null } })
    })

    it.each([
      ['there is none', serverOptions([])],
      ['they cannot be listed', refusedWithCode('INTERNAL', 'x')],
      ['they are on their way', { pending: true }]
    ])('says that an address wants a server where %s', async (_label, reply) => {
      const { stub } = await open(TWO, { ServerOptions: reply })
      press('Add service to münchen.müller.de')

      fill('Name', 'api')
      fill('IP or localhost', 'localhost')
      press('Save new service')

      const refusal = await screen.findByText('Choose the server this address is on.')
      expect(refusal).toHaveAttribute('role', 'alert')
      // What stands in the picker's place is drawn as refused with it.
      expect(refusal.parentElement).toHaveAttribute('data-invalid', '')
      expect(callsOf(stub.calls, 'CreateService')).toHaveLength(0)
    })

    it('offers the saved server even when the list has none', async () => {
      await open(HOSTED, { ServerOptions: serverOptions([]) })

      editDb()
      await screen.findByRole('option', { name: 'web-2 (Falkenstein)' })

      expect(optionsOf('Server')).toEqual(['No server', 'web-2 (Falkenstein)'])
      expect(screen.getByLabelText('Server')).toHaveValue('srv-2')
      expect(screen.queryByText('No servers yet.', { exact: false })).not.toBeInTheDocument()
    })

    it('asks for the servers each time a form is opened', async () => {
      const { stub } = await open(HOSTED)
      editDb()
      await screen.findByRole('option', { name: 'web-1 (Falkenstein)' })
      press('Cancel service form')

      editDb()
      await screen.findByRole('option', { name: 'web-1 (Falkenstein)' })

      await waitForCalls(stub.calls, 'ServerOptions', 2)
      expect(callsOf(stub.calls, 'ServerOptions')[0]).toMatchObject({ url: ENDPOINT.adminResource, variables: {} })
    })

    it('puts a new service on a server', async () => {
      const { stub } = await open(TWO, { CreateService: { data: { createService: { id: 'svc-9' } } } }, TWO)
      press('Add service to münchen.müller.de')
      await screen.findByRole('option', { name: 'web-1 (Falkenstein)' })
      expect(screen.getByLabelText('Server')).toHaveValue('')

      fill('Name', 'api')
      choose('Server', 'srv-1')
      fill('IP or localhost', 'localhost')
      press('Save new service')

      await waitForCalls(stub.calls, 'CreateService', 1)
      expect(callsOf(stub.calls, 'CreateService')[0]?.variables).toMatchObject({
        input: { idSubdomain: 'sub-2', idServer: 'srv-1', host: 'localhost', port: null }
      })
    })
  })
})
