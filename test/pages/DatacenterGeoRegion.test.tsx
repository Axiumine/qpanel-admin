import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { GEO_SEARCH_EMPTY, GEO_SEARCH_TOO_FAST, GEO_SEARCH_UNAVAILABLE } from '@/datacenters/messages'
import { REGION_REQUIRED } from '@/datacenters/schemas'

import { datacenterDetail, geoPlace } from '../helpers/datacenters'
import { fill, press } from '../helpers/forms'
import { held, refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { renderRoute } from '../helpers/render'
import { serversPage } from '../helpers/servers'

const created = { data: { createDatacenter: { id: 'dc-9' } } }
const pageOfNine = { Datacenter: datacenterDetail(9), Servers: serversPage([]) }
const found = (...places: readonly unknown[]) => ({ data: { geoRegionSearch: places } })

const searches = (calls: readonly { operationName: string }[]) =>
  calls.filter((call) => call.operationName === 'GeoRegionSearch')
const input = () => screen.getByLabelText('GEO Region')
const places = () => screen.getByRole('list', { name: 'Places found' })
const chooses = async (name: string) => fireEvent.click(await screen.findByRole('button', { name }))

describe('the GEO Region of the datacenter form', () => {
  it('asks OpenStreetMap on its button only, with the trimmed text, and shows the places with their source', async () => {
    const stub = stubGraphQL({ GeoRegionSearch: found(geoPlace(1), geoPlace(2)) })
    await renderRoute('/datacenters/new')

    fill('GEO Region', '  Town  ')
    expect(stub.calls).toEqual([])
    press('Search GEO Region')

    await screen.findByRole('list', { name: 'Places found' })
    expect(
      within(places())
        .getAllByRole('button')
        .map((button) => button.textContent)
    ).toEqual(['Town 1, Country', 'Town 2, Country'])
    expect(screen.getByText('Search results © OpenStreetMap contributors')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(stub.calls).toHaveLength(1)
    expect(stub.calls[0]).toMatchObject({ url: ENDPOINT.adminResource, variables: { query: 'Town' } })
  })

  it('searches on Enter without saving the datacenter, and on no other key', async () => {
    const stub = stubGraphQL({ GeoRegionSearch: found(geoPlace(1)) })
    await renderRoute('/datacenters/new')

    fill('GEO Region', 'Town')
    expect(fireEvent.keyDown(input(), { key: 'a' })).toBe(true)
    expect(stub.calls).toEqual([])
    expect(fireEvent.keyDown(input(), { key: 'Enter' })).toBe(false)

    await screen.findByRole('list', { name: 'Places found' })
    expect(stub.calls.map((call) => call.operationName)).toEqual(['GeoRegionSearch'])
    expect(screen.queryByText('Enter the datacenter name.')).not.toBeInTheDocument()
  })

  it('does not search for a blank text', async () => {
    const stub = stubGraphQL({})
    await renderRoute('/datacenters/new')

    fill('GEO Region', '   ')
    press('Search GEO Region')
    fireEvent.keyDown(input(), { key: 'Enter' })

    expect(stub.calls).toEqual([])
  })

  it('sends one search at a time', async () => {
    const answer = held()
    const stub = stubGraphQL({ GeoRegionSearch: { ...found(geoPlace(1)), gate: answer.gate } })
    await renderRoute('/datacenters/new')

    fill('GEO Region', 'Town')
    press('Search GEO Region')
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Search GEO Region' })).toHaveAttribute('aria-disabled', 'true')
    })
    fireEvent.keyDown(input(), { key: 'Enter' })
    press('Search GEO Region')
    answer.release()

    await screen.findByRole('list', { name: 'Places found' })
    expect(screen.getByRole('button', { name: 'Search GEO Region' })).not.toHaveAttribute('aria-disabled')
    expect(searches(stub.calls)).toHaveLength(1)
  })

  it.each([
    ['nothing was found', found(), GEO_SEARCH_EMPTY],
    ['it was asked too soon', refusedWithCode('RATE_LIMITED', 'x'), GEO_SEARCH_TOO_FAST],
    ['OpenStreetMap did not answer', refusedWithCode('GEOCODER_UNAVAILABLE', 'x'), GEO_SEARCH_UNAVAILABLE]
  ])('says its own sentence when %s, and drops the places of before', async (_label, reply, sentence) => {
    stubGraphQL({ GeoRegionSearch: [found(geoPlace(1)), reply] })
    await renderRoute('/datacenters/new')

    fill('GEO Region', 'Town')
    press('Search GEO Region')
    await screen.findByRole('list', { name: 'Places found' })
    press('Search GEO Region')

    expect(await screen.findByText(sentence)).toHaveAttribute('role', 'status')
    expect(screen.queryByRole('list', { name: 'Places found' })).not.toBeInTheDocument()
  })

  it('takes the place chosen from the answer, shows it with its coordinates and saves it without a region', async () => {
    const stub = stubGraphQL({ GeoRegionSearch: found(geoPlace(1)), CreateDatacenter: created, ...pageOfNine })
    await renderRoute('/datacenters/new')

    fill('Name', 'Home')
    fill('GEO Region', 'Town')
    press('Search GEO Region')
    await chooses('Town 1, Country')

    expect(screen.getByText('Town 1, Country')).toBeInTheDocument()
    expect(screen.getByText('(46.0000, 10.0000)')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Places found' })).not.toBeInTheDocument()
    expect(input()).toHaveValue('')

    press('Save new datacenter')

    await screen.findByRole('region', { name: 'Servers' })
    expect(stub.calls[1]?.variables).toStrictEqual({
      input: { name: 'Home', provider: null, region: null, geoRegion: geoPlace(1), notes: null }
    })
  })

  it('answers the refusal of a datacenter with no region once a place is chosen', async () => {
    stubGraphQL({ GeoRegionSearch: found(geoPlace(1)) })
    await renderRoute('/datacenters/new')

    fill('Name', 'Home')
    press('Save new datacenter')
    expect(await screen.findByText(REGION_REQUIRED)).toBeInTheDocument()
    expect(screen.getByLabelText('Region')).toBeInvalid()

    fill('GEO Region', 'Town')
    press('Search GEO Region')
    await chooses('Town 1, Country')

    await waitFor(() => {
      expect(screen.queryByText(REGION_REQUIRED)).not.toBeInTheDocument()
    })
  })

  it('drops the chosen place with its cross, and then needs a region again', async () => {
    const stub = stubGraphQL({ GeoRegionSearch: found(geoPlace(1)) })
    await renderRoute('/datacenters/new')

    fill('Name', 'Home')
    fill('GEO Region', 'Town')
    press('Search GEO Region')
    await chooses('Town 1, Country')
    press('Remove GEO Region')

    expect(screen.queryByText('Town 1, Country')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remove GEO Region' })).not.toBeInTheDocument()
    press('Save new datacenter')
    expect(await screen.findByText(REGION_REQUIRED)).toBeInTheDocument()
    expect(searches(stub.calls)).toHaveLength(1)
    expect(stub.calls).toHaveLength(1)
  })

  it('starts from the saved place and keeps it on a save, and the detail page shows it', async () => {
    const saved = datacenterDetail(1, { geoRegion: { __typename: 'GeoRegion', ...geoPlace(1) } })
    const stub = stubGraphQL({
      Datacenter: saved,
      UpdateDatacenter: { data: { updateDatacenter: { id: 'dc-1' } } },
      Servers: serversPage([])
    })
    await renderRoute('/datacenters/dc-1/edit')

    expect(await screen.findByText('(46.0000, 10.0000)')).toBeInTheDocument()
    press('Save datacenter')

    const details = await screen.findByRole('region', { name: 'Details' })
    expect(within(details).getByText('Town 1, Country (46.0000, 10.0000)')).toBeInTheDocument()
    expect(stub.calls.find((call) => call.operationName === 'UpdateDatacenter')?.variables).toMatchObject({
      input: { geoRegion: geoPlace(1) }
    })
  })
})
