import type { ErrorEvent } from '@sentry/react'
import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'

import { withholdText } from '@/reporting/withholdText'

/** What must never leave: it is put in every place of an event that holds a text. */
const MARK = 'qzx9-secret'

const ORIGIN = window.location.origin

const secret = fc.string({ maxLength: 20 }).map((text) => `${text}${MARK}${text}`)

/** A frame's file: this app's or not, with the secret in the query, the fragment or the whole address. */
const filename = fc.oneof(
  secret.map((text) => `${ORIGIN}/assets/index.js?token=${text}`),
  secret.map((text) => `${ORIGIN}/assets/index.js#${text}`),
  secret.map((text) => `https://elsewhere.example/${text}`),
  secret,
  fc.constant(`${ORIGIN}/assets/app.js`)
)

const frame = fc.record(
  {
    filename,
    function: fc.constant('render'),
    lineno: fc.nat(),
    abs_path: secret,
    context_line: secret,
    module: secret,
    vars: fc.record({ password: secret })
  },
  { requiredKeys: [] }
)

const exception = fc.record(
  {
    // A class name has no hyphen, so a type that holds the mark is not one.
    type: secret,
    value: secret,
    module: secret,
    mechanism: fc.record({ type: fc.constant('generic'), handled: fc.boolean(), data: fc.record({ extra: secret }) }),
    stacktrace: fc.record({ frames: fc.array(frame, { maxLength: 4 }) })
  },
  { requiredKeys: ['value'] }
)

const event = fc.record(
  {
    event_id: fc.constant('id-1'),
    message: secret,
    transaction: secret,
    server_name: secret,
    request: fc.record({ url: secret, data: secret }),
    user: fc.record({ email: secret }),
    extra: fc.record({ detail: secret }),
    tags: fc.record({ tag: secret }),
    breadcrumbs: fc.array(fc.record({ message: secret }), { maxLength: 2 }),
    exception: fc.record({ values: fc.array(exception, { maxLength: 3 }) })
  },
  { requiredKeys: [] }
)

describe('an error report', () => {
  it('carries no text of the event it is built from, wherever the text was', async () => {
    await fc.assert(
      fc.property(event, (built) => {
        const sent = withholdText(built as unknown as ErrorEvent)

        expect(sent === null).toBe(built.exception?.values === undefined)
        expect(JSON.stringify(sent)).not.toContain(MARK)
      }),
      { numRuns: 200 }
    )
  })

  it('drops a frame whose file a message of the report names', async () => {
    await fc.assert(
      fc.property(fc.stringMatching(/^[a-z0-9]{1,20}$/u), fc.string(), (path, around) => {
        const file = `${ORIGIN}/${path}`
        const sent = withholdText({
          exception: { values: [{ value: `${around}${file}${around}`, stacktrace: { frames: [{ filename: file }] } }] }
        } as unknown as ErrorEvent)

        expect(sent?.exception?.values?.[0]?.stacktrace?.frames).toEqual([])
      })
    )
  })
})
