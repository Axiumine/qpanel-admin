import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import L from 'leaflet'
import { Provider as UrqlProvider } from 'urql'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { setAccessToken } from '@/api/tokenStore'
import { DatacenterMapSection } from '@/components/datacenters/DatacenterMapSection'
import { DATACENTER_MAP_UNAVAILABLE, MAP_VIEW_SAVE_UNAVAILABLE } from '@/datacenters/messages'
import { ToastContext } from '@/lib/toasts'

import { datacenter, datacenterDetail, datacenterMap, datacentersPage, mapLocation } from '../helpers/datacenters'
import { press } from '../helpers/forms'
import { type GraphQLReplies, refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { clientWithSpy, renderRoute } from '../helpers/render'
import { renderInRouter } from '../helpers/routerOf'
import { serversPage } from '../helpers/servers'
import { findToast, shownToasts } from '../helpers/toasts'

const saved = { data: { saveDatacenterMapView: true } }
const view = { latitude: 45.5, longitude: 9.25, zoom: 6 }

const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({
    Datacenters: datacentersPage([datacenter(1)]),
    DatacenterMap: datacenterMap(view, [mapLocation(1)]),
    ...replies
  })
  const rendered = await renderRoute('/datacenters')
  await screen.findByRole('table')

  return { ...rendered, stub }
}

const callsOf = (calls: readonly { operationName: string; variables: unknown }[], name: string) =>
  calls.filter((call) => call.operationName === name)
const zoomIn = async () => fireEvent.click(await screen.findByRole('button', { name: 'Zoom in' }))
const marker = () => document.querySelector<HTMLElement>('.datacenter-marker') as HTMLElement

describe('the map under the datacenters', () => {
  // A zoom moves at once: an animated one ends on a later frame.
  beforeAll(() => {
    L.Map.mergeOptions({ zoomAnimation: false })
  })

  afterAll(() => {
    L.Map.mergeOptions({ zoomAnimation: true })
  })

  it('comes after the table, with the datacenters on it, and says it is loading until then', async () => {
    await open({ DatacenterMap: { pending: true } })

    expect(screen.getByRole('status')).toHaveTextContent('Loading the map…')
    expect(screen.queryByRole('application', { name: 'Datacenter map' })).not.toBeInTheDocument()
  })

  it('opens at the saved view and saves the view it is left at', async () => {
    const { stub } = await open({ SaveDatacenterMapView: saved })
    const map = await screen.findByRole('application', { name: 'Datacenter map' })
    const table = screen.getByRole('table')

    expect(table.compareDocumentPosition(map) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0)
    expect(screen.getByRole('heading', { level: 2, name: 'Map' })).toBeInTheDocument()
    expect(screen.queryByText('Loading the map…')).not.toBeInTheDocument()
    // The box of the map is there one render before its markers.
    await waitFor(() => {
      expect(marker()).toHaveAttribute('title', 'Datacenter 1')
    })

    await zoomIn()

    await waitFor(() => {
      expect(callsOf(stub.calls, 'SaveDatacenterMapView')).toHaveLength(1)
    })
    const sent = callsOf(stub.calls, 'SaveDatacenterMapView')[0]?.variables as { view: typeof view }
    expect(sent.view.zoom).toBe(7)
    expect(sent.view.latitude).toBeCloseTo(45.5, 3)
    expect(sent.view.longitude).toBeCloseTo(9.25, 3)
    expect(shownToasts()).toStrictEqual([])
  })

  it.each([
    ['is refused', refusedWithCode('INTERNAL', 'x')],
    ['is not answered with true', { data: { saveDatacenterMapView: false } }]
  ])('says so when saving the view %s', async (_label, reply) => {
    await open({ SaveDatacenterMapView: reply })

    await zoomIn()

    await findToast(MAP_VIEW_SAVE_UNAVAILABLE, 'error')
  })

  it('says a save that failed on the channel of the map, so that a later one takes its place', async () => {
    stubGraphQL({ SaveDatacenterMapView: refusedWithCode('INTERNAL', 'x') })
    setAccessToken('tok-1')
    const toasts = { show: vi.fn(() => 1), dismiss: vi.fn() }
    const { client } = clientWithSpy()
    await renderInRouter(
      <UrqlProvider value={client}>
        <ToastContext value={toasts}>
          <DatacenterMapSection map={{ view, locations: [] }} error={undefined} busy={false} onRetry={vi.fn()} />
        </ToastContext>
      </UrqlProvider>
    )

    await zoomIn()

    await waitFor(() => {
      expect(toasts.show).toHaveBeenCalledExactlyOnceWith({
        message: MAP_VIEW_SAVE_UNAVAILABLE,
        tone: 'error',
        channel: 'datacenter-map'
      })
    })
  })

  it('opens a datacenter from its marker', async () => {
    const { router } = await open({ Datacenter: datacenterDetail(1), Servers: serversPage([]) })
    await screen.findByRole('application', { name: 'Datacenter map' })
    // The box of the map is there one render before its markers. Found and pressed in one step: a marker seen by a wait may be
    // gone again by the line after it.
    await waitFor(() => {
      fireEvent.click(marker())
    })
    fireEvent.click(await within(screen.getByRole('application')).findByRole('link', { name: 'Datacenter 1' }))

    expect(await screen.findByRole('region', { name: 'Servers' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/datacenters/dc-1')
  })

  it('says a fixed sentence when the map cannot be read, and asks again', async () => {
    const { stub } = await open({
      DatacenterMap: [refusedWithCode('INTERNAL', 'a message of the service'), datacenterMap(null, [mapLocation(1)])]
    })

    expect(await screen.findByRole('alert')).toHaveTextContent(DATACENTER_MAP_UNAVAILABLE)
    expect(screen.queryByText('Loading the map…')).not.toBeInTheDocument()
    press('Try again')

    expect(await screen.findByRole('application', { name: 'Datacenter map' })).toBeInTheDocument()
    expect(callsOf(stub.calls, 'DatacenterMap')).toHaveLength(2)
  })

  it('takes a deleted datacenter off the map', async () => {
    await open({
      DeleteDatacenter: { data: { deleteDatacenter: true } },
      DatacenterMap: [datacenterMap(view, [mapLocation(1)]), datacenterMap(view, [])]
    })
    await screen.findByRole('application', { name: 'Datacenter map' })

    press('Delete datacenter Datacenter 1')
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete datacenter' }))

    await waitFor(() => {
      expect(marker()).toBeNull()
    })
  })
})
