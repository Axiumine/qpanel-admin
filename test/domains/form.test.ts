import { describe, expect, it } from 'vitest'

import {
  domainToFormInput,
  EMPTY_DOMAIN,
  EMPTY_LAN_DOMAIN,
  EMPTY_SERVICE,
  EMPTY_SUBDOMAIN,
  lanDomainToFormInput,
  serviceToFormInput,
  subdomainToFormInput
} from '@/domains/form'
import { domainSchema } from '@/domains/schemas'

describe('a LAN website in its form', () => {
  it('starts empty, with no client', () => {
    expect(EMPTY_LAN_DOMAIN).toEqual({ name: '', idClient: '', notes: '' })
  })

  it('takes a saved one back, the readable name where the rule reads it, a blank for what it does not have', () => {
    expect(lanDomainToFormInput({ name: 'xn--mller-kva.lan', unicodeName: 'müller.lan' })).toEqual({
      name: 'müller.lan',
      idClient: '',
      notes: ''
    })
    expect(
      lanDomainToFormInput({ name: 'app.example.lan', unicodeName: 'app.example.lan', idClient: null, notes: null })
    ).toEqual({ name: 'app.example.lan', idClient: '', notes: '' })
    expect(
      lanDomainToFormInput({ name: 'app.example.lan', unicodeName: 'app.example.lan', idClient: 'cli-1', notes: 'n' })
    ).toEqual({ name: 'app.example.lan', idClient: 'cli-1', notes: 'n' })
  })
})

describe('EMPTY_DOMAIN', () => {
  it('starts on the service defaults: an annual invoice, 30 days to pay, no auto-renew', () => {
    expect(EMPTY_DOMAIN).toEqual({
      name: '',
      idRegistrar: '',
      idClient: '',
      expiresOn: '',
      price: '',
      invoiceFrequency: 'ANNUAL',
      paymentTermsDays: '30',
      autoRenew: false,
      notes: ''
    })
  })
})

describe('domainToFormInput', () => {
  const saved = {
    name: 'xn--mller-kva.de',
    unicodeName: 'müller.de',
    idRegistrar: 'reg-1',
    idClient: 'cli-1',
    expiresOn: '2027-03-15',
    priceCents: 123_450,
    invoiceFrequency: 'QUARTERLY',
    paymentTermsDays: 0,
    autoRenew: true,
    notes: 'keep'
  } as const

  it('puts each saved value in its field: the name as a person reads it, the price in euro, the terms as text', () => {
    expect(domainToFormInput(saved)).toEqual({
      name: 'müller.de',
      idRegistrar: 'reg-1',
      idClient: 'cli-1',
      expiresOn: '2027-03-15',
      price: '1,234.50',
      invoiceFrequency: 'QUARTERLY',
      paymentTermsDays: '0',
      autoRenew: true,
      notes: 'keep'
    })
  })

  // The service stores any of these, typed in the `xn--` form, but neither it nor the form reads the form a person sees.
  // Filled with that form, the name would be refused and nothing else of the domain could be saved.
  it.each([
    ['a middle dot', 'xn--parallel-koa.cat', 'paral·lel.cat'],
    ['an emoji', 'xn--ls8h.example', '💩.example'],
    ['a symbol', 'xn--i-7iq.example', 'i❤.example']
  ])('keeps the stored form of a name with %s, which saves as it is', (_label, name, unicodeName) => {
    const filled = domainToFormInput({ ...saved, name, unicodeName })

    expect(filled.name).toBe(name)
    expect(domainSchema.parse(filled).name).toBe(name)
  })

  // Saving must never rename a domain: a readable form that the rule takes for another name is not used either.
  it('keeps the stored form when the readable one reads back as another name', () => {
    expect(domainToFormInput({ ...saved, name: 'xn--mller-kva.de', unicodeName: 'muller.de' }).name).toBe('xn--mller-kva.de')
  })

  it('writes an empty string for notes that are null or missing', () => {
    expect(domainToFormInput({ ...saved, notes: null }).notes).toBe('')

    const { notes: _notes, ...withoutNotes } = saved

    expect(domainToFormInput(withoutNotes).notes).toBe('')
  })
})

describe('EMPTY_SUBDOMAIN', () => {
  it('has no label, no environment and no notes', () => {
    expect(EMPTY_SUBDOMAIN).toEqual({ label: '', environment: '', notes: '' })
  })
})

describe('subdomainToFormInput', () => {
  it('puts each saved value in its field', () => {
    expect(subdomainToFormInput({ label: 'api.staging', environment: 'STAGING', notes: 'n' })).toEqual({
      label: 'api.staging',
      environment: 'STAGING',
      notes: 'n'
    })
  })

  it('writes an empty string for an environment and notes that are null or missing', () => {
    expect(subdomainToFormInput({ label: 'www', environment: null, notes: null })).toEqual({
      label: 'www',
      environment: '',
      notes: ''
    })
    expect(subdomainToFormInput({ label: 'www' })).toEqual({ label: 'www', environment: '', notes: '' })
  })
})

describe('EMPTY_SERVICE', () => {
  it('has no port, is not invoiced on its own, and holds the billing defaults behind that choice', () => {
    expect(EMPTY_SERVICE).toEqual({
      name: '',
      idServer: '',
      host: '',
      port: '',
      url: '',
      version: '',
      repositoryUrl: '',
      notes: '',
      invoiced: false,
      price: '',
      invoiceFrequency: 'ANNUAL',
      paymentTermsDays: '30'
    })
  })
})

describe('serviceToFormInput', () => {
  it('puts a service that is invoiced on its own in the form with the group on', () => {
    expect(
      serviceToFormInput({
        name: 'api',
        idServer: 'srv-1',
        host: '10.0.0.5',
        port: 8080,
        url: 'https://api.example.test',
        version: '2.4.1',
        repositoryUrl: 'git@git.example.test:agency/api.git',
        notes: 'n',
        priceCents: 999,
        invoiceFrequency: 'MONTHLY',
        paymentTermsDays: 15
      })
    ).toEqual({
      name: 'api',
      idServer: 'srv-1',
      host: '10.0.0.5',
      port: '8080',
      url: 'https://api.example.test',
      version: '2.4.1',
      repositoryUrl: 'git@git.example.test:agency/api.git',
      notes: 'n',
      invoiced: true,
      price: '9.99',
      invoiceFrequency: 'MONTHLY',
      paymentTermsDays: '15'
    })
  })

  it('puts a service with a price of nothing in the form with the group on', () => {
    expect(serviceToFormInput({ name: 'api', priceCents: 0, invoiceFrequency: 'ONE_OFF', paymentTermsDays: 0 })).toMatchObject({
      invoiced: true,
      price: '0.00',
      invoiceFrequency: 'ONE_OFF',
      paymentTermsDays: '0'
    })
  })

  it('puts a service with no price, no port and no notes in the form with the group off, on the defaults', () => {
    const empty = { ...EMPTY_SERVICE, name: 'web' }

    expect(
      serviceToFormInput({
        name: 'web',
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
      })
    ).toEqual({ ...empty })
    expect(serviceToFormInput({ name: 'web' })).toEqual({ ...empty })
  })
})
