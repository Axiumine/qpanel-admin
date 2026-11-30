import { describe, expect, it } from 'vitest'

import { locales } from '@/lib/locale'

import { stubLocale } from '../helpers/locale'

describe('locales', () => {
  it('are the browser languages, in their order', () => {
    stubLocale('it-IT', 'it', 'en-US')

    expect(locales()).toStrictEqual(['it-IT', 'it', 'en-US'])
  })

  it('are asked of the browser each time', () => {
    stubLocale('it-IT')
    expect(locales()).toStrictEqual(['it-IT'])

    stubLocale('de-DE')

    expect(locales()).toStrictEqual(['de-DE'])
  })

  it('leave out a tag that Intl refuses, which some browsers report', () => {
    stubLocale('en-US@posix', '', 'x', 'fr-FR')

    expect(locales()).toStrictEqual(['fr-FR'])
  })

  it('are none when the browser has none to give', () => {
    stubLocale()

    expect(locales()).toStrictEqual([])
  })
})
