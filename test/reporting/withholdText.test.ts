import type { ErrorEvent, StackFrame } from '@sentry/react'
import { describe, expect, it } from 'vitest'

import { withholdText } from '@/reporting/withholdText'

const SECRET = 'a-made-up-secret-value'
const ORIGIN = window.location.origin
const FILE = `${ORIGIN}/assets/index.js`

const frame = (overrides: Partial<StackFrame> = {}): StackFrame => ({
  function: 'render',
  filename: FILE,
  lineno: 3,
  colno: 14,
  in_app: true,
  ...overrides
})

/** What is left of `frame()` in the event that is sent. */
const KEPT = { function: 'render', lineno: 3, colno: 14, in_app: true, filename: FILE }

/** An event of one error, as the SDK builds one, with the fields a test adds or replaces. */
const eventOf = (error: Record<string, unknown> = {}, overrides: Record<string, unknown> = {}) =>
  ({
    event_id: 'id-1',
    timestamp: 1_800_000_000,
    platform: 'javascript',
    level: 'error',
    environment: 'staging',
    exception: { values: [{ type: 'TypeError', value: 'it failed', stacktrace: { frames: [frame()] }, ...error }] },
    ...overrides
  }) as unknown as ErrorEvent

const firstError = (event: ErrorEvent) => withholdText(event)?.exception?.values?.[0]

const framesOf = (event: ErrorEvent) => firstError(event)?.stacktrace?.frames

describe('withholdText', () => {
  it('keeps which report it is, where the app runs, the class of the error, how it was caught and its frames', () => {
    const event = eventOf({ mechanism: { type: 'onerror', handled: false } })

    expect(withholdText(event)).toStrictEqual({
      event_id: 'id-1',
      timestamp: 1_800_000_000,
      platform: 'javascript',
      level: 'error',
      environment: 'staging',
      type: undefined,
      exception: {
        values: [
          {
            type: 'TypeError',
            mechanism: { type: 'onerror', handled: false },
            stacktrace: { frames: [KEPT] }
          }
        ]
      }
    })
  })

  it('copies nothing else of the event, of an error, of how it was caught or of a frame', () => {
    const event = eventOf(
      {
        value: `refused: ${SECRET}`,
        module: SECRET,
        thread_id: SECRET,
        mechanism: { type: 'onerror', handled: false, data: { value: SECRET }, source: SECRET },
        stacktrace: {
          frames: [
            frame({
              vars: { password: SECRET },
              context_line: SECRET,
              pre_context: [SECRET],
              post_context: [SECRET],
              module: SECRET,
              abs_path: SECRET
            })
          ],
          frames_omitted: [1, 2]
        }
      },
      {
        message: SECRET,
        logentry: { message: SECRET },
        request: { url: `https://qpanel.example.test/confirm-email?token=${SECRET}`, headers: { Referer: SECRET } },
        breadcrumbs: [{ message: SECRET }],
        user: { email: SECRET },
        extra: { value: SECRET },
        tags: { value: SECRET },
        contexts: { page: { value: SECRET } },
        transaction: SECRET,
        fingerprint: [SECRET],
        server_name: SECRET,
        sdkProcessingMetadata: { value: SECRET }
      }
    )

    expect(JSON.stringify(withholdText(event))).not.toContain(SECRET)
    expect(withholdText(event)).toStrictEqual(withholdText(eventOf({ mechanism: { type: 'onerror', handled: false } })))
  })

  it('adds no field the event did not have', () => {
    const bare = { exception: { values: [{}] } } as unknown as ErrorEvent

    expect(withholdText(bare)).toStrictEqual({ type: undefined, exception: { values: [{ type: 'Error' }] } })
  })

  it.each([
    ['no exception', { exception: undefined }],
    ['an exception with no error in it', { exception: {} }]
  ])('sends nothing for an event with %s', (_label, overrides) => {
    expect(withholdText(eventOf({}, { message: SECRET, ...overrides }))).toBeNull()
  })

  it('keeps every error of the report, the causes among them, in order', () => {
    const event = eventOf(
      {},
      {
        exception: {
          values: [
            { type: 'RangeError', value: `cause ${SECRET}` },
            { type: 'TypeError', value: `outer ${SECRET}` }
          ]
        }
      }
    )

    expect(withholdText(event)?.exception?.values).toStrictEqual([{ type: 'RangeError' }, { type: 'TypeError' }])
  })

  it.each(['TypeError', 'DOMException', '_Failure$2', 'urql.CombinedError', 'E'.repeat(100)])(
    'keeps the class name %s',
    (type) => {
      expect(firstError(eventOf({ type }))?.type).toBe(type)
    }
  )

  it.each([
    ['words', `password ${SECRET}`],
    ['a name that starts as no name does', `1${SECRET}`],
    ['punctuation', 'Error:hunter2'],
    ['a name with text before it', ' TypeError'],
    ['a name with text after it', 'TypeError '],
    ['a name too long to be one', 'E'.repeat(101)],
    ['nothing', ''],
    ['no name', undefined]
  ])('calls an error "Error" when its class is %s', (_label, type) => {
    expect(firstError(eventOf({ type }))?.type).toBe('Error')
  })

  it.each([
    ['a query', `${FILE}?token=${SECRET}`],
    ['a fragment', `${FILE}#${SECRET}`],
    ['both', `${FILE}?token=${SECRET}#${SECRET}`],
    ['a fragment holding a question mark', `${FILE}#a?token=${SECRET}`],
    ['a query over two lines', `${FILE}?token=\n${SECRET}`]
  ])('names the file of a frame without %s', (_label, filename) => {
    expect(framesOf(eventOf({ stacktrace: { frames: [frame({ filename })] } }))?.[0]?.filename).toBe(FILE)
  })

  it('drops a frame whose file the message of the error names, which is a line of the message read as a frame', () => {
    const forged = frame({ function: SECRET, filename: `${ORIGIN}/db/login` })
    const event = eventOf({
      value: `refused\n    at ${SECRET} (${ORIGIN}/db/login:1:1)`,
      stacktrace: { frames: [forged, frame()] }
    })

    expect(framesOf(event)).toStrictEqual([KEPT])
  })

  it('drops it too when the message that names the file is another error of the report', () => {
    const event = eventOf(
      {},
      {
        exception: {
          values: [
            { type: 'Error', value: `at ${ORIGIN}/${SECRET}` },
            { type: 'Error', stacktrace: { frames: [frame({ filename: `${ORIGIN}/${SECRET}` }), frame()] } }
          ]
        }
      }
    )

    expect(withholdText(event)?.exception?.values?.[1]?.stacktrace?.frames?.map(({ filename }) => filename)).toStrictEqual([
      FILE
    ])
  })

  it.each([
    ['another host', 'https://db.example.test/login'],
    ['a host that starts as this one does', `${ORIGIN}.evil.example.test/app.js`],
    ['an address that holds this origin further on', `blob:${ORIGIN}/${SECRET}`],
    ['a browser extension', `safari-extension:${SECRET}`],
    ['inline data', `<data:${SECRET}>`],
    ['no place at all', '<anonymous>'],
    ['nothing', undefined]
  ])('drops a frame whose file is %s', (_label, filename) => {
    const foreign = frame({ filename: filename as string })

    expect(framesOf(eventOf({ stacktrace: { frames: [foreign, frame()] } }))).toStrictEqual([KEPT])
  })

  it('keeps the frames of an error that has no message', () => {
    expect(framesOf(eventOf({ value: undefined }))).toHaveLength(1)
  })
})
