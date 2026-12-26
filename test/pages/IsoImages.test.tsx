import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import {
  ISO_IMAGE_DELETE_UNAVAILABLE,
  ISO_IMAGE_GONE,
  ISO_IMAGE_IN_USE,
  ISO_IMAGE_NAME_TAKEN,
  ISO_IMAGE_REFUSED,
  ISO_IMAGE_SAVE_UNAVAILABLE,
  ISO_IMAGES_LOAD_UNAVAILABLE
} from '@/isoImages/messages'

import { callsOf, waitForCalls } from '../helpers/calls'
import { choose, stubImage, stubPendingImages } from '../helpers/files'
import { fill, press } from '../helpers/forms'
import type { GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { renderRoute } from '../helpers/render'
import { isoImage, isoImagesPage } from '../helpers/servers'
import { findErrorToast, findToast } from '../helpers/toasts'

const PICTURE = 'data:image/png;base64,AA=='

const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({
    IsoImages: isoImagesPage([isoImage(1, { imageDataUrl: PICTURE }), isoImage(2)]),
    CreateIsoImage: { data: { createIsoImage: { id: 'iso-3' } } },
    UpdateIsoImage: { data: { updateIsoImage: { id: 'iso-1' } } },
    DeleteIsoImage: { data: { deleteIsoImage: true } },
    ...replies
  })
  await renderRoute('/settings')

  return stub
}

const section = () => within(screen.getByRole('region', { name: 'ISO images' }))
const findList = () => section().findByRole('list', { name: 'ISO images' })
const confirmDelete = async () => {
  fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete ISO image' }))
}

describe('the ISO images of the settings', () => {
  it('lists them by name, with their pictures', async () => {
    await open()

    const rows = within(await findList()).getAllByRole('listitem')

    expect(rows.map((row) => row.textContent)).toEqual(['image-1', 'image-2'])
    expect(rows[0]?.querySelector('img')).toHaveAttribute('src', PICTURE)
    expect(rows[1]?.querySelector('img')).toBeNull()
  })

  it('says it is loading, and that there are none', async () => {
    await open({ IsoImages: { pending: true } })
    expect(section().getByText('Loading the ISO images…')).toBeInTheDocument()
  })

  it('says there are none yet', async () => {
    await open({ IsoImages: isoImagesPage([]) })

    expect(await section().findByText('No ISO images yet.')).toBeInTheDocument()
    expect(section().queryByRole('list')).not.toBeInTheDocument()
  })

  it('says they could not be read, and reads them again on request', async () => {
    const stub = await open({ IsoImages: [refusedWithCode('INTERNAL', 'x'), isoImagesPage([isoImage(1)])] })
    expect(await screen.findByRole('alert')).toHaveTextContent(ISO_IMAGES_LOAD_UNAVAILABLE)
    expect(section().queryByText('Loading the ISO images…')).not.toBeInTheDocument()

    fireEvent.click(section().getByRole('button', { name: /again|retry/iu }))

    await findList()
    expect(callsOf(stub.calls, 'IsoImages')).toHaveLength(2)
  })

  it('adds one with its name, and reads them again', async () => {
    const stub = await open()
    await findList()

    press('Add ISO image')
    expect(section().getByLabelText('ISO image name')).toHaveFocus()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    fill('ISO image name', ' Debian 13 ')
    press('Save new ISO image')

    await waitForCalls(stub.calls, 'IsoImages', 2)
    expect(callsOf(stub.calls, 'CreateIsoImage')[0]?.variables).toStrictEqual({ input: { name: 'Debian 13' } })
    expect(section().queryByLabelText('ISO image name')).not.toBeInTheDocument()
  })

  it('wants a name, 100 characters at most', async () => {
    const stub = await open()
    await findList()
    press('Add ISO image')

    press('Save new ISO image')
    expect(await section().findByText('Enter the ISO image name.')).toBeInTheDocument()
    fill('ISO image name', 'n'.repeat(101))
    press('Save new ISO image')

    expect(await section().findByText('The name is at most 100 characters.')).toBeInTheDocument()
    expect(callsOf(stub.calls, 'CreateIsoImage')).toHaveLength(0)
  })

  it('renames one, keeping its picture unsaid', async () => {
    const stub = await open()
    await findList()

    press('Edit ISO image image-1')
    const form = within(section().getByRole('group', { name: 'ISO image image-1' }))
    expect(form.getByRole('img', { name: 'Icon preview' })).toHaveAttribute('src', PICTURE)
    fill('ISO image name', 'Alpine')
    press('Save ISO image')

    await waitForCalls(stub.calls, 'IsoImages', 2)
    expect(callsOf(stub.calls, 'UpdateIsoImage')[0]?.variables).toStrictEqual({ id: 'iso-1', input: { name: 'Alpine' } })
    expect(section().queryByLabelText('ISO image name')).not.toBeInTheDocument()
  })

  it('cannot be saved a second time while the first save is on its way', async () => {
    await open({ CreateIsoImage: { pending: true } })
    await findList()
    press('Add ISO image')
    fill('ISO image name', 'Debian')
    expect(section().getByRole('button', { name: 'Save new ISO image' })).toBeEnabled()

    press('Save new ISO image')

    await waitFor(() => {
      expect(section().getByRole('button', { name: 'Save new ISO image' })).toBeDisabled()
    })
  })

  it('cannot be saved while a chosen picture is still being read', async () => {
    stubPendingImages()
    await open()
    await findList()
    press('Add ISO image')

    choose('Icon', [new File([new Uint8Array([1])], 'icon.png', { type: 'image/png' })])

    expect(section().getByRole('button', { name: 'Save new ISO image' })).toBeDisabled()
  })

  it('sends a chosen picture as its type and bytes', async () => {
    stubImage(16, 16)
    const stub = await open()
    await findList()
    press('Add ISO image')
    fill('ISO image name', 'Debian')

    choose('Icon', [new File([new Uint8Array([1, 2, 3])], 'icon.png', { type: 'image/png' })])
    await screen.findByRole('img', { name: 'Icon preview' })
    press('Save new ISO image')

    await waitForCalls(stub.calls, 'CreateIsoImage', 1)
    expect(callsOf(stub.calls, 'CreateIsoImage')[0]?.variables).toStrictEqual({
      input: { name: 'Debian', image: { mime: 'image/png', base64: 'AQID' } }
    })
  })

  it('removes a picture with a null', async () => {
    const stub = await open()
    await findList()

    press('Edit ISO image image-1')
    press('Remove icon')
    press('Save ISO image')

    await waitForCalls(stub.calls, 'UpdateIsoImage', 1)
    expect(callsOf(stub.calls, 'UpdateIsoImage')[0]?.variables).toStrictEqual({
      id: 'iso-1',
      input: { name: 'image-1', image: null }
    })
  })

  it('closes a form on Cancel', async () => {
    await open()
    await findList()
    press('Add ISO image')

    press('Cancel ISO image form')

    expect(section().queryByLabelText('ISO image name')).not.toBeInTheDocument()
  })

  it.each([
    ['BAD_USER_INPUT', ISO_IMAGE_REFUSED],
    ['CONFLICT', ISO_IMAGE_NAME_TAKEN],
    ['INTERNAL', ISO_IMAGE_SAVE_UNAVAILABLE]
  ])('says why a new one was refused (%s), and keeps the form', async (code, sentence) => {
    await open({ CreateIsoImage: refusedWithCode(code, 'a message of the service') })
    await findList()
    press('Add ISO image')
    fill('ISO image name', 'Debian')

    press('Save new ISO image')

    await findErrorToast(sentence)
    expect(screen.getByLabelText('ISO image name')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
    expect(section().getByLabelText('ISO image name')).toHaveValue('Debian')
  })

  it('says one that was edited is gone', async () => {
    await open({ UpdateIsoImage: refusedWithCode('NOT_FOUND', 'x') })
    await findList()
    press('Edit ISO image image-2')

    press('Save ISO image')

    expect(await screen.findByRole('alert')).toHaveTextContent(ISO_IMAGE_GONE)
  })

  it('deletes on confirmation, says so, and reads them again', async () => {
    const stub = await open()
    await findList()

    press('Delete ISO image image-2')
    await confirmDelete()

    await findToast('Deleted image-2.')
    await waitForCalls(stub.calls, 'IsoImages', 2)
    expect(callsOf(stub.calls, 'DeleteIsoImage')[0]?.variables).toStrictEqual({ id: 'iso-2' })
  })

  it('names the image it asks to delete, and says that it cannot be undone', async () => {
    await open()
    await findList()

    press('Delete ISO image image-2')

    expect(await screen.findByRole('alertdialog')).toHaveTextContent('image-2 will be deleted. This cannot be undone.')
  })

  it('drops the sentence of a refused delete when the next one works', async () => {
    const stub = await open({
      DeleteIsoImage: [refusedWithCode('CONFLICT', 'a message of the service'), { data: { deleteIsoImage: true } }]
    })
    await findList()
    press('Delete ISO image image-2')
    await confirmDelete()
    expect(await screen.findByRole('alert')).toHaveTextContent(ISO_IMAGE_IN_USE)

    press('Delete ISO image image-1')
    await confirmDelete()

    await waitForCalls(stub.calls, 'IsoImages', 2)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it.each([
    ['CONFLICT', ISO_IMAGE_IN_USE],
    ['NOT_FOUND', ISO_IMAGE_GONE],
    ['INTERNAL', ISO_IMAGE_DELETE_UNAVAILABLE]
  ])('says why one was not deleted (%s)', async (code, sentence) => {
    await open({ DeleteIsoImage: refusedWithCode(code, 'a message of the service') })
    await findList()
    press('Delete ISO image image-2')

    await confirmDelete()

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(sentence)
    })
  })
})
