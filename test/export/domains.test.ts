import { describe, expect, it } from 'vitest'

import { domainsCsv } from '@/export/domains'

const domain = {
  name: 'xn--mller-kva.de',
  unicodeName: 'müller.de',
  registrarName: 'Registrar 1',
  clientName: 'Acme S.r.l.',
  expiresOn: '2027-03-15',
  priceCents: 123_405,
  invoiceFrequency: 'QUARTERLY',
  paymentTermsDays: 0,
  autoRenew: true,
  notes: '=1+1'
} as const

const rows = (csv: string) => csv.slice(1).split('\r\n').slice(0, -1)

describe('domainsCsv', () => {
  it('writes the header and a row per domain, the price with a point, the notes made harmless', () => {
    expect(rows(domainsCsv([domain, { ...domain, priceCents: 5, autoRenew: false, notes: null }]))).toEqual([
      '"Name","Name (xn-- form)","Registrar","Client","Expires on","Price (EUR)","Invoiced","Days to pay","Renews automatically","Notes"',
      '"müller.de","xn--mller-kva.de","Registrar 1","Acme S.r.l.","2027-03-15","1234.05","Quarterly","0","Yes","\'=1+1"',
      '"müller.de","xn--mller-kva.de","Registrar 1","Acme S.r.l.","2027-03-15","0.05","Quarterly","0","No",""'
    ])
  })

  it('writes the header alone for no domain', () => {
    expect(rows(domainsCsv([]))).toHaveLength(1)
  })
})
