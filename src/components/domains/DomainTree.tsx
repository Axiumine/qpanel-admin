import type { ComponentProps } from 'react'
import { useState } from 'react'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateServiceDocument } from '@/api/operations/adminResource/createService'
import { CreateSubdomainDocument } from '@/api/operations/adminResource/createSubdomain'
import { DeleteServiceDocument } from '@/api/operations/adminResource/deleteService'
import { DeleteSubdomainDocument } from '@/api/operations/adminResource/deleteSubdomain'
import { UpdateServiceDocument } from '@/api/operations/adminResource/updateService'
import { UpdateSubdomainDocument } from '@/api/operations/adminResource/updateSubdomain'
import type { ListedCredential } from '@/components/domains/ServiceCredentials'
import { ServiceCredentials } from '@/components/domains/ServiceCredentials'
import { ServiceForm } from '@/components/domains/ServiceForm'
import { ServiceTable } from '@/components/domains/ServiceTable'
import { SubdomainCreateForm } from '@/components/domains/SubdomainCreateForm'
import { SubdomainDatabases } from '@/components/domains/SubdomainDatabases'
import { SubdomainForm } from '@/components/domains/SubdomainForm'
import { Badge } from '@/components/ui/Badge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconChevronUp, IconKey, IconPen, IconPlus, IconTrash } from '@/components/ui/icons'
import { NoteText } from '@/components/ui/NoteText'
import { APEX_LABEL } from '@/domains/dns'
import type { NewSubdomain } from '@/domains/drafts'
import { hasContents } from '@/domains/drafts'
import type { EnvironmentName } from '@/domains/environment'
import { ENVIRONMENT_LABEL } from '@/domains/environment'
import { EMPTY_SERVICE, serviceToFormInput, subdomainToFormInput } from '@/domains/form'
import type { InvoiceFrequencyName } from '@/domains/frequency'
import {
  serviceCreateFailure,
  serviceDeleteFailure,
  serviceUpdateFailure,
  subdomainCreateFailure,
  subdomainDeleteFailure,
  subdomainUpdateFailure
} from '@/domains/messages'
import { aLabelTitle } from '@/domains/names'
import type { ServiceFormValues, SubdomainFormValues } from '@/domains/schemas'
import { useOneEditor } from '@/lib/useOneEditor'
import { serverLabel } from '@/servers/options'

interface TreeService {
  readonly id: string
  readonly name: string
  readonly idServer?: string | null
  readonly server?: { readonly id: string; readonly name: string; readonly datacenterName: string } | null
  readonly host?: string | null
  readonly port?: number | null
  readonly url?: string | null
  readonly version?: string | null
  readonly repositoryUrl?: string | null
  readonly priceCents?: number | null
  readonly invoiceFrequency?: InvoiceFrequencyName | null
  readonly paymentTermsDays?: number | null
  readonly notes?: string | null
  readonly credentials: readonly ListedCredential[]
}

interface TreeSubdomain {
  readonly id: string
  readonly fqdn: string
  readonly unicodeFqdn: string
  readonly label: string
  readonly environment?: EnvironmentName | null
  readonly notes?: string | null
  readonly services: readonly TreeService[]
  readonly databaseUsers: ComponentProps<typeof SubdomainDatabases>['users']
}

export interface DomainTreeProps {
  /** The domain the tree hangs from: its id and its name (an A-label, which a label is checked against). */
  domain: { readonly id: string; readonly name: string }
  /** The domain's subdomains, each with its services, as the service answers them. */
  subdomains: readonly TreeSubdomain[]
  /** Called after anything was added, rewritten or deleted: the page asks the service for the domain again. */
  onChanged: () => void
}

/** The one form that is open: the tree has at most one at a time, and opening another drops the first. */
type Editor =
  | { readonly kind: 'addSubdomain' }
  | { readonly kind: 'editSubdomain'; readonly id: string }
  | { readonly kind: 'addService'; readonly idSubdomain: string }
  | { readonly kind: 'editService'; readonly id: string }

/** The server a service runs on, as its form's picker offers it, if it has one. */
const savedServerOf = ({ server }: TreeService) => (server ? { id: server.id, label: serverLabel(server) } : undefined)

/**
 * A domain's subdomains, each with its services (a table, `ServiceTable`) and its databases, and what can be done to them in place:
 * add, edit, delete. One form is open at a time.
 * Every save and every delete is followed by a new read of the domain (`onChanged`), so the tree always shows what the service has.
 */
export const DomainTree = ({ domain, subdomains, onChanged }: DomainTreeProps) => {
  const client = useClient()
  const { editor, problem, setProblem, open, close, done } = useOneEditor<Editor>(onChanged)
  /** The service whose credentials are open, by id: one at a time. */
  const [shown, setShown] = useState<string | null>(null)

  const createSubdomain = async (subdomain: NewSubdomain): Promise<string | null> => {
    const input = { idDomain: domain.id, ...subdomain }
    const result = await client.mutation(CreateSubdomainDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createSubdomain === undefined) return subdomainCreateFailure(result.error, hasContents(subdomain))

    done()
    return null
  }

  const updateSubdomain = async (id: string, input: SubdomainFormValues): Promise<string | null> => {
    const result = await client.mutation(UpdateSubdomainDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateSubdomain === undefined) return subdomainUpdateFailure(result.error)

    done()
    return null
  }

  const deleteSubdomain = async (id: string) => {
    const result = await client.mutation(DeleteSubdomainDocument, { id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteSubdomain !== true) {
      setProblem({ id, message: subdomainDeleteFailure(result.error) })
      return
    }

    setProblem(null)
    onChanged()
  }

  const createService = async (idSubdomain: string, values: ServiceFormValues): Promise<string | null> => {
    const input = { idSubdomain, ...values }
    const result = await client.mutation(CreateServiceDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createService === undefined) return serviceCreateFailure(result.error)

    done()
    return null
  }

  const updateService = async (id: string, input: ServiceFormValues): Promise<string | null> => {
    const result = await client.mutation(UpdateServiceDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateService === undefined) return serviceUpdateFailure(result.error)

    done()
    return null
  }

  const deleteService = async (id: string) => {
    const result = await client.mutation(DeleteServiceDocument, { id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteService !== true) {
      setProblem({ id, message: serviceDeleteFailure(result.error) })
      return
    }

    setProblem(null)
    onChanged()
  }

  return (
    <section aria-label="Subdomains" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Subdomains</h2>
        <IconButton
          label="Add subdomain"
          onClick={() => {
            open({ kind: 'addSubdomain' })
          }}
        >
          <IconPlus />
        </IconButton>
      </div>

      {editor?.kind === 'addSubdomain' ? (
        <div className="rounded-box border border-line bg-surface p-4">
          <SubdomainCreateForm domainName={domain.name} onSave={createSubdomain} onCancel={close} />
        </div>
      ) : null}

      {/* Not said under the form of the first one. */}
      {subdomains.length === 0 && editor?.kind !== 'addSubdomain' ? (
        <p className="text-sm text-ink-muted">No subdomains yet.</p>
      ) : (
        <ul aria-label="Domain subdomains" className="flex flex-col gap-3">
          {subdomains.map((subdomain) => (
            <li key={subdomain.id} className="flex flex-col gap-3 rounded-box border border-line bg-surface p-4">
              {editor?.kind === 'editSubdomain' && editor.id === subdomain.id ? (
                <SubdomainForm
                  domainName={domain.name}
                  initial={subdomainToFormInput(subdomain)}
                  submitLabel="Save subdomain"
                  onSave={(values) => updateSubdomain(subdomain.id, values)}
                  onCancel={close}
                />
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 title={aLabelTitle(subdomain.unicodeFqdn, subdomain.fqdn)} className="font-semibold">
                        {subdomain.unicodeFqdn}
                      </h3>
                      {subdomain.label === APEX_LABEL ? <Badge tone="neutral">@ (the domain itself)</Badge> : null}
                      {subdomain.environment ? <Badge tone="neutral">{ENVIRONMENT_LABEL[subdomain.environment]}</Badge> : null}
                    </div>
                    <div className="flex gap-2">
                      <IconButton
                        label={`Edit subdomain ${subdomain.unicodeFqdn}`}
                        tooltip="Edit subdomain"
                        onClick={() => {
                          open({ kind: 'editSubdomain', id: subdomain.id })
                        }}
                      >
                        <IconPen />
                      </IconButton>
                      <ConfirmDialog
                        trigger={
                          <IconButton
                            variant="danger"
                            label={`Delete subdomain ${subdomain.unicodeFqdn}`}
                            tooltip="Delete subdomain"
                          >
                            <IconTrash />
                          </IconButton>
                        }
                        title="Delete this subdomain?"
                        description="Deleting this subdomain also deletes its services. This cannot be undone."
                        confirmText="Delete"
                        confirmLabel="Delete subdomain"
                        confirmIcon={<IconTrash />}
                        cancelLabel="Cancel deletion"
                        onConfirm={() => void deleteSubdomain(subdomain.id)}
                      />
                    </div>
                  </div>
                  {subdomain.notes ? (
                    <p className="text-sm">
                      <NoteText>{subdomain.notes}</NoteText>
                    </p>
                  ) : null}
                </>
              )}

              {problem?.id === subdomain.id ? <FormError message={problem.message} /> : null}

              <section
                aria-label={`Services of ${subdomain.unicodeFqdn}`}
                className="flex flex-col gap-2 border-l border-line pl-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold">Services</h4>
                  <IconButton
                    label={`Add service to ${subdomain.unicodeFqdn}`}
                    tooltip="Add service"
                    onClick={() => {
                      open({ kind: 'addService', idSubdomain: subdomain.id })
                    }}
                  >
                    <IconPlus />
                  </IconButton>
                </div>

                {editor?.kind === 'addService' && editor.idSubdomain === subdomain.id ? (
                  <ServiceForm
                    initial={EMPTY_SERVICE}
                    submitLabel="Save new service"
                    onSave={(values) => createService(subdomain.id, values)}
                    onCancel={close}
                  />
                ) : null}

                {subdomain.services.length === 0 ? (
                  <p className="text-sm text-ink-muted">No services.</p>
                ) : (
                  <ServiceTable
                    label={`Services of ${subdomain.unicodeFqdn}`}
                    services={subdomain.services}
                    problem={problem}
                    detail={(service) =>
                      shown === service.id ? <ServiceCredentials service={service} onChanged={onChanged} /> : null
                    }
                    editor={(service) =>
                      editor?.kind === 'editService' && editor.id === service.id ? (
                        <ServiceForm
                          initial={serviceToFormInput(service)}
                          savedServer={savedServerOf(service)}
                          submitLabel="Save service"
                          onSave={(values) => updateService(service.id, values)}
                          onCancel={close}
                        />
                      ) : null
                    }
                    actions={(service) => (
                      <>
                        <IconButton
                          aria-expanded={shown === service.id}
                          label={`${shown === service.id ? 'Hide' : 'Show'} credentials of ${service.name}`}
                          tooltip={shown === service.id ? 'Hide credentials' : 'Show credentials'}
                          onClick={() => {
                            setShown(shown === service.id ? null : service.id)
                          }}
                        >
                          {shown === service.id ? <IconChevronUp /> : <IconKey />}
                        </IconButton>
                        <IconButton
                          label={`Edit service ${service.name}`}
                          tooltip="Edit service"
                          onClick={() => {
                            open({ kind: 'editService', id: service.id })
                          }}
                        >
                          <IconPen />
                        </IconButton>
                        <ConfirmDialog
                          trigger={
                            <IconButton variant="danger" label={`Delete service ${service.name}`} tooltip="Delete service">
                              <IconTrash />
                            </IconButton>
                          }
                          title="Delete this service?"
                          description="The service will be deleted. This cannot be undone."
                          confirmText="Delete"
                          confirmLabel="Delete service"
                          confirmIcon={<IconTrash />}
                          cancelLabel="Cancel deletion"
                          onConfirm={() => void deleteService(service.id)}
                        />
                      </>
                    )}
                  />
                )}
              </section>

              <SubdomainDatabases subdomain={subdomain} users={subdomain.databaseUsers} onChanged={onChanged} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
