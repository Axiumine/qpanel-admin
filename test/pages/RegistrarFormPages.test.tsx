import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconTrash } from '@/components/ui/icons'
import { ICON_MAX_BYTES, ICON_TOO_LARGE, ICON_UNREADABLE, ICON_WRONG_TYPE } from '@/registrars/icon'
import {
  REGISTRAR_GONE,
  REGISTRAR_LOAD_UNAVAILABLE,
  REGISTRAR_NAME_TAKEN,
  REGISTRAR_REFUSED,
  REGISTRAR_SAVE_UNAVAILABLE
} from '@/registrars/messages'

import {
  choose,
  countFinishedReads,
  fileOf,
  stubCanvas,
  stubFailingFileReader,
  stubImage,
  stubPendingImages
} from '../helpers/files'
import { fill, press } from '../helpers/forms'
import type { GraphQLReply } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectFormCross, expectIconButton, expectSaveButton, expectSaveOff, expectSaveOn } from '../helpers/icons'
import { ICON_DATA_URL, registrar, registrarsPage } from '../helpers/registrars'
import { renderRoute } from '../helpers/render'
import { findErrorToast } from '../helpers/toasts'

/** Three bytes, `AQID` in base64: what the service is sent for a file of `[1, 2, 3]`. */
const THREE_BYTES = new File([new Uint8Array([1, 2, 3])], 'icon.png', { type: 'image/png' })
const THREE_BYTES_ICON = { mime: 'image/png', base64: 'AQID' }

const created = { data: { createRegistrar: { id: 'reg-9' } } }
const updated = { data: { updateRegistrar: { id: 'reg-1' } } }

const preview = () => screen.queryByRole('img', { name: 'Icon preview' })
const button = (name: string) => screen.getByRole('button', { name })

/** Lets everything that waits for no more than a promise run. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)))

/** A second file of three bytes, `BAUG` in base64, to tell it from `THREE_BYTES`. */
const OTHER_BYTES = new File([new Uint8Array([4, 5, 6])], 'other.png', { type: 'image/png' })

// jsdom decodes no image: every file chosen here is a square one, unless a test says otherwise.
beforeEach(() => {
  stubImage(8, 8)
})

describe('the new registrar page', () => {
  it('shows the empty form, inside the shell, and asks the service for nothing', async () => {
    const stub = stubGraphQL({})
    const { container } = await renderRoute('/settings/registrars/new')

    expect(screen.getByRole('heading', { level: 1, name: 'New registrar' })).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('')
    expect(screen.getByLabelText('Website')).toHaveValue('')
    expect(screen.getByLabelText('Icon')).toHaveAttribute('type', 'file')
    // Its button looks like one.
    expect(screen.getByLabelText('Icon')).toHaveClass('file:border', 'file:cursor-pointer')
    expect(screen.getByLabelText('Name')).not.toHaveClass('file:border')
    expect(screen.getByLabelText('Icon')).toHaveAttribute('accept', 'image/png,image/jpeg,image/webp')
    expect(preview()).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remove icon' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Registrars' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Cancel registrar form' })).toHaveAttribute('href', '/settings/registrars')
    expect(stub.calls).toEqual([])
    expect(container).toMatchSnapshot()
    // The page is for typing: the first field has the focus.
    expect(document.activeElement).toBe(screen.getAllByRole('textbox')[0])
    expectSaveButton(button('Save new registrar'), 'Save new registrar')
    expectFormCross(screen.getByRole('link', { name: 'Cancel registrar form' }), 'Cancel registrar form')
  })

  describe('before anything is sent', () => {
    it('asks for the name, and sends nothing', async () => {
      const stub = stubGraphQL({})
      await renderRoute('/settings/registrars/new')

      press('Save new registrar')

      expect(await screen.findByText('Enter the registrar name.')).toBeInTheDocument()
      expect(screen.getByLabelText('Name')).toBeInvalid()
      expect(stub.calls).toEqual([])
    })

    it('holds the name to 100 characters, and accepts exactly 100', async () => {
      const stub = stubGraphQL({ CreateRegistrar: created, Registrars: registrarsPage([]) })
      await renderRoute('/settings/registrars/new')

      fill('Name', 'n'.repeat(101))
      press('Save new registrar')
      expect(await screen.findByText('The name is at most 100 characters.')).toBeInTheDocument()
      expect(stub.calls).toEqual([])

      fill('Name', 'n'.repeat(100))
      press('Save new registrar')
      await waitFor(() => {
        expect(stub.calls.map((call) => call.operationName)).toContain('CreateRegistrar')
      })
    })

    it.each([
      ['not an address', 'gandi'],
      ['a script', 'javascript:alert(1)'],
      ['an address of another kind', 'ftp://files.example.test'],
      ['a mail address', 'mailto:someone@example.test']
    ])('refuses a website that is %s', async (_label, address) => {
      const stub = stubGraphQL({})
      await renderRoute('/settings/registrars/new')

      fill('Name', 'Gandi')
      fill('Website', address)
      press('Save new registrar')

      expect(await screen.findByText('Enter an address that starts with http:// or https://.')).toBeInTheDocument()
      expect(stub.calls).toEqual([])
    })

    it('holds the website to 2048 characters, and accepts exactly 2048', async () => {
      const stub = stubGraphQL({ CreateRegistrar: created, Registrars: registrarsPage([]) })
      await renderRoute('/settings/registrars/new')
      const address = (length: number) => `https://example.test/${'p'.repeat(length - 'https://example.test/'.length)}`

      fill('Name', 'Gandi')
      fill('Website', address(2049))
      press('Save new registrar')
      expect(await screen.findByText('The address is at most 2048 characters.')).toBeInTheDocument()
      expect(stub.calls).toEqual([])

      fill('Website', address(2048))
      press('Save new registrar')
      await waitFor(() => {
        expect(stub.calls.map((call) => call.operationName)).toContain('CreateRegistrar')
      })
    })
  })

  describe('saving', () => {
    it('sends the name and the website, trimmed, and no icon key, then shows the list', async () => {
      const stub = stubGraphQL({ CreateRegistrar: created, Registrars: registrarsPage([registrar(9)]) })
      const { router } = await renderRoute('/settings/registrars/new')

      fill('Name', '  Gandi  ')
      fill('Website', ' https://gandi.example.test ')
      press('Save new registrar')

      await screen.findByRole('table', { name: 'Registrars' })
      expect(router.state.location.pathname).toBe('/settings/registrars')
      expect(stub.calls[0]).toMatchObject({
        operationName: 'CreateRegistrar',
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1'
      })
      expect(stub.calls[0]?.variables).toStrictEqual({ input: { name: 'Gandi', websiteUrl: 'https://gandi.example.test' } })
    })

    it('says "no website" with a null when the field is blank', async () => {
      const stub = stubGraphQL({ CreateRegistrar: created, Registrars: registrarsPage([]) })
      await renderRoute('/settings/registrars/new')

      fill('Name', 'Gandi')
      press('Save new registrar')

      await screen.findByRole('table', { name: 'Registrars' })
      expect(stub.calls[0]?.variables).toStrictEqual({ input: { name: 'Gandi', websiteUrl: null } })
    })

    it('keeps the button off while the request is in flight', async () => {
      let release: () => void = () => undefined
      const gate = new Promise<void>((resolve) => {
        release = resolve
      })
      stubGraphQL({ CreateRegistrar: { ...created, gate }, Registrars: registrarsPage([]) })
      await renderRoute('/settings/registrars/new')

      fill('Name', 'Gandi')
      press('Save new registrar')

      await waitFor(() => {
        expectSaveOff(screen.getByRole('button', { name: 'Save new registrar' }))
      })
      release()
      await screen.findByRole('table', { name: 'Registrars' })
    })

    it.each([
      ['a field the service refused', 'BAD_USER_INPUT', REGISTRAR_REFUSED],
      ['a name that is taken', 'CONFLICT', REGISTRAR_NAME_TAKEN],
      ['a registrar that is gone', 'NOT_FOUND', REGISTRAR_GONE],
      ['any other refusal', 'INTERNAL', REGISTRAR_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, and stays on the form', async (_label, code, sentence) => {
      stubGraphQL({ CreateRegistrar: refusedWithCode(code, 'a message of the service') })
      const { router } = await renderRoute('/settings/registrars/new')

      fill('Name', 'Gandi')
      press('Save new registrar')

      await findErrorToast(sentence)
      expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/settings/registrars/new')
      expect(screen.getByLabelText('Name')).toHaveValue('Gandi')
      expectSaveOn(screen.getByRole('button', { name: 'Save new registrar' }))
    })

    it('says its own sentence when the service cannot be reached', async () => {
      stubGraphQL({ CreateRegistrar: { networkError: 'offline' } })
      await renderRoute('/settings/registrars/new')

      fill('Name', 'Gandi')
      press('Save new registrar')

      expect(await screen.findByRole('alert')).toHaveTextContent(REGISTRAR_SAVE_UNAVAILABLE)
    })

    it('drops the sentence of a refusal when the next try works', async () => {
      stubGraphQL({
        CreateRegistrar: [refusedWithCode('CONFLICT', 'x'), created],
        Registrars: registrarsPage([])
      })
      await renderRoute('/settings/registrars/new')

      fill('Name', 'Gandi')
      press('Save new registrar')
      await screen.findAllByRole('alert')
      press('Save new registrar')

      await screen.findByRole('table', { name: 'Registrars' })
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('the icon', () => {
    it('reads a chosen file, shows it, and sends it as a type and its bytes in base64', async () => {
      const stub = stubGraphQL({ CreateRegistrar: created, Registrars: registrarsPage([]) })
      await renderRoute('/settings/registrars/new')

      choose('Icon', [THREE_BYTES])

      await waitFor(() => {
        expect(preview()).toHaveAttribute('src', 'data:image/png;base64,AQID')
      })
      expect(screen.getByRole('button', { name: 'Remove icon' })).toBeInTheDocument()
      // The input is emptied at once: the chosen file lives in the form's state, and choosing it again is a change.
      expect(screen.getByLabelText('Icon')).toHaveValue('')

      fill('Name', 'Gandi')
      press('Save new registrar')

      await screen.findByRole('table', { name: 'Registrars' })
      expect(stub.calls[0]?.variables).toStrictEqual({
        input: { name: 'Gandi', websiteUrl: null, icon: THREE_BYTES_ICON }
      })
    })

    it('empties the file input as soon as it has the file', async () => {
      stubGraphQL({})
      await renderRoute('/settings/registrars/new')
      const input = screen.getByLabelText('Icon')
      const setValue = vi.fn()
      Object.defineProperty(input, 'value', { configurable: true, get: () => '', set: setValue })

      choose('Icon', [THREE_BYTES])

      expect(setValue.mock.calls).toEqual([['']])
      await waitFor(() => {
        expect(preview()).toBeInTheDocument()
      })
    })

    it.each([
      ['image/jpeg', 'a JPEG'],
      ['image/webp', 'a WebP image']
    ])('accepts %s', async (type) => {
      stubGraphQL({})
      await renderRoute('/settings/registrars/new')

      choose('Icon', [fileOf(type, 10)])

      await waitFor(() => {
        expect(preview()).toHaveAttribute('src', expect.stringContaining(`data:${type};base64,`))
      })
    })

    it.each([
      ['an SVG', 'image/svg+xml'],
      ['a GIF', 'image/gif'],
      ['a document', 'application/pdf'],
      ['a file of no known type', '']
    ])('refuses %s before reading it', async (_label, type) => {
      stubGraphQL({})
      await renderRoute('/settings/registrars/new')

      choose('Icon', [fileOf(type, 10)])

      expect(await screen.findByText(ICON_WRONG_TYPE)).toBeInTheDocument()
      expect(screen.getByLabelText('Icon')).toBeInvalid()
      expect(preview()).not.toBeInTheDocument()
    })

    it('refuses a file over 128 KB and accepts one of exactly 128 KB', async () => {
      stubGraphQL({})
      await renderRoute('/settings/registrars/new')

      choose('Icon', [fileOf('image/png', ICON_MAX_BYTES + 1)])
      expect(await screen.findByText(ICON_TOO_LARGE)).toBeInTheDocument()
      expect(preview()).not.toBeInTheDocument()

      choose('Icon', [fileOf('image/png', ICON_MAX_BYTES)])
      await waitFor(() => {
        expect(preview()).toBeInTheDocument()
      })
      expect(screen.queryByText(ICON_TOO_LARGE)).not.toBeInTheDocument()
    })

    it('keeps the icon chosen before when a later file is refused', async () => {
      stubGraphQL({})
      await renderRoute('/settings/registrars/new')

      choose('Icon', [THREE_BYTES])
      await waitFor(() => {
        expect(preview()).toBeInTheDocument()
      })
      choose('Icon', [fileOf('image/gif', 10)])

      expect(await screen.findByText(ICON_WRONG_TYPE)).toBeInTheDocument()
      expect(preview()).toHaveAttribute('src', 'data:image/png;base64,AQID')
    })

    it.each([
      ['an empty list of files', []],
      ['no list of files', null]
    ])('does nothing when the dialog is closed with %s', async (_label, files) => {
      stubGraphQL({})
      await renderRoute('/settings/registrars/new')

      choose('Icon', files)

      expect(preview()).not.toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('says so when the file cannot be read', async () => {
      stubGraphQL({})
      stubFailingFileReader()
      await renderRoute('/settings/registrars/new')

      choose('Icon', [THREE_BYTES])

      expect(await screen.findByText(ICON_UNREADABLE)).toBeInTheDocument()
      expect(preview()).not.toBeInTheDocument()
    })

    it('removes a chosen icon, says so, and sends null', async () => {
      const stub = stubGraphQL({ CreateRegistrar: created, Registrars: registrarsPage([]) })
      await renderRoute('/settings/registrars/new')

      choose('Icon', [THREE_BYTES])
      await waitFor(() => {
        expect(preview()).toBeInTheDocument()
      })
      expect(screen.queryByText('The icon will be removed when you save.')).not.toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Remove icon' }))

      expect(screen.getByRole('status')).toHaveTextContent('The icon will be removed when you save.')
      expect(preview()).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Remove icon' })).not.toBeInTheDocument()

      fill('Name', 'Gandi')
      press('Save new registrar')

      await screen.findByRole('table', { name: 'Registrars' })
      expect(stub.calls[0]?.variables).toStrictEqual({ input: { name: 'Gandi', websiteUrl: null, icon: null } })
    })

    it('takes the same file again after it was removed', async () => {
      stubGraphQL({})
      await renderRoute('/settings/registrars/new')

      choose('Icon', [THREE_BYTES])
      await waitFor(() => {
        expect(preview()).toBeInTheDocument()
      })
      fireEvent.click(screen.getByRole('button', { name: 'Remove icon' }))
      choose('Icon', [THREE_BYTES])

      await waitFor(() => {
        expect(preview()).toHaveAttribute('src', 'data:image/png;base64,AQID')
      })
      expect(screen.queryByText('The icon will be removed when you save.')).not.toBeInTheDocument()
    })

    it('says beside the field that an image that is not square is cut', async () => {
      stubGraphQL({})
      await renderRoute('/settings/registrars/new')

      expect(screen.getByLabelText('Icon')).toHaveAccessibleDescription(
        'Optional. PNG, JPEG or WebP, at most 128 KB. An image that is not square is cut to a square at its centre.'
      )
    })

    it('cuts an image that is not square to its centre, shows the square and sends it', async () => {
      const stub = stubGraphQL({ CreateRegistrar: created, Registrars: registrarsPage([]) })
      const { image } = stubImage(30, 20)
      const canvas = stubCanvas({ encoded: new Blob([new Uint8Array([4, 5, 6])], { type: 'image/png' }) })
      await renderRoute('/settings/registrars/new')

      choose('Icon', [THREE_BYTES])

      await waitFor(() => {
        expect(preview()).toHaveAttribute('src', 'data:image/png;base64,BAUG')
      })
      expect(canvas.drawImage.mock.calls).toEqual([[image, 5, 0, 20, 20, 0, 0, 20, 20]])

      fill('Name', 'Gandi')
      press('Save new registrar')

      await screen.findByRole('table', { name: 'Registrars' })
      expect(stub.calls[0]?.variables).toStrictEqual({
        input: { name: 'Gandi', websiteUrl: null, icon: { mime: 'image/png', base64: 'BAUG' } }
      })
    })

    it('refuses a square cut that is over 128 KB, and keeps the icon chosen before', async () => {
      stubGraphQL({})
      await renderRoute('/settings/registrars/new')
      choose('Icon', [THREE_BYTES])
      await waitFor(() => {
        expect(preview()).toBeInTheDocument()
      })

      stubImage(30, 20)
      stubCanvas({ encoded: new Blob([new Uint8Array(ICON_MAX_BYTES + 1)], { type: 'image/png' }) })
      choose('Icon', [OTHER_BYTES])

      expect(await screen.findByText(ICON_TOO_LARGE)).toBeInTheDocument()
      expect(preview()).toHaveAttribute('src', 'data:image/png;base64,AQID')
      expectSaveOn(button('Save new registrar'))
    })

    it('says so when the file is not an image, and keeps the icon chosen before', async () => {
      stubGraphQL({})
      await renderRoute('/settings/registrars/new')
      choose('Icon', [THREE_BYTES])
      await waitFor(() => {
        expect(preview()).toBeInTheDocument()
      })

      vi.stubGlobal('createImageBitmap', () => Promise.reject(new DOMException('not an image')))
      choose('Icon', [OTHER_BYTES])

      expect(await screen.findByText(ICON_UNREADABLE)).toBeInTheDocument()
      expect(preview()).toHaveAttribute('src', 'data:image/png;base64,AQID')
      expectSaveOn(button('Save new registrar'))
    })
  })

  describe('while a chosen file is being prepared', () => {
    it('cannot be saved until the file is ready', async () => {
      const stub = stubGraphQL({ CreateRegistrar: created, Registrars: registrarsPage([]) })
      const pending = stubPendingImages()
      await renderRoute('/settings/registrars/new')
      fill('Name', 'Gandi')
      expectSaveOn(button('Save new registrar'))

      choose('Icon', [THREE_BYTES])

      expectSaveOff(button('Save new registrar'))
      press('Save new registrar')
      await settle()
      expect(stub.calls).toEqual([])

      pending[0]?.finish()
      await waitFor(() => {
        expectSaveOn(button('Save new registrar'))
      })
      press('Save new registrar')

      await screen.findByRole('table', { name: 'Registrars' })
      expect(stub.calls[0]?.variables).toStrictEqual({
        input: { name: 'Gandi', websiteUrl: null, icon: THREE_BYTES_ICON }
      })
    })

    it('keeps the later of two files when the earlier one is ready last', async () => {
      stubGraphQL({})
      const pending = stubPendingImages()
      const reads = countFinishedReads()
      await renderRoute('/settings/registrars/new')

      choose('Icon', [THREE_BYTES])
      choose('Icon', [OTHER_BYTES])
      pending[1]?.finish()
      await waitFor(() => {
        expect(preview()).toHaveAttribute('src', 'data:image/png;base64,BAUG')
      })
      expectSaveOn(button('Save new registrar'))

      pending[0]?.finish()
      await waitFor(() => {
        expect(reads).toHaveBeenCalledTimes(2)
      })

      expect(preview()).toHaveAttribute('src', 'data:image/png;base64,BAUG')
    })

    it('waits for the later of two files when the earlier one is ready first, and does not show that one', async () => {
      stubGraphQL({})
      const pending = stubPendingImages()
      const reads = countFinishedReads()
      await renderRoute('/settings/registrars/new')

      choose('Icon', [THREE_BYTES])
      choose('Icon', [OTHER_BYTES])
      pending[0]?.finish()
      await waitFor(() => {
        expect(reads).toHaveBeenCalledTimes(1)
      })

      expect(preview()).not.toBeInTheDocument()
      expectSaveOff(button('Save new registrar'))

      pending[1]?.finish()
      await waitFor(() => {
        expect(preview()).toHaveAttribute('src', 'data:image/png;base64,BAUG')
      })
      expectSaveOn(button('Save new registrar'))
    })

    it('says nothing of an earlier file that fails after a later one was chosen', async () => {
      stubGraphQL({})
      const pending = stubPendingImages()
      await renderRoute('/settings/registrars/new')

      choose('Icon', [THREE_BYTES])
      choose('Icon', [OTHER_BYTES])
      pending[0]?.fail()
      await settle()

      expect(screen.queryByText(ICON_UNREADABLE)).not.toBeInTheDocument()
      expectSaveOff(button('Save new registrar'))
    })

    it('drops an earlier file when the later one is refused, and can be saved', async () => {
      stubGraphQL({})
      const pending = stubPendingImages()
      const reads = countFinishedReads()
      await renderRoute('/settings/registrars/new')

      choose('Icon', [THREE_BYTES])
      choose('Icon', [fileOf('image/gif', 10)])
      expect(await screen.findByText(ICON_WRONG_TYPE)).toBeInTheDocument()
      expectSaveOn(button('Save new registrar'))

      pending[0]?.finish()
      await waitFor(() => {
        expect(reads).toHaveBeenCalledTimes(1)
      })

      expect(preview()).not.toBeInTheDocument()
      expect(screen.getByText(ICON_WRONG_TYPE)).toBeInTheDocument()
    })

    it.each([
      ['an empty list of files', []],
      ['no list of files', null]
    ])('goes on when the dialog is opened again and closed with %s', async (_label, files) => {
      stubGraphQL({})
      const pending = stubPendingImages()
      await renderRoute('/settings/registrars/new')

      choose('Icon', [THREE_BYTES])
      choose('Icon', files)
      expectSaveOff(button('Save new registrar'))
      pending[0]?.finish()

      await waitFor(() => {
        expect(preview()).toHaveAttribute('src', 'data:image/png;base64,AQID')
      })
    })
  })
})

describe('the edit registrar page', () => {
  const saved = (overrides: Record<string, unknown> = {}): GraphQLReply => ({
    data: {
      registrar: { id: 'reg-1', name: 'Gandi', websiteUrl: 'https://gandi.example.test', iconDataUrl: null, ...overrides }
    }
  })

  it('reads the registrar named in the address and fills the form with it', async () => {
    const stub = stubGraphQL({ Registrar: saved({ iconDataUrl: ICON_DATA_URL }) })
    const { container } = await renderRoute('/settings/registrars/reg-1/edit')

    expect(await screen.findByLabelText('Name')).toHaveValue('Gandi')
    expect(screen.getByRole('heading', { level: 1, name: 'Edit registrar' })).toBeInTheDocument()
    expect(screen.getByLabelText('Website')).toHaveValue('https://gandi.example.test')
    expect(preview()).toHaveAttribute('src', ICON_DATA_URL)
    expectIconButton(button('Remove icon'), 'Remove icon', IconTrash)
    expectSaveButton(button('Save registrar'), 'Save registrar')
    expect(stub.calls).toHaveLength(1)
    expect(stub.calls[0]).toMatchObject({
      operationName: 'Registrar',
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: { id: 'reg-1' }
    })
    expect(container).toMatchSnapshot()
  })

  it('asks the service again each time it is opened, so that the form never starts from a copy', async () => {
    const stub = stubGraphQL({ Registrar: saved(), Registrars: registrarsPage([]) })
    const { router } = await renderRoute('/settings/registrars/reg-1/edit')
    await screen.findByLabelText('Name')

    fireEvent.click(screen.getByRole('link', { name: 'Registrars' }))
    await screen.findByRole('table', { name: 'Registrars' })
    await router.navigate({ to: '/settings/registrars/$id/edit', params: { id: 'reg-1' } })
    await screen.findByLabelText('Name')

    expect(stub.calls.filter((call) => call.operationName === 'Registrar')).toHaveLength(2)
  })

  it('starts with an empty website and no icon when the registrar has none', async () => {
    stubGraphQL({ Registrar: saved({ websiteUrl: null }) })
    await renderRoute('/settings/registrars/reg-1/edit')

    expect(await screen.findByLabelText('Website')).toHaveValue('')
    expect(preview()).not.toBeInTheDocument()
  })

  it('says it is loading until the registrar is read', async () => {
    stubGraphQL({ Registrar: { pending: true } })
    await renderRoute('/settings/registrars/reg-1/edit')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the registrar…')
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
  })

  it.each([
    ['a registrar that is gone', 'NOT_FOUND', REGISTRAR_GONE],
    ['any other refusal', 'INTERNAL', REGISTRAR_LOAD_UNAVAILABLE]
  ])('says its own sentence for %s, and shows no form', async (_label, code, sentence) => {
    stubGraphQL({ Registrar: refusedWithCode(code, 'a message of the service') })
    await renderRoute('/settings/registrars/reg-1/edit')

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the registrar…')).not.toBeInTheDocument()
  })

  it('sends the name and the website and leaves the icon out when it was not touched', async () => {
    const stub = stubGraphQL({
      Registrar: saved({ iconDataUrl: ICON_DATA_URL }),
      UpdateRegistrar: updated,
      Registrars: registrarsPage([registrar(1)])
    })
    const { router } = await renderRoute('/settings/registrars/reg-1/edit')

    await screen.findByLabelText('Name')
    fill('Name', 'Gandi SAS')
    press('Save registrar')

    await screen.findByRole('table', { name: 'Registrars' })
    expect(router.state.location.pathname).toBe('/settings/registrars')
    const update = stub.calls.find((call) => call.operationName === 'UpdateRegistrar')
    expect(update).toMatchObject({ url: ENDPOINT.adminResource, authorization: 'Bearer access:tok-1' })
    expect(update?.variables).toStrictEqual({
      id: 'reg-1',
      input: { name: 'Gandi SAS', websiteUrl: 'https://gandi.example.test' }
    })
  })

  it('clears the website with a null when the field is emptied', async () => {
    const stub = stubGraphQL({ Registrar: saved(), UpdateRegistrar: updated, Registrars: registrarsPage([]) })
    await renderRoute('/settings/registrars/reg-1/edit')

    await screen.findByLabelText('Website')
    fill('Website', '')
    press('Save registrar')

    await screen.findByRole('table', { name: 'Registrars' })
    const update = stub.calls.find((call) => call.operationName === 'UpdateRegistrar')
    expect(update?.variables).toStrictEqual({ id: 'reg-1', input: { name: 'Gandi', websiteUrl: null } })
  })

  it('removes the saved icon with a null', async () => {
    const stub = stubGraphQL({
      Registrar: saved({ iconDataUrl: ICON_DATA_URL }),
      UpdateRegistrar: updated,
      Registrars: registrarsPage([])
    })
    await renderRoute('/settings/registrars/reg-1/edit')

    await screen.findByRole('button', { name: 'Remove icon' })
    fireEvent.click(screen.getByRole('button', { name: 'Remove icon' }))
    expect(preview()).not.toBeInTheDocument()
    press('Save registrar')

    await screen.findByRole('table', { name: 'Registrars' })
    const update = stub.calls.find((call) => call.operationName === 'UpdateRegistrar')
    expect(update?.variables).toStrictEqual({
      id: 'reg-1',
      input: { name: 'Gandi', websiteUrl: 'https://gandi.example.test', icon: null }
    })
  })

  it('replaces the saved icon with the file chosen', async () => {
    const stub = stubGraphQL({
      Registrar: saved({ iconDataUrl: ICON_DATA_URL }),
      UpdateRegistrar: updated,
      Registrars: registrarsPage([])
    })
    await renderRoute('/settings/registrars/reg-1/edit')

    await screen.findByLabelText('Icon')
    choose('Icon', [THREE_BYTES])
    await waitFor(() => {
      expect(preview()).toHaveAttribute('src', 'data:image/png;base64,AQID')
    })
    press('Save registrar')

    await screen.findByRole('table', { name: 'Registrars' })
    const update = stub.calls.find((call) => call.operationName === 'UpdateRegistrar')
    expect(update?.variables).toStrictEqual({
      id: 'reg-1',
      input: { name: 'Gandi', websiteUrl: 'https://gandi.example.test', icon: THREE_BYTES_ICON }
    })
  })

  it('drops a file that is ready after "Remove icon", and removes the saved icon', async () => {
    const stub = stubGraphQL({
      Registrar: saved({ iconDataUrl: ICON_DATA_URL }),
      UpdateRegistrar: updated,
      Registrars: registrarsPage([])
    })
    const pending = stubPendingImages()
    const reads = countFinishedReads()
    await renderRoute('/settings/registrars/reg-1/edit')
    await screen.findByLabelText('Icon')

    choose('Icon', [THREE_BYTES])
    expectSaveOff(button('Save registrar'))
    fireEvent.click(button('Remove icon'))
    expectSaveOn(button('Save registrar'))

    pending[0]?.finish()
    await waitFor(() => {
      expect(reads).toHaveBeenCalledTimes(1)
    })

    expect(preview()).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('The icon will be removed when you save.')
    press('Save registrar')

    await screen.findByRole('table', { name: 'Registrars' })
    const update = stub.calls.find((call) => call.operationName === 'UpdateRegistrar')
    expect(update?.variables).toHaveProperty('input.icon', null)
  })

  it.each([
    ['a name that is taken', 'CONFLICT', REGISTRAR_NAME_TAKEN],
    ['a field the service refused', 'BAD_USER_INPUT', REGISTRAR_REFUSED],
    ['a registrar that was deleted meanwhile', 'NOT_FOUND', REGISTRAR_GONE],
    ['any other refusal', 'INTERNAL', REGISTRAR_SAVE_UNAVAILABLE]
  ])('says its own sentence for %s, and stays on the form', async (_label, code, sentence) => {
    stubGraphQL({ Registrar: saved(), UpdateRegistrar: refusedWithCode(code, 'a message of the service') })
    const { router } = await renderRoute('/settings/registrars/reg-1/edit')

    await screen.findByLabelText('Name')
    press('Save registrar')

    await findErrorToast(sentence)
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/settings/registrars/reg-1/edit')
  })
})
