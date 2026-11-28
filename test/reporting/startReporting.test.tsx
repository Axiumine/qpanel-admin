import { captureException, captureMessage, flush, getClient, getCurrentScope } from '@sentry/react'
import { CatchBoundary } from '@tanstack/react-router'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { startReporting, TUNNEL_PATH } from '@/reporting/startReporting'

/*
 * The real SDK, started as the app starts it, with `fetch` standing in for the network: what is asserted is the request that would
 * leave the browser.
 */

const SECRET = 'a-made-up-secret-value'
const DSN = 'https://public@collector.example.test/42'
const ON = { sentryDsn: DSN, sentryEnvironment: 'staging' }
const ORIGIN = window.location.origin

/** Every request the SDK made. The SDK keeps the first `fetch` it finds, so this one function serves every test. */
const sent = vi.fn((_url: string, _init: RequestInit) => Promise.resolve(new Response('{}', { status: 200 })))

beforeEach(() => {
  sent.mockClear()
  vi.stubGlobal('fetch', sent)
})

afterEach(async () => {
  await getClient()?.close(0)
  getCurrentScope().setClient(undefined)
  window.history.replaceState(null, '', '/')
})

interface Report {
  readonly event: Record<string, unknown> & {
    exception: {
      values: { type: string; mechanism?: { handled: boolean }; stacktrace?: { frames: Record<string, unknown>[] } }[]
    }
  }
  readonly header: Record<string, unknown>
}

/** Waits for the SDK to send what it holds, and reads the one report it sent. */
const theReport = async (): Promise<Report> => {
  await flush(2000)
  expect(sent).toHaveBeenCalledTimes(1)
  const lines = String(sent.mock.calls[0]?.[1].body).split('\n')

  return { header: JSON.parse(lines[0] as string), event: JSON.parse(lines[2] as string) }
}

/**
 * An error as a failing library might build one: the secret in its message, in its cause, in a property, in the addresses of its
 * frames, and in lines of the message made to look like frames (the last two are lines the SDK rewrites as it reads them).
 */
const leakyError = () => {
  const cause = new RangeError(`cause: ${SECRET}`)
  cause.stack = `RangeError: cause: ${SECRET}\n    at connect (${ORIGIN}/assets/driver.js?password=${SECRET}:7:9)`
  const message = [
    `refused ${SECRET}`,
    `    at ${SECRET} (${ORIGIN}/${SECRET}:1:1)`,
    `    at ${SECRET} (data:${SECRET},x)`,
    `    at safari-extension@x (${SECRET}:1:1)`
  ].join('\n')
  const error = new TypeError(message, { cause })
  error.stack = `TypeError: ${message}\n    at save (${ORIGIN}/assets/app.js?token=${SECRET}#${SECRET}:12:34)`
  Object.assign(error, { password: SECRET })

  return error
}

/** React's own handler prints what a boundary catches, and so does the app's: kept out of the test's output. */
const silencedConsole = () => vi.spyOn(console, 'error').mockImplementation(() => undefined)

const bodyOfTheRequest = () => String(sent.mock.calls[0]?.[1].body)

describe('startReporting without a DSN', () => {
  it('starts nothing, sends nothing and leaves the root as it is', async () => {
    expect(startReporting({ sentryDsn: '', sentryEnvironment: 'staging' })).toStrictEqual({})

    captureException(new Error('unheard'))
    window.onerror?.('unheard', 'http://localhost/', 1, 1, new Error('unheard'))
    await flush(100)

    expect(getClient()).toBeUndefined()
    expect(sent).not.toHaveBeenCalled()
  })
})

describe('startReporting with a DSN', () => {
  it('sends an error the root caught to this origin, with no cookie and no address, and still prints it', async () => {
    const printed = silencedConsole()
    const failure = new TypeError('it failed')
    const { onCaughtError } = startReporting(ON)

    onCaughtError?.(failure, {})
    const { header, event } = await theReport()

    expect(printed).toHaveBeenCalledExactlyOnceWith(failure)

    expect(sent.mock.calls[0]?.[0]).toBe(TUNNEL_PATH)
    expect(TUNNEL_PATH).toBe('/sentry-tunnel')
    expect(sent.mock.calls[0]?.[1]).toMatchObject({ method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer' })
    expect(header['dsn']).toBe(DSN)
    expect(event['environment']).toBe('staging')
    expect(event.exception.values.map((value) => value.type)).toStrictEqual(['TypeError'])
    expect(event['sdk']).toMatchObject({ settings: { infer_ip: 'never' } })
  })

  it('sends no text of the error, of its cause, of the address or of the console', async () => {
    silencedConsole()
    const { onCaughtError } = startReporting(ON)
    window.history.replaceState(null, '', `/confirm-email?token=${SECRET}#${SECRET}`)
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    console.warn(SECRET)

    onCaughtError?.(leakyError(), { componentStack: SECRET })
    const { event } = await theReport()

    expect(warned).toHaveBeenCalledWith(SECRET)
    expect(bodyOfTheRequest()).not.toContain(SECRET)
    expect(event.exception.values.map((value) => value.type)).toStrictEqual(['RangeError', 'TypeError'])
    expect(event.exception.values.map((value) => value.stacktrace?.frames)).toStrictEqual([
      [expect.objectContaining({ function: 'connect', filename: `${ORIGIN}/assets/driver.js`, lineno: 7, colno: 9 })],
      [expect.objectContaining({ function: 'save', filename: `${ORIGIN}/assets/app.js`, lineno: 12, colno: 34 })]
    ])
    for (const field of ['message', 'request', 'breadcrumbs', 'user', 'extra', 'contexts', 'transaction']) {
      expect(event).not.toHaveProperty(field)
    }
  })

  it('hears what an error boundary of a React root catches', async () => {
    silencedConsole()
    const Broken = (): never => {
      throw new RangeError(SECRET)
    }
    const root = createRoot(document.createElement('div'), startReporting(ON))

    await act(async () => {
      root.render(
        <CatchBoundary getResetKey={() => 'once'} errorComponent={() => 'caught'}>
          <Broken />
        </CatchBoundary>
      )
    })
    const { event } = await theReport()

    expect(bodyOfTheRequest()).not.toContain(SECRET)
    expect(event.exception.values.map((value) => value.type)).toStrictEqual(['RangeError'])
    act(() => root.unmount())
  })

  it('hears an uncaught error, and names the page it came from without its query', async () => {
    startReporting(ON)
    window.history.replaceState(null, '', `/confirm-email?token=${SECRET}`)

    window.onerror?.(`Uncaught ${SECRET}`, window.location.href, 5, 6, undefined)
    const { event } = await theReport()

    expect(bodyOfTheRequest()).not.toContain(SECRET)
    expect(event.exception.values[0]?.mechanism?.handled).toBe(false)
    expect(event.exception.values[0]?.stacktrace?.frames?.[0]?.['filename']).toBe(`${ORIGIN}/confirm-email`)
  })

  it('hears a rejection nobody handled, and sends nothing of its value', async () => {
    startReporting(ON)

    window.onunhandledrejection?.call(window, { reason: SECRET } as PromiseRejectionEvent)
    const { event } = await theReport()

    expect(bodyOfTheRequest()).not.toContain(SECRET)
    expect(event.exception.values.map((value) => value.type)).toStrictEqual(['UnhandledRejection'])
  })

  it('sends nothing for a message, which reports no error', async () => {
    startReporting(ON)

    captureMessage(SECRET)
    await flush(2000)

    expect(sent).not.toHaveBeenCalled()
  })

  it('turns on the two integrations it names and no other, and sends no report of its own', () => {
    startReporting(ON)

    expect(
      getClient()
        ?.getOptions()
        .integrations.map((integration) => integration.name)
    ).toStrictEqual(['GlobalHandlers', 'LinkedErrors'])
    expect(getClient()?.getOptions().sendClientReports).toBe(false)
  })
})
