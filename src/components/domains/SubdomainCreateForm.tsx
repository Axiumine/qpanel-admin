import { zodResolver } from '@hookform/resolvers/zod'
import type { ReactNode } from 'react'
import { useId, useState } from 'react'
import { useForm } from 'react-hook-form'

import { LinkUserForm } from '@/components/domains/LinkUserForm'
import { NewUserDraftForm } from '@/components/domains/NewUserDraftForm'
import { ServiceForm } from '@/components/domains/ServiceForm'
import { ServiceSummary } from '@/components/domains/ServiceSummary'
import { SubdomainFields } from '@/components/domains/SubdomainFields'
import { Badge } from '@/components/ui/Badge'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { IconLink, IconPlus, IconTrash, IconUserPlus, IconX } from '@/components/ui/icons'
import type { LinkedDraft, NewSubdomain, NewUserDraft } from '@/domains/drafts'
import { draftServiceSchema, newUserKey } from '@/domains/drafts'
import { EMPTY_SERVICE, EMPTY_SUBDOMAIN } from '@/domains/form'
import { SUBDOMAIN_LIST_MAX } from '@/domains/limits'
import { LINKED_DRAFT_TWICE, SUBDOMAIN_EXISTS } from '@/domains/messages'
import type { ServiceFormValues, SubdomainFormInput, SubdomainFormValues } from '@/domains/schemas'
import { subdomainSchema } from '@/domains/schemas'
import { ENGINE_WORDS } from '@/instances/words'
import { focusFirstField } from '@/lib/focusFirstField'
import { takenField, useSaveFailure } from '@/lib/useSaveFailure'
import { useServerOptions } from '@/servers/options'

interface SubdomainCreateFormProps {
  /** The domain's name in its A-label form: the label is checked against it. */
  domainName: string
  /** Whether its services can be invoiced on their own (`ServiceForm`). */
  billable: boolean
  /** Saves the subdomain with all it holds and answers why it could not (a sentence for a toast), or `null`. */
  onSave: (subdomain: NewSubdomain) => Promise<string | null>
  onCancel: () => void
}

/** The roles a new user will be given, in words. */
const rolesText = (roles: readonly string[]): string => (roles.length === 0 ? 'No roles.' : `Roles: ${roles.join(', ')}`)

/** The one form open inside this one: a service, an existing database user to link, or a new one. */
type Open = 'service' | 'link' | 'user'

/** Said under a list that is full: the service takes no longer one in a save, and more can be added to the subdomain once saved. */
const fullText = (things: string): string =>
  `At most ${String(SUBDOMAIN_LIST_MAX)} ${things} in one save: add the rest after it.`

const Full = ({ things }: { things: string }) => <p className="text-sm text-ink-muted">{fullText(things)}</p>

interface DraftSectionProps {
  title: string
  actions: ReactNode
  children: ReactNode
}

/** A part of the new subdomain: its title with the buttons that add to it, then what it holds. */
const DraftSection = ({ title, actions, children }: DraftSectionProps) => (
  <section aria-label={title} className="flex flex-col gap-3 border-l border-line pl-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h4 className="text-sm font-medium">{title}</h4>
      <div className="flex gap-2">{actions}</div>
    </div>
    {children}
  </section>
)

/** One entry of a part, with the button that takes it out again, which stays beside it. Nothing of it is saved yet, so nothing is asked. */
const DraftItem = ({ name, onRemove, children }: { name: string; onRemove: () => void; children: ReactNode }) => (
  <li className="flex items-center justify-between gap-2">
    <div className="min-w-0 break-words">{children}</div>
    <IconButton variant="danger" label={`Remove ${name} from the new subdomain`} tooltip="Remove" onClick={onRemove}>
      <IconTrash />
    </IconButton>
  </li>
)

/**
 * The form of a new subdomain, with all it can start with: its own fields, its services, and the database users it uses (existing ones to
 * link, or new ones on a database that exists or on a new one). One save makes everything, or nothing. A service or a user is filled in a
 * form of its own and listed; while such a form is open the subdomain cannot be saved, so that nothing typed there is left out unnoticed.
 */
export const SubdomainCreateForm = ({ domainName, billable, onSave, onCancel }: SubdomainCreateFormProps) => {
  const formId = useId()
  const [open, setOpen] = useState<Open | null>(null)
  const [services, setServices] = useState<readonly ServiceFormValues[]>([])
  const [linked, setLinked] = useState<readonly LinkedDraft[]>([])
  const [created, setCreated] = useState<readonly NewUserDraft[]>([])
  /** The names of the servers, for the services listed here. */
  const servers = useServerOptions()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<SubdomainFormInput, unknown, SubdomainFormValues>({
    resolver: zodResolver(subdomainSchema(domainName)),
    defaultValues: EMPTY_SUBDOMAIN
  })
  const report = useSaveFailure(
    takenField(SUBDOMAIN_EXISTS, (error) => {
      setError('label', error)
    })
  )

  const submit = handleSubmit(async (values) => {
    const subdomain = {
      ...values,
      services: [...services],
      idAppDatabaseUsers: linked.map((user) => user.id),
      newDatabaseUsers: created.map((user) => user.input)
    }

    report(await onSave(subdomain))
  })

  const servicesFull = services.length >= SUBDOMAIN_LIST_MAX
  const linkedFull = linked.length >= SUBDOMAIN_LIST_MAX
  const createdFull = created.length >= SUBDOMAIN_LIST_MAX

  const close = () => {
    setOpen(null)
  }

  const addService = (service: ServiceFormValues): Promise<string | null> => {
    setServices([...services, service])
    close()
    return Promise.resolve(null)
  }

  const addLinked = (user: LinkedDraft): Promise<string | null> => {
    if (linked.some((other) => other.id === user.id)) return Promise.resolve(LINKED_DRAFT_TWICE)

    setLinked([...linked, user])
    close()
    return Promise.resolve(null)
  }

  const addCreated = (user: NewUserDraft) => {
    setCreated([...created, user])
    close()
  }

  return (
    <div role="group" aria-label="New subdomain" className="flex flex-col gap-4">
      <FormCorner>
        <IconButton label="Cancel subdomain form" onClick={onCancel}>
          <IconX />
        </IconButton>
      </FormCorner>
      <form id={formId} onSubmit={submit} noValidate className="field-grid">
        <SubdomainFields register={register} errors={errors} />
      </form>

      <DraftSection
        title="Services to create"
        actions={
          <IconButton
            label="Add a service"
            disabled={servicesFull}
            onClick={() => {
              setOpen('service')
            }}
          >
            <IconPlus />
          </IconButton>
        }
      >
        {services.length === 0 ? (
          <p className="text-sm text-ink-muted">No services.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {services.map((service) => (
              <DraftItem
                key={service.name}
                name={`service ${service.name}`}
                onRemove={() => {
                  setServices(services.filter((other) => other !== service))
                }}
              >
                <ServiceSummary
                  service={service}
                  server={servers.page?.options.find((option) => option.id === service.idServer)?.label}
                />
              </DraftItem>
            ))}
          </ul>
        )}
        {servicesFull ? <Full things="services" /> : null}
        {open === 'service' ? (
          <ServiceForm
            ref={focusFirstField}
            initial={EMPTY_SERVICE}
            billable={billable}
            schema={draftServiceSchema(services)}
            submitLabel="Save this service"
            onSave={addService}
            onCancel={close}
          />
        ) : null}
      </DraftSection>

      <DraftSection
        title="Database users to add"
        actions={
          <>
            <IconButton
              label="Link an existing user"
              disabled={linkedFull}
              onClick={() => {
                setOpen('link')
              }}
            >
              <IconLink />
            </IconButton>
            <IconButton
              label="Add a new database user"
              disabled={createdFull}
              onClick={() => {
                setOpen('user')
              }}
            >
              <IconUserPlus />
            </IconButton>
          </>
        }
      >
        {linked.length + created.length === 0 ? (
          <p className="text-sm text-ink-muted">No database users.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {linked.map((user) => (
              <DraftItem
                key={user.id}
                name={user.name}
                onRemove={() => {
                  setLinked(linked.filter((other) => other !== user))
                }}
              >
                <span className="flex flex-wrap items-center gap-2 text-sm">
                  {user.name}
                  <Badge tone="neutral">Existing user</Badge>
                </span>
              </DraftItem>
            ))}
            {created.map((user) => (
              <DraftItem
                key={newUserKey(user.input)}
                name={user.name}
                onRemove={() => {
                  setCreated(created.filter((other) => other !== user))
                }}
              >
                <span className="flex flex-wrap items-center gap-2 text-sm">
                  {user.name}
                  <Badge tone="neutral">
                    {user.input.newDatabase
                      ? `New ${ENGINE_WORDS[user.engine].user} and ${ENGINE_WORDS[user.engine].database}`
                      : `New ${ENGINE_WORDS[user.engine].user}`}
                  </Badge>
                </span>
                <p className="text-sm text-ink-muted">{rolesText(user.roles)}</p>
              </DraftItem>
            ))}
          </ul>
        )}
        {linkedFull ? <Full things="existing users" /> : null}
        {createdFull ? <Full things="new users" /> : null}
        {open === 'link' ? <LinkUserForm onLink={addLinked} onCancel={close} /> : null}
        {open === 'user' ? (
          <div ref={focusFirstField}>
            <NewUserDraftForm listed={created} onAdd={addCreated} onCancel={close} />
          </div>
        ) : null}
      </DraftSection>

      {open === null ? null : (
        <p className="text-sm text-ink-muted">Save or cancel the open form before you save the subdomain.</p>
      )}
      <SaveButton label="Save new subdomain" form={formId} disabled={isSubmitting || open !== null} />
    </div>
  )
}
