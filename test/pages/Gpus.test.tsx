import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import {
  GPU_DELETE_UNAVAILABLE,
  GPU_GONE,
  GPU_IN_USE,
  GPU_NAME_TAKEN,
  GPU_REFUSED,
  GPU_SAVE_UNAVAILABLE,
  GPUS_LOAD_UNAVAILABLE
} from '@/gpus/messages'

import { callsOf, waitForCalls } from '../helpers/calls'
import { fill, press } from '../helpers/forms'
import type { GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { renderRoute } from '../helpers/render'
import { gpuModel, gpusPage } from '../helpers/servers'
import { findToast } from '../helpers/toasts'

const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({
    Gpus: gpusPage(),
    CreateGpu: { data: { createGpu: { id: 'gpu-3' } } },
    UpdateGpu: { data: { updateGpu: { id: 'gpu-1' } } },
    DeleteGpu: { data: { deleteGpu: true } },
    ...replies
  })
  await renderRoute('/settings/gpus')

  return stub
}

const findList = () => screen.findByRole('list', { name: 'GPU models' })
const confirmDelete = async () => {
  fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete GPU model' }))
}

describe('the GPU models of the settings', () => {
  it('are a tab of their own, listed by name', async () => {
    await open()

    expect(screen.getByRole('heading', { level: 1, name: 'GPUs' })).toBeInTheDocument()
    const tabs = within(screen.getByRole('navigation', { name: 'Settings sections' }))
    expect(tabs.getByRole('link', { name: 'GPUs' })).toHaveAttribute('aria-current', 'page')
    const rows = within(await findList()).getAllByRole('listitem')
    expect(rows.map((row) => row.textContent)).toEqual(['model-1', 'model-2'])
  })

  it('says it is loading them', async () => {
    await open({ Gpus: { pending: true } })

    expect(screen.getByText('Loading the GPU models…')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'GPU models' })).not.toBeInTheDocument()
  })

  it('says there are none yet', async () => {
    await open({ Gpus: gpusPage([]) })

    expect(await screen.findByText('No GPU models yet.')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'GPU models' })).not.toBeInTheDocument()
  })

  it('says they could not be read, and reads them again on request', async () => {
    const stub = await open({ Gpus: [refusedWithCode('INTERNAL', 'x'), gpusPage([gpuModel(1)])] })
    expect(await screen.findByRole('alert')).toHaveTextContent(GPUS_LOAD_UNAVAILABLE)
    expect(screen.queryByText('Loading the GPU models…')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /again|retry/iu }))

    await findList()
    expect(callsOf(stub.calls, 'Gpus')).toHaveLength(2)
  })

  it('adds one, and reads them again', async () => {
    const stub = await open()
    await findList()

    press('Add GPU model')
    expect(screen.getByLabelText('GPU model name')).toHaveFocus()
    fill('GPU model name', ' RTX 4090 ')
    press('Save new GPU model')

    await waitForCalls(stub.calls, 'Gpus', 2)
    expect(callsOf(stub.calls, 'CreateGpu')[0]?.variables).toStrictEqual({ input: { name: 'RTX 4090' } })
    expect(screen.queryByLabelText('GPU model name')).not.toBeInTheDocument()
  })

  it('wants a name, 100 characters at most', async () => {
    const stub = await open()
    await findList()
    press('Add GPU model')

    press('Save new GPU model')
    expect(await screen.findByText('Enter the GPU model name.')).toBeInTheDocument()
    fill('GPU model name', 'n'.repeat(101))
    press('Save new GPU model')

    expect(await screen.findByText('The name is at most 100 characters.')).toBeInTheDocument()
    expect(callsOf(stub.calls, 'CreateGpu')).toHaveLength(0)
  })

  it('renames one', async () => {
    const stub = await open()
    await findList()

    press('Rename GPU model model-1')
    expect(screen.getByRole('group', { name: 'GPU model model-1' })).toBeInTheDocument()
    expect(screen.getByLabelText('GPU model name')).toHaveValue('model-1')
    fill('GPU model name', 'A100')
    press('Save GPU model')

    await waitForCalls(stub.calls, 'Gpus', 2)
    expect(callsOf(stub.calls, 'UpdateGpu')[0]?.variables).toStrictEqual({ id: 'gpu-1', input: { name: 'A100' } })
    expect(screen.queryByLabelText('GPU model name')).not.toBeInTheDocument()
  })

  it('leaves a form with its cross', async () => {
    await open()
    await findList()
    press('Add GPU model')

    press('Cancel GPU model form')

    expect(screen.queryByLabelText('GPU model name')).not.toBeInTheDocument()
  })

  it('cannot be saved a second time while the first save is on its way', async () => {
    await open({ CreateGpu: { pending: true } })
    await findList()
    press('Add GPU model')
    fill('GPU model name', 'A100')

    press('Save new GPU model')

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Save new GPU model' })).toBeDisabled()
    })
  })

  it.each([
    ['CONFLICT', GPU_NAME_TAKEN],
    ['BAD_USER_INPUT', GPU_REFUSED],
    ['NOT_FOUND', GPU_GONE],
    ['INTERNAL', GPU_SAVE_UNAVAILABLE]
  ])('says why one was not saved (%s)', async (code, sentence) => {
    await open({
      CreateGpu: refusedWithCode(code, 'a message of the service'),
      UpdateGpu: refusedWithCode(code, 'a message of the service')
    })
    await findList()

    press('Add GPU model')
    fill('GPU model name', 'A100')
    press('Save new GPU model')
    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)

    press('Rename GPU model model-1')
    press('Save GPU model')
    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.getByLabelText('GPU model name')).toHaveValue('model-1')
  })

  it('deletes one after it is confirmed, and reads them again', async () => {
    const stub = await open()
    await findList()

    press('Delete GPU model model-1')
    await confirmDelete()

    expect(await findToast('Deleted model-1.')).toBeInTheDocument()
    expect(callsOf(stub.calls, 'DeleteGpu')[0]?.variables).toStrictEqual({ id: 'gpu-1' })
    await waitForCalls(stub.calls, 'Gpus', 2)
  })

  it.each([
    ['CONFLICT', GPU_IN_USE],
    ['NOT_FOUND', GPU_GONE],
    ['INTERNAL', GPU_DELETE_UNAVAILABLE]
  ])('says why one was not deleted (%s)', async (code, sentence) => {
    await open({ DeleteGpu: refusedWithCode(code, 'a message of the service') })
    await findList()

    press('Delete GPU model model-1')
    await confirmDelete()

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
  })
})
