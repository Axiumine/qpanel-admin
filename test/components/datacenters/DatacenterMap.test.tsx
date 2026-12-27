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

  it('takes the focus in place on a press, so that a map partly out of view does not jump under the pointer', () => {
    open({ locations: [mapLocation(1)] })
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')

    fireEvent.mouseDown(markers()[0] as HTMLElement)

    // Once, without scrolling: Leaflet's own focus, which would scroll, finds the map focused already.
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]])
    expect(focus.mock.contexts).toEqual([screen.getByRole('application')])
    focus.mockRestore()
  })

  it('stops listening for a press once it is gone', () => {
    const { unmount } = open()
    const box = screen.getByRole('application')
    unmount()
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')

    fireEvent.mouseDown(box)

    expect(focus).not.toHaveBeenCalled()
    focus.mockRestore()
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
    open({ locations: [mapLocation(1, { name: '<img src=x>', providerName: null })] })

    fireEvent.click(markers()[0] as HTMLElement)

    const link = screen.getByRole('link', { name: '<img src=x>' })
    expect(link.querySelector('img')).toBeNull()
    expect(screen.getByText('No servers')).toBeInTheDocument()
    expect((link.parentElement as HTMLElement).children).toHaveLength(3)
  })

  it('says no servers of a datacenter that comes with no list of them', () => {
    open({ locations: [mapLocation(1, { servers: undefined })] })

    fireEvent.click(markers()[0] as HTMLElement)

    expect(screen.getByText('No servers')).toBeInTheDocument()
  })

  it('puts the logo of the provider before its name, when there is one', () => {
    open({ locations: [mapLocation(1, { providerLogoDataUrl: 'data:image/png;base64,AQID' })] })

    fireEvent.click(markers()[0] as HTMLElement)

    const logo = screen.getByText('Provider 1').querySelector('img')
    expect(logo).toHaveAttribute('src', 'data:image/png;base64,AQID')
    expect(logo).toHaveAttribute('alt', '')
    expect(logo).toHaveClass('mr-1', 'inline', 'size-4', 'object-contain', 'align-text-bottom')
  })

  it('puts no picture before the name of a provider with no logo', () => {
    open({ locations: [mapLocation(1)] })

    fireEvent.click(markers()[0] as HTMLElement)

    expect(screen.getByText('Provider 1').querySelector('img')).toBeNull()
  })

  const spot = { name: 'Town', latitude: 45, longitude: 9 }
  const fills = () => markers().map((marker) => marker.style.background)

  it('paints a marker in the color of the map where the provider has none, and with the one it has', () => {
    open({ locations: [mapLocation(1), mapLocation(2, { providerColor: '#ff0000' })] })

    expect(fills()).toEqual(['var(--color-brand)', 'rgb(255, 0, 0)'])
  })

  it('paints the markers of one spot in that one color where all agree', () => {
    open({
      locations: [
        mapLocation(1, { geoRegion: spot, providerColor: '#ff0000' }),
        mapLocation(2, { geoRegion: spot, providerColor: '#ff0000' })
      ]
    })

    expect(fills()).toEqual(['rgb(255, 0, 0)', 'rgb(255, 0, 0)'])
  })

  it('slices the markers of one spot between their colors, one with none taking the map color', () => {
    open({ locations: [mapLocation(1, { geoRegion: spot, providerColor: '#ff0000' }), mapLocation(2, { geoRegion: spot })] })

    const [first, second] = fills()
    expect(first).toBe(second)
    expect(first).toBe('conic-gradient(#ff0000 0% 50%, var(--color-brand) 50% 100%)')
  })

  it('paints the markers of one spot in the color of the map when none has a color', () => {
    open({ locations: [mapLocation(1, { geoRegion: spot }), mapLocation(2, { geoRegion: spot })] })

    expect(fills()).toEqual(['var(--color-brand)', 'var(--color-brand)'])
  })

  it('waits for the map to rest again after each further move, before it reports', () => {
    const { onViewChange } = open()

    zoomIn()
    rest(MAP_SAVE_DELAY_MS - 1)
    zoomIn()
    rest(MAP_SAVE_DELAY_MS - 1)
    expect(onViewChange).not.toHaveBeenCalled()

    rest(1)

    expect(onViewChange).toHaveBeenCalledOnce()
  })

  it('leaves no save waiting behind once the map has gone', () => {
    const setTimer = vi.spyOn(window, 'setTimeout')
    const clearTimer = vi.spyOn(window, 'clearTimeout')
    const { unmount } = open()

    zoomIn()
    const waiting = setTimer.mock.results[setTimer.mock.calls.findIndex(([, delay]) => delay === MAP_SAVE_DELAY_MS)]
    unmount()

    expect(waiting?.value).toBeDefined()
    expect(clearTimer).toHaveBeenCalledWith(waiting?.value)
  })

  it('takes the Leaflet map apart when it goes, leaving its box empty', () => {
    const { unmount } = open({ locations: [mapLocation(1)] })
    const box = screen.getByRole('application', { name: 'Datacenter map' })

    unmount()

    expect(box).toBeEmptyDOMElement()
  })

  it('reports and opens through the callbacks it was last given', () => {
    const { rerender, element, onViewChange, onOpen } = open({ locations: [mapLocation(1)] })
    const laterViewChange = vi.fn()
    const laterOpen = vi.fn()

    rerender(element({ onViewChange: laterViewChange, onOpen: laterOpen }))
    fireEvent.click(markers()[0] as HTMLElement)
    fireEvent.click(screen.getByRole('link', { name: 'Datacenter 1' }))
    zoomIn()
    rest(MAP_SAVE_DELAY_MS)

    expect(laterOpen).toHaveBeenCalledExactlyOnceWith('dc-1')
    expect(laterViewChange).toHaveBeenCalledOnce()
    expect(onOpen).not.toHaveBeenCalled()
    expect(onViewChange).not.toHaveBeenCalled()
  })

  it('comes back to the same world, markers included, when the arrows take it past the date line', () => {
    const start = { latitude: 0, longitude: 179.9, zoom: 3 }
    open({
      initialView: start,
      locations: [mapLocation(1, { geoRegion: { name: 'Fiji', latitude: 0, longitude: -179 } })]
    })
    const box = screen.getByRole('application', { name: 'Datacenter map' })

    fireEvent.focus(box)
    fireEvent.keyDown(document, { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 })

    // A tile is 256px wide: the marker stays beside the centre, not a whole world (2048px at this zoom) away.
    expect(Math.abs(L.DomUtil.getPosition(markers()[0] as HTMLElement).x)).toBeLessThan(256)
  })

  it('draws each marker as a 16px dot', () => {
    open({ locations: [mapLocation(1)] })

    expect(markers()[0]?.style.width).toBe('16px')
    expect(markers()[0]?.style.height).toBe('16px')
  })

  it('credits OpenStreetMap alone, with no prefix of Leaflet or anything else', () => {
    open()

    expect(document.querySelector('.leaflet-control-attribution')?.textContent).toBe('© OpenStreetMap contributors')
  })

  it('gives a marker no popup when there is nothing to open', () => {
    render(<DatacenterMap initialView={null} locations={[mapLocation(1)]} onViewChange={vi.fn()} />)

    fireEvent.click(markers()[0] as HTMLElement)

    expect(markers()[0]?.title).toBe('Datacenter 1')
    expect(screen.queryByRole('link', { name: 'Datacenter 1' })).not.toBeInTheDocument()
  })

  it('keeps the open popup through a redraw, such as the one the logos of the providers bring', () => {
    const { rerender, element } = open({ locations: [mapLocation(1), mapLocation(2)] })
    fireEvent.click(markers()[1] as HTMLElement)

    rerender(element({ locations: [mapLocation(1), mapLocation(2, { providerLogoDataUrl: 'data:image/png;base64,AQID' })] }))
    rest(500)

    const popups = document.querySelectorAll('.leaflet-popup-content')
    expect(popups).toHaveLength(1)
    expect(popups[0]?.querySelector('a')?.textContent).toBe('Datacenter 2')
    expect(popups[0]?.querySelector('img')).toHaveAttribute('src', 'data:image/png;base64,AQID')
  })

  it('opens no popup on a redraw when none was open', () => {
    const { rerender, element } = open({ locations: [mapLocation(1)] })

    rerender(element({ locations: [mapLocation(1)] }))

    expect(document.querySelector('.leaflet-popup-content')).toBeNull()
  })

  it('takes the name and the box it is given, and the tall framed one otherwise', () => {
    const { unmount } = open()

    expect(screen.getByRole('application', { name: 'Datacenter map' })).toHaveClass('isolate', 'h-144', 'w-full', 'border')
    unmount()

    open({ label: 'Map of one', className: 'isolate aspect-square' })

    const box = screen.getByRole('application', { name: 'Map of one' })
    expect(box).toHaveClass('isolate', 'aspect-square')
    expect(box).not.toHaveClass('h-144')
  })
})
