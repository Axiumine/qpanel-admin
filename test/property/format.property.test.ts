import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'

import { countOf, dayOf, formatNumber, momentOf } from '@/lib/format'
import { locales } from '@/lib/locale'
import { blankToNull, optionalText } from '@/lib/optional'

import { stubLocale } from '../helpers/locale'

/** Any day a four-digit year can write. */
const moments = fc.date({
  min: new Date('1000-01-01T00:00:00.000Z'),
  max: new Date('9999-12-31T23:59:59.999Z'),
  noInvalidDate: true
})

const two = (value: number): string => String(value).padStart(2, '0')

const ukDay = (date: Date): string => `${two(date.getUTCDate())}/${two(date.getUTCMonth() + 1)}/${String(date.getUTCFullYear())}`

describe('locales', () => {
  it('keeps, in order, only tags Intl can take, whatever the browser reports', async () => {
    const tags = fc.oneof(
      fc.string(),
      fc.constantFrom('en-US@posix', 'it-IT', 'de-CH', 'C', '*', 'en_US', 'ar-EG', 'zh-u-nu-han')
    )

    await fc.assert(
      fc.property(fc.array(tags, { maxLength: 5 }), fc.integer(), (reported, value) => {
        stubLocale(...reported)
        const usable = locales()

        expect(usable).toEqual(reported.filter((tag) => usable.includes(tag)))
        expect(formatNumber(value)).not.toBe('')
      })
    )
  })
})

describe('dates', () => {
  it('write the UTC day and time of the instant, digit for digit', async () => {
    await fc.assert(
      fc.property(moments, (date) => {
        const iso = date.toISOString()
        const time = `${two(date.getUTCHours())}:${two(date.getUTCMinutes())}:${two(date.getUTCSeconds())}`

        expect(dayOf(iso)).toBe(ukDay(date))
        expect(dayOf(iso.slice(0, 10))).toBe(dayOf(iso))
        expect(momentOf(iso)).toBe(`${ukDay(date)}, ${time} UTC`)
      })
    )
  })
})

describe('quantities', () => {
  it('lose nothing but the group separators', async () => {
    await fc.assert(
      fc.property(fc.maxSafeInteger(), fc.constantFrom(['en-GB', ','], ['it-IT', '.']), (value, [locale, group]) => {
        stubLocale(locale!)

        expect(Number(formatNumber(value).replaceAll(group!, ''))).toBe(value)
      })
    )
  })

  it('count a thing in the singular for one alone', async () => {
    await fc.assert(
      fc.property(fc.nat(), (count) => {
        const words = countOf(count, 'day')

        expect(words.startsWith(`${formatNumber(count)} `)).toBe(true)
        expect(words.endsWith(' day')).toBe(count === 1)
      })
    )
  })
})

describe('optional texts', () => {
  const texts = fc.oneof(
    fc.string({ unit: 'binary', maxLength: 30 }),
    fc.array(fc.constantFrom(' ', '\t', '\n', ' ', 'a', 'é'), { maxLength: 30 }).map((parts) => parts.join(''))
  )

  it('are the trimmed text or null, never a blank, refused only past the cap, and stable when read again', async () => {
    await fc.assert(
      fc.property(texts, fc.integer({ min: 0, max: 20 }), (text, max) => {
        const schema = optionalText(max)
        const read = schema.safeParse(text)

        // Characters are code points: one outside the Basic Multilingual Plane counts once.
        expect(read.success).toBe([...text.trim()].length <= max)
        if (!read.success) return

        expect(read.data).toBe(blankToNull(text.trim()))
        expect(read.data).not.toBe('')
        expect(schema.parse(read.data ?? '')).toBe(read.data)
      })
    )
  })
})
