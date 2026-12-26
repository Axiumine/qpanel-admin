import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import L from 'leaflet'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { MAP_VIEW_SAVE_UNAVAILABLE } from '@/datacenters/messages'

import { datacenterDetail, providerLogosPage } from '../helpers/datacenters'
import { type GraphQLReplies, refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { renderRoute } from '../helpers/render'
import { serversPage } from '../helpers/servers'
import { findToast, shownToasts } from '../helpers/toasts'

const rome = { name: 'Roma, Italia', latitude: 41.9, longitude: 12.5 }
const saved = { data: { saveDatacenterDetailMapView: true } }

/** The page of `dc-1`, in Rome unless `overrides` says otherwise. */
const open = async (overrides: Record<string, unknown> = {}, replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({
    Datacenter: datacenterDetail(1, { geoRegion: rome, ...overrides }),
    Servers: serversPage([]),
    SaveDatacenterDetailMapView: saved,
    ...replies
  })
  const rendered = await renderRoute('/datacenters/dc-1')
  await screen.findByRole('heading', { level: 1, name: 'Datacenter 1' })

  return { stub, ...rendered }
}

const card = () => within(screen.getByRole('region', { name: 'Details' }))
const map = () => screen.getByRole('application', { name: 'Map of Datacenter 1' })
const marker = () => document.querySelector<HTMLElement>('.datacenter-marker') as HTMLElement
const zoomIn = () => fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
const savesOf = (calls: readonly { operationName: string; variables: unknown }[]) =>
  calls.filter((call) => call.operationName === 'SaveDatacenterDetailMapView')

/** Zooms in once and answers what was sent for it. */
const sentAfterZoom = async (calls: readonly { operationName: string; variables: unknown }[]) => {
  zoomIn()
  await waitFor(() => {
    expect(savesOf(calls)).toHaveLength(1)
  })

  return savesOf(calls)[0]?.variables as { id: string; view: { latitude: number; longitude: number; zoom: number } }
}

describe('the map in the card of a datacenter', () => {
  // A zoom moves at once: an animated one ends on a later frame.
  beforeAll(() => {
    L.Map.mergeOptions({ zoomAnimation: false })
  })

  afterAll(() => {
    L.Map.mergeOptions({ zoomAnimation: true })
  })

  it('stands flush at the side of the card, square, with the point of the datacenter and no popup', async () => {
    await open()

    expect(card().getByRole('application')).toBe(map())
    expect(map()).toHaveClass('datacenter-site-map', 'aspect-square', 'md:w-80')
    expect(map().parentElement).toBe(screen.getByRole('region', { name: 'Details' }))
    expect(map().parentElement).not.toHaveClass('p-6')
    await waitFor(() => {
      expect(marker()).toHaveAttribute('title', 'Datacenter 1')
    })

    fireEvent.click(marker())

    expect(card().queryByRole('link', { name: 'Datacenter 1' })).not.toBeInTheDocument()
  })

  it('paints the point with the color of the provider', async () => {
    await open({}, { DatacenterProviderLogos: providerLogosPage([{ id: 'prov-1', logoDataUrl: null, color: '#ff0000' }]) })

    await waitFor(() => {
      expect(marker().style.background).toBe('rgb(255, 0, 0)')
    })
  })

  it('opens on the point until a view was saved, and saves the view it is left at', async () => {
    const { stub } = await open()

    const sent = await sentAfterZoom(stub.calls)

    expect(sent.id).toBe('dc-1')
    expect(sent.view.zoom).toBe(13)
    expect(sent.view.latitude).toBeCloseTo(rome.latitude, 3)
    expect(sent.view.longitude).toBeCloseTo(rome.longitude, 3)
    expect(shownToasts()).toStrictEqual([])
  })

  it('opens at the saved view', async () => {
    const { stub } = await open({ mapView: { latitude: 45.5, longitude: 9.25, zoom: 6 } })

    const sent = await sentAfterZoom(stub.calls)

    expect(sent.view.zoom).toBe(7)
    expect(sent.view.latitude).toBeCloseTo(45.5, 3)
    expect(sent.view.longitude).toBeCloseTo(9.25, 3)
  })

  it.each([
    ['is refused', refusedWithCode('INTERNAL', 'x')],
    ['is not answered with true', { data: { saveDatacenterDetailMapView: false } }]
  ])('says so when saving the view %s', async (_label, reply) => {
    await open({}, { SaveDatacenterDetailMapView: reply })

    zoomIn()

    await findToast(MAP_VIEW_SAVE_UNAVAILABLE, 'error')
  })

  it('has no map, and keeps its padding, for a datacenter with no GEO Region', async () => {
    await open({ geoRegion: null })

    expect(screen.queryByRole('application')).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Details' })).toHaveClass('p-6')
  })

  it('shows the flag of the country before the name of the place, two lines tall with the text around it', async () => {
    await open()

    // The first load of the borders of the world takes a moment.
    const flag = await card().findByRole('img', { name: 'Flag of Italy' }, { timeout: 10_000 })

    expect(flag).toHaveAttribute('title', 'Italy')
    expect(flag).toHaveClass('float-left', 'h-[2lh]')
    expect(flag.parentElement).toHaveClass('flow-root')
    expect(flag.parentElement?.firstElementChild).toBe(flag)
    expect(flag.parentElement).toHaveTextContent('Roma, Italia')
  })

  it('shows the place alone where no country is', async () => {
    await open({ geoRegion: { name: 'Ocean', latitude: 30, longitude: -45 } })

    expect(card().getByText(/Ocean/)).toBeInTheDocument()
    expect(card().queryByRole('img', { name: /Flag of/ })).not.toBeInTheDocument()
  })
})
