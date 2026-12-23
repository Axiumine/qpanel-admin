import { fireEvent, render, screen } from '@testing-library/react'
import L from 'leaflet'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { DatacenterMap, type DatacenterMapProps } from '@/components/datacenters/DatacenterMap'
import { MAP_SAVE_DELAY_MS, MAP_ZOOM_MAX, WORLD_VIEW } from '@/datacenters/mapView'

import { mapLocation } from '../../helpers/datacenters'

const open = (props: Partial<DatacenterMapProps> = {}) => {
  const onViewChange = vi.fn()
  const onOpen = vi.fn()
  const element = (more: Partial<DatacenterMapProps> = {}) => (
    <DatacenterMap initialView={null} locations={[]} onViewChange={onViewChange} onOpen={onOpen} {...props} {...more} />
  )
  const view = render(element())

  return { ...view, element, onViewChange, onOpen }
}

const rest = (milliseconds: number) => {
  vi.advanceTimersByTime(milliseconds)
}

const zoomIn = () => fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
const markers = () => [...document.querySelectorAll<HTMLElement>('.datacenter-marker')]

describe('DatacenterMap', () => {
  // An animated zoom ends on a frame of the real clock, which Leaflet took when it loaded: without the animation a zoom moves at
  // once, and the fake clock is the only one.
  beforeAll(() => {
    L.Map.mergeOptions({ zoomAnimation: false })
  })

  afterAll(() => {
    L.Map.mergeOptions({ zoomAnimation: true })
  })

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows OpenStreetMap tiles with their attribution, asked with the origin as referrer', () => {
    open()

    expect(screen.getByRole('application', { name: 'Datacenter map' })).toBeInTheDocument()
    const credit = screen.getByRole('link', { name: 'OpenStreetMap' })
    expect(credit).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright')
    expect(credit).toHaveAttribute('target', '_blank')
    expect(credit).toHaveAttribute('rel', 'noopener noreferrer')
    expect(screen.queryByRole('link', { name: /Leaflet/ })).not.toBeInTheDocument()

    const tile = document.querySelector<HTMLImageElement>('img.leaflet-tile') as HTMLImageElement
    expect(tile.src).toMatch(/^https:\/\/tile\.openstreetmap\.org\/2\/\d+\/\d+\.png$/)
    expect(tile.referrerPolicy).toBe('origin')
  })

  it('opens at the whole world when no view was saved, and saves nothing by opening', () => {
    const { onViewChange, unmount } = open()

    rest(MAP_SAVE_DELAY_MS * 2)
    unmount()

    expect(onViewChange).not.toHaveBeenCalled()
  })

  it('reports the centre and zoom after a zoom, once the map has rested', () => {
    const { onViewChange } = open({ initialView: { latitude: 45.5, longitude: 9.25, zoom: 6 } })

    zoomIn()
    rest(MAP_SAVE_DELAY_MS - 1)
    expect(onViewChange).not.toHaveBeenCalled()

    rest(1)

    expect(onViewChange).toHaveBeenCalledOnce()
    const view = onViewChange.mock.calls[0]?.[0] as { latitude: number; longitude: number; zoom: number }
    expect(view.zoom).toBe(7)
    expect(view.latitude).toBeCloseTo(45.5, 3)
    expect(view.longitude).toBeCloseTo(9.25, 3)
  })

  it('reports once for several moves in a row, the last view', () => {
    const { onViewChange } = open()

    zoomIn()
    zoomIn()
    rest(MAP_SAVE_DELAY_MS * 2)

    expect(onViewChange).toHaveBeenCalledOnce()
    expect(onViewChange.mock.calls[0]?.[0]).toMatchObject({ zoom: WORLD_VIEW.zoom + 2 })
  })

  it('reports at once a move still pending when the map goes away, and only that once', () => {
    const { onViewChange, unmount } = open()

    zoomIn()
    unmount()

    expect(onViewChange).toHaveBeenCalledOnce()
    rest(MAP_SAVE_DELAY_MS * 2)
    expect(onViewChange).toHaveBeenCalledOnce()
  })

  it('brings a longitude past the date line back onto the globe', () => {
    const { onViewChange, unmount } = open({ initialView: { latitude: 0, longitude: 190, zoom: 3 } })

    zoomIn()
    unmount()

    expect(onViewChange.mock.calls[0]?.[0]).toMatchObject({ longitude: expect.closeTo(-170, 3) as number })
  })

  it('stops zooming at the deepest tiles', () => {
    open({ initialView: { latitude: 0, longitude: 0, zoom: MAP_ZOOM_MAX } })

    expect(screen.getByRole('button', { name: 'Zoom in' })).toHaveAttribute('aria-disabled', 'true')
  })

  it('marks each datacenter, and follows the list as it changes', () => {
    const { rerender, element } = open({ locations: [mapLocation(1), mapLocation(2)] })

    expect(markers().map((marker) => marker.title)).toEqual(['Datacenter 1', 'Datacenter 2'])

    rerender(element({ locations: [mapLocation(3)] }))

    expect(markers().map((marker) => marker.title)).toEqual(['Datacenter 3'])
  })

  it('says on a marker where the datacenter is, who runs it and its servers, and opens it from its name', () => {
    const { onOpen } = open({ locations: [mapLocation(1, { servers: ['app1', 'db1'] })] })

    fireEvent.click(markers()[0] as HTMLElement)

    const link = screen.getByRole('link', { name: 'Datacenter 1' })
    expect(link).toHaveAttribute('href', '/datacenters/dc-1')
    expect(screen.getByText('Town 1, Country')).toBeInTheDocument()
    expect(screen.getByText('Provider 1')).toBeInTheDocument()
    expect(screen.getByText('Servers: app1, db1')).toBeInTheDocument()

    const followed = fireEvent.click(link)

    expect(followed).toBe(false)
    expect(onOpen).toHaveBeenCalledExactlyOnceWith('dc-1')
  })

  it('writes a name as text and never as markup, with no provider line and no servers', () => {
    open({ locations: [mapLocation(1, { name: '<img src=x>', provider: null })] })

    fireEvent.click(markers()[0] as HTMLElement)

    const link = screen.getByRole('link', { name: '<img src=x>' })
    expect(link.querySelector('img')).toBeNull()
    expect(screen.getByText('No servers')).toBeInTheDocument()
    expect((link.parentElement as HTMLElement).children).toHaveLength(3)
  })
})
