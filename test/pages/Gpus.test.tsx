import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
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
import { pressHeader, sortableColumns } from '../helpers/sorting'
import { findErrorToast, findToast } from '../helpers/toasts'

const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({
    Gpus: gpusPage(),
    CreateGpu: { data: { createGpu: { id: 'gpu-3' } } },
    UpdateGpu: { data: { updateGpu: { id: 'gpu-1' } } },
    DeleteGpu: { data: { deleteGpu: true } },
    ...replies
  })
  const { router } = await renderRoute('/settings/gpus')

  return { ...stub, router }
}

const findList = () => screen.findByRole('table', { name: 'GPU models' })
/** The names in the order shown: the body rows, under the headers and the filters. */
const names = () =>
  within(screen.getByRole('table', { name: 'GPU models' }))
    .getAllByRole('row')
    .slice(2)
    .map((row) => row.textContent)
const confirmDelete = async () => {
  fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete GPU model' }))
}

describe('the GPU models of the settings', () => {
  it('are a tab of their own, listed by name', async () => {
    await open()

    expect(screen.getByRole('heading', { level: 1, name: 'GPUs' })).toBeInTheDocument()
    const tabs = within(screen.getByRole('navigation', { name: 'Settings sections' }))
    expect(tabs.getByRole('link', { name: 'GPUs' })).toHaveAttribute('aria-current', 'page')
    const table = await findList()
    expect(within(table).getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument()
    expect(names()).toEqual(['model-1', 'model-2'])
    expect(screen.queryByText('Loading the GPU models…')).not.toBeInTheDocument()
    expect(screen.queryByText('No GPU models yet.')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('sorts them by name either way, and keeps the ones whose name has what is typed', async () => {
    const { calls } = await open({
      Gpus: gpusPage([gpuModel(1, { name: 'RTX 4090' }), gpuModel(2, { name: 'A100' }), gpuModel(3, { name: 'RTX 4080' })])
    })
    const table = await findList()
    expect(sortableColumns(table)).toEqual(['Name'])

    pressHeader(table, 'Name')
    expect(names()).toEqual(['A100', 'RTX 4080', 'RTX 4090'])
    pressHeader(table, 'Name')
    expect(names()).toEqual(['RTX 4090', 'RTX 4080', 'A100'])
    fill('Filter Name', 'rtx')
    expect(names()).toEqual(['RTX 4090', 'RTX 4080'])
    fill('Filter Name', '')
    expect(names()).toHaveLength(3)

    // Both are done here: the service is not asked again.
    expect(callsOf(calls, 'Gpus')).toHaveLength(1)
  })

  it('asks the service again each time it is opened', async () => {
    const { calls, router } = await open()
    await findList()

    await act(() => router.navigate({ to: '/settings' }))
    await act(() => router.navigate({ to: '/settings/gpus' }))

    await waitForCalls(calls, 'Gpus', 2)
  })

  it('says it is loading them', async () => {
    await open({ Gpus: { pending: true } })

    expect(screen.getByText('Loading the GPU models…')).toBeInTheDocument()
    expect(screen.queryByRole('table', { name: 'GPU models' })).not.toBeInTheDocument()
  })

  it('says there are none yet', async () => {
    await open({ Gpus: gpusPage([]) })

    expect(await screen.findByText('No GPU models yet.')).toBeInTheDocument()
    expect(screen.queryByRole('table', { name: 'GPU models' })).not.toBeInTheDocument()
  })

  it('says they could not be read, and reads them again on request', async () => {
    const { calls } = await open({ Gpus: [refusedWithCode('INTERNAL', 'x'), gpusPage([gpuModel(1)])] })
    expect(await screen.findByRole('alert')).toHaveTextContent(GPUS_LOAD_UNAVAILABLE)
    expect(screen.queryByText('Loading the GPU models…')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /again|retry/iu }))

    await findList()
    expect(callsOf(calls, 'Gpus')).toHaveLength(2)
  })

  it('adds one, and reads them again', async () => {
    const { calls } = await open()
    await findList()

    press('Add GPU model')
    expect(screen.getByRole('group', { name: 'New GPU model' })).toBeInTheDocument()
    expect(screen.getByLabelText('GPU model name')).toHaveFocus()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    fill('GPU model name', ' RTX 4090 ')
    press('Save new GPU model')

    await waitForCalls(calls, 'Gpus', 2)
    expect(callsOf(calls, 'CreateGpu')[0]?.variables).toStrictEqual({ input: { name: 'RTX 4090' } })
    expect(screen.queryByLabelText('GPU model name')).not.toBeInTheDocument()
  })

  it('wants a name, 100 characters at most', async () => {
    const { calls } = await open()
    await findList()
    press('Add GPU model')

    press('Save new GPU model')
    expect(await screen.findByText('Enter the GPU model name.')).toBeInTheDocument()
    fill('GPU model name', 'n'.repeat(101))
    press('Save new GPU model')

    expect(await screen.findByText('The name is at most 100 characters.')).toBeInTheDocument()
    expect(callsOf(calls, 'CreateGpu')).toHaveLength(0)
  })

  it('renames one', async () => {
    const { calls } = await open()
    await findList()

    press('Rename GPU model model-1')
    expect(screen.getByRole('group', { name: 'GPU model model-1' })).toBeInTheDocument()
    expect(screen.getByLabelText('GPU model name')).toHaveValue('model-1')
    fill('GPU model name', 'A100')
    press('Save GPU model')

    await waitForCalls(calls, 'Gpus', 2)
    expect(callsOf(calls, 'UpdateGpu')[0]?.variables).toStrictEqual({ id: 'gpu-1', input: { name: 'A100' } })
    expect(screen.queryByLabelText('GPU model name')).not.toBeInTheDocument()
  })

  it('starts the form again on the next model asked to be renamed', async () => {
    await open()
    await findList()

    press('Rename GPU model model-1')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    press('Rename GPU model model-2')

    expect(screen.getByLabelText('GPU model name')).toHaveValue('model-2')
  })

  it('names the model it asks to delete, and says that it cannot be undone', async () => {
    await open()
    await findList()

    press('Delete GPU model model-2')

    expect(await screen.findByRole('alertdialog')).toHaveTextContent('model-2 will be deleted. This cannot be undone.')
  })

  it('drops the sentence of a refused delete when the next one works', async () => {
    const { calls } = await open({
      DeleteGpu: [refusedWithCode('CONFLICT', 'a message of the service'), { data: { deleteGpu: true } }]
    })
    await findList()
    press('Delete GPU model model-2')
    await confirmDelete()
    expect(await screen.findByRole('alert')).toHaveTextContent(GPU_IN_USE)

    press('Delete GPU model model-1')
    await confirmDelete()

    await waitForCalls(calls, 'Gpus', 2)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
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
    await findErrorToast(sentence)
    expect(screen.getByLabelText('GPU model name')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))

    press('Rename GPU model model-1')
    press('Save GPU model')
    await findErrorToast(sentence)
    expect(screen.getByLabelText('GPU model name')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
    expect(screen.getByLabelText('GPU model name')).toHaveValue('model-1')
  })

  it('deletes one after it is confirmed, and reads them again', async () => {
    const { calls } = await open()
    await findList()

    press('Delete GPU model model-1')
    await confirmDelete()

    await findToast('Deleted model-1.')
    expect(callsOf(calls, 'DeleteGpu')[0]?.variables).toStrictEqual({ id: 'gpu-1' })
    await waitForCalls(calls, 'Gpus', 2)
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
