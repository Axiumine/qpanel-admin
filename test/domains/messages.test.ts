import { CombinedError } from '@urql/core'
import { GraphQLError } from 'graphql'
import { describe, expect, it } from 'vitest'

import {
  ADDRESS_DRAFT_TWICE,
  DATABASE_DRAFT_TWICE,
  DOMAIN_DELETE_UNAVAILABLE,
  DOMAIN_EXISTS,
  DOMAIN_GONE,
  DOMAIN_LOAD_UNAVAILABLE,
  DOMAIN_REFUSED,
  DOMAIN_SAVE_UNAVAILABLE,
  domainDeleteFailure,
  domainLoadFailure,
  DOMAINS_LOAD_UNAVAILABLE,
  domainSaveFailure,
  LAN_DOMAINS_LOAD_UNAVAILABLE,
  LINKED_DRAFT_TWICE,
  SERVICE_DELETE_UNAVAILABLE,
  SERVICE_DRAFT_TWICE,
  SERVICE_GONE,
  SERVICE_REFUSED,
  SERVICE_SAVE_UNAVAILABLE,
  SERVICE_TAKEN,
  serviceCreateFailure,
  serviceDeleteFailure,
  serviceUpdateFailure,
  SUBDOMAIN_CONTENTS_REFUSED,
  SUBDOMAIN_CONTENTS_TAKEN,
  SUBDOMAIN_DELETE_UNAVAILABLE,
  SUBDOMAIN_EXISTS,
  SUBDOMAIN_GONE,
  SUBDOMAIN_REFUSED,
  SUBDOMAIN_SAVE_UNAVAILABLE,
  subdomainCreateFailure,
  subdomainDeleteFailure,
  subdomainUpdateFailure,
  USERNAME_DRAFT_TWICE
} from '@/domains/messages'

const coded = (code: string) =>
  new CombinedError({ graphQLErrors: [new GraphQLError('a message of the service', { extensions: { code } })] })
const unreachable = new CombinedError({ networkError: new Error('offline') })

describe('the domain, subdomain and service sentences', () => {
  it('are fixed text', () => {
    expect(DOMAINS_LOAD_UNAVAILABLE).toBe('Could not load the domains. Try again in a moment.')
    expect(LAN_DOMAINS_LOAD_UNAVAILABLE).toBe('Could not load the LAN websites. Try again in a moment.')
    expect(DOMAIN_LOAD_UNAVAILABLE).toBe('Could not load the domain. Try again in a moment.')
    expect(DOMAIN_GONE).toBe('This domain no longer exists. Reload the page.')
    expect(DOMAIN_REFUSED).toBe('The domain was not saved: a value was refused. Check the fields and save again.')
    expect(DOMAIN_EXISTS).toBe('A domain with this name already exists. Choose another name.')
    expect(DOMAIN_SAVE_UNAVAILABLE).toBe('Could not save the domain. Try again in a moment.')
    expect(DOMAIN_DELETE_UNAVAILABLE).toBe('Could not delete the domain. Try again in a moment.')
    expect(SUBDOMAIN_GONE).toBe('This subdomain no longer exists. Reload the page.')
    expect(SUBDOMAIN_REFUSED).toBe('The subdomain was not saved: check the label and save again.')
    expect(SUBDOMAIN_EXISTS).toBe('This domain already has a subdomain with that label. Choose another label.')
    expect(SUBDOMAIN_SAVE_UNAVAILABLE).toBe('Could not save the subdomain. Try again in a moment.')
    expect(SUBDOMAIN_DELETE_UNAVAILABLE).toBe('Could not delete the subdomain. Try again in a moment.')
    expect(SERVICE_GONE).toBe('This service no longer exists. Reload the page.')
    expect(SERVICE_REFUSED).toBe('The service was not saved: a value was refused. Check the fields and save again.')
    expect(SERVICE_TAKEN).toBe(
      'Already taken: this subdomain has a service with that name, or a service on that server uses the same IP (or localhost) and port. Change the name, the IP or the port.'
    )
    expect(SUBDOMAIN_CONTENTS_REFUSED).toBe(
      'The subdomain was not saved: check the label, the services and the database users, and save again.'
    )
    expect(SUBDOMAIN_CONTENTS_TAKEN).toBe(
      'Something is already taken: the label, a service name, an address and port on a server, a database name or a username. Change it and save again.'
    )
    expect(SERVICE_DRAFT_TWICE).toBe('Another service here already has that name. Choose another name.')
    expect(LINKED_DRAFT_TWICE).toBe('This user is already in the list. Choose another.')
    expect(ADDRESS_DRAFT_TWICE).toBe(
      'Another service here already uses this address and port on that server. Change the address or the port.'
    )
    expect(DATABASE_DRAFT_TWICE).toBe(
      'Another new user here already makes a database with that name. Add a second user to it once the subdomain exists.'
    )
    expect(USERNAME_DRAFT_TWICE).toBe('Another new user here already has that name on this database. Choose another username.')
    expect(SERVICE_SAVE_UNAVAILABLE).toBe('Could not save the service. Try again in a moment.')
    expect(SERVICE_DELETE_UNAVAILABLE).toBe('Could not delete the service. Try again in a moment.')
  })
})

describe('domainLoadFailure', () => {
  it('says the domain is gone for NOT_FOUND, and that it could not be read for anything else', () => {
    expect(domainLoadFailure(coded('NOT_FOUND'))).toBe(DOMAIN_GONE)
    expect(domainLoadFailure(coded('INTERNAL'))).toBe(DOMAIN_LOAD_UNAVAILABLE)
    expect(domainLoadFailure(coded('BAD_USER_INPUT'))).toBe(DOMAIN_LOAD_UNAVAILABLE)
    expect(domainLoadFailure(unreachable)).toBe(DOMAIN_LOAD_UNAVAILABLE)
    expect(domainLoadFailure(undefined)).toBe(DOMAIN_LOAD_UNAVAILABLE)
  })
})

describe('domainSaveFailure', () => {
  it.each([
    ['BAD_USER_INPUT', DOMAIN_REFUSED],
    ['CONFLICT', DOMAIN_EXISTS],
    ['NOT_FOUND', DOMAIN_GONE],
    ['INTERNAL', DOMAIN_SAVE_UNAVAILABLE]
  ])('says its own sentence for %s', (code, sentence) => {
    expect(domainSaveFailure(coded(code))).toBe(sentence)
  })

  it('says it could not save when the service cannot be reached, or says nothing', () => {
    expect(domainSaveFailure(unreachable)).toBe(DOMAIN_SAVE_UNAVAILABLE)
    expect(domainSaveFailure(undefined)).toBe(DOMAIN_SAVE_UNAVAILABLE)
  })
})

describe('domainDeleteFailure', () => {
  it('says the domain is gone for NOT_FOUND, and that it could not be deleted for anything else', () => {
    expect(domainDeleteFailure(coded('NOT_FOUND'))).toBe(DOMAIN_GONE)
    expect(domainDeleteFailure(coded('CONFLICT'))).toBe(DOMAIN_DELETE_UNAVAILABLE)
    expect(domainDeleteFailure(unreachable)).toBe(DOMAIN_DELETE_UNAVAILABLE)
    expect(domainDeleteFailure(undefined)).toBe(DOMAIN_DELETE_UNAVAILABLE)
  })
})

describe('the subdomain failures', () => {
  it.each([
    ['BAD_USER_INPUT', SUBDOMAIN_REFUSED],
    ['CONFLICT', SUBDOMAIN_EXISTS],
    ['NOT_FOUND', DOMAIN_GONE],
    ['INTERNAL', SUBDOMAIN_SAVE_UNAVAILABLE]
  ])('say, for a subdomain that is created, %s as its own sentence: a NOT_FOUND is the domain', (code, sentence) => {
    expect(subdomainCreateFailure(coded(code), false)).toBe(sentence)
  })

  it.each([
    ['BAD_USER_INPUT', SUBDOMAIN_CONTENTS_REFUSED],
    ['CONFLICT', SUBDOMAIN_CONTENTS_TAKEN],
    ['NOT_FOUND', DOMAIN_GONE],
    ['INTERNAL', SUBDOMAIN_SAVE_UNAVAILABLE]
  ])('say, for a subdomain created with services or users, %s as a sentence that names all of them', (code, sentence) => {
    expect(subdomainCreateFailure(coded(code), true)).toBe(sentence)
  })

  it.each([
    ['BAD_USER_INPUT', SUBDOMAIN_REFUSED],
    ['CONFLICT', SUBDOMAIN_EXISTS],
    ['NOT_FOUND', SUBDOMAIN_GONE],
    ['INTERNAL', SUBDOMAIN_SAVE_UNAVAILABLE]
  ])('say, for a subdomain that is changed, %s as its own sentence: a NOT_FOUND is the subdomain', (code, sentence) => {
    expect(subdomainUpdateFailure(coded(code))).toBe(sentence)
  })

  it('say it could not save when the service cannot be reached', () => {
    expect(subdomainCreateFailure(unreachable, false)).toBe(SUBDOMAIN_SAVE_UNAVAILABLE)
    expect(subdomainUpdateFailure(undefined)).toBe(SUBDOMAIN_SAVE_UNAVAILABLE)
  })

  it('say the subdomain is gone for a delete that finds nothing, and that it could not be deleted for anything else', () => {
    expect(subdomainDeleteFailure(coded('NOT_FOUND'))).toBe(SUBDOMAIN_GONE)
    expect(subdomainDeleteFailure(coded('INTERNAL'))).toBe(SUBDOMAIN_DELETE_UNAVAILABLE)
    expect(subdomainDeleteFailure(undefined)).toBe(SUBDOMAIN_DELETE_UNAVAILABLE)
  })
})

describe('the service failures', () => {
  it.each([
    ['BAD_USER_INPUT', SERVICE_REFUSED],
    ['CONFLICT', SERVICE_TAKEN],
    ['NOT_FOUND', SUBDOMAIN_GONE],
    ['INTERNAL', SERVICE_SAVE_UNAVAILABLE]
  ])('say, for a service that is created, %s as its own sentence: a NOT_FOUND is the subdomain', (code, sentence) => {
    expect(serviceCreateFailure(coded(code))).toBe(sentence)
  })

  it.each([
    ['BAD_USER_INPUT', SERVICE_REFUSED],
    ['CONFLICT', SERVICE_TAKEN],
    ['NOT_FOUND', SERVICE_GONE],
    ['INTERNAL', SERVICE_SAVE_UNAVAILABLE]
  ])('say, for a service that is changed, %s as its own sentence: a NOT_FOUND is the service', (code, sentence) => {
    expect(serviceUpdateFailure(coded(code))).toBe(sentence)
  })

  it('say it could not save when the service cannot be reached', () => {
    expect(serviceCreateFailure(unreachable)).toBe(SERVICE_SAVE_UNAVAILABLE)
    expect(serviceUpdateFailure(undefined)).toBe(SERVICE_SAVE_UNAVAILABLE)
  })

  it('say the service is gone for a delete that finds nothing, and that it could not be deleted for anything else', () => {
    expect(serviceDeleteFailure(coded('NOT_FOUND'))).toBe(SERVICE_GONE)
    expect(serviceDeleteFailure(coded('INTERNAL'))).toBe(SERVICE_DELETE_UNAVAILABLE)
    expect(serviceDeleteFailure(undefined)).toBe(SERVICE_DELETE_UNAVAILABLE)
  })
})
