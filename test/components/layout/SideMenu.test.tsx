import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { isSectionActive, SideMenu } from '@/components/layout/SideMenu'

import { renderInRouter } from '../../helpers/routerOf'

describe('isSectionActive', () => {
  it('matches the prefix exactly', () => {
    expect(isSectionActive('/clients', ['/clients'])).toBe(true)
  })

  it('matches a path below the prefix', () => {
    expect(isSectionActive('/clients/42/notes', ['/clients'])).toBe(true)
  })

  it('matches any of several prefixes', () => {
    expect(isSectionActive('/client/42', ['/clients', '/client'])).toBe(true)
  })

  // `/clientsx` is not inside `/clients`. A bare `startsWith` says it is, which is why the check tests for the
  // separator too.
  it('does not match a sibling that merely starts with the same letters', () => {
    expect(isSectionActive('/clientsx', ['/clients'])).toBe(false)
  })

  it('does not match an unrelated path', () => {
    expect(isSectionActive('/domains', ['/clients'])).toBe(false)
  })

  it('is false when there is no prefix to match', () => {
    expect(isSectionActive('/clients', [])).toBe(false)
  })
})

describe('SideMenu', () => {
  it('lists the sections and lights the one the admin is standing in', async () => {
    const { container } = await renderInRouter(<SideMenu pathname="/" />)

    expect(screen.getByRole('navigation', { name: 'Main menu' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/')
    expect(container).toMatchSnapshot()
  })

  it('lists the registrars below the dashboard, and lights them on their own pages only', async () => {
    const { container } = await renderInRouter(<SideMenu pathname="/registrars/reg-1/edit" />)

    expect(screen.getByRole('link', { name: 'Registrars' })).toHaveAttribute('href', '/registrars')
    expect(screen.getByRole('link', { name: 'Registrars' })).toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Settings' })).not.toHaveClass('font-semibold')
    expect(container).toMatchSnapshot()
  })

  it('lists the clients after the registrars, and lights them on their own pages only', async () => {
    const { container } = await renderInRouter(<SideMenu pathname="/clients/cli-1" />)

    expect(screen.getByRole('link', { name: 'Clients' })).toHaveAttribute('href', '/clients')
    expect(screen.getByRole('link', { name: 'Clients' })).toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Registrars' })).not.toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Settings' })).not.toHaveClass('font-semibold')
    expect(container).toMatchSnapshot()
  })

  it('lists the domains after the clients, and lights them on their own pages only', async () => {
    const { container } = await renderInRouter(<SideMenu pathname="/domains/dom-1/edit" />)

    expect(screen.getByRole('link', { name: 'Domains' })).toHaveAttribute('href', '/domains')
    expect(screen.getByRole('link', { name: 'Domains' })).toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Registrars' })).not.toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Clients' })).not.toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Settings' })).not.toHaveClass('font-semibold')
    expect(container).toMatchSnapshot()
  })

  it('lists the datacenters after the domains, and lights them on their own pages only', async () => {
    const { container } = await renderInRouter(<SideMenu pathname="/datacenters/dc-1/edit" />)

    expect(screen.getByRole('link', { name: 'Datacenters' })).toHaveAttribute('href', '/datacenters')
    expect(screen.getByRole('link', { name: 'Datacenters' })).toHaveClass('font-semibold')
    for (const name of ['Dashboard', 'Registrars', 'Clients', 'Domains', 'Instances', 'Settings']) {
      expect(screen.getByRole('link', { name })).not.toHaveClass('font-semibold')
    }
    expect(container).toMatchSnapshot()
  })

  it('lights the datacenters on a server’s page, which is reached from them', async () => {
    await renderInRouter(<SideMenu pathname="/servers/srv-1" />)

    expect(screen.getByRole('link', { name: 'Datacenters' })).toHaveClass('font-semibold')
  })

  it('lists the instances after the datacenters, and lights them on their own pages only', async () => {
    const { container } = await renderInRouter(<SideMenu pathname="/instances/ins-1" />)

    expect(screen.getByRole('link', { name: 'Instances' })).toHaveAttribute('href', '/instances')
    expect(screen.getByRole('link', { name: 'Instances' })).toHaveClass('font-semibold')
    for (const name of ['Dashboard', 'Registrars', 'Clients', 'Domains', 'Datacenters', 'Settings']) {
      expect(screen.getByRole('link', { name })).not.toHaveClass('font-semibold')
    }
    expect(container).toMatchSnapshot()
  })

  it('lists the SSH identities after the instances, and lights them on their own page only', async () => {
    await renderInRouter(<SideMenu pathname="/ssh-identities" />)

    expect(screen.getByRole('link', { name: 'SSH identities' })).toHaveAttribute('href', '/ssh-identities')
    expect(screen.getByRole('link', { name: 'SSH identities' })).toHaveClass('font-semibold')
    for (const name of ['Dashboard', 'Registrars', 'Clients', 'Domains', 'Datacenters', 'Instances', 'Audit log', 'Settings']) {
      expect(screen.getByRole('link', { name })).not.toHaveClass('font-semibold')
    }
  })

  it('lists the audit log before the settings, and lights it on its own path only', async () => {
    const { container } = await renderInRouter(<SideMenu pathname="/audit" />)

    expect(screen.getByRole('link', { name: 'Audit log' })).toHaveAttribute('href', '/audit')
    expect(screen.getByRole('link', { name: 'Audit log' })).toHaveClass('font-semibold')
    for (const name of ['Dashboard', 'Registrars', 'Clients', 'Domains', 'Datacenters', 'Instances', 'Settings']) {
      expect(screen.getByRole('link', { name })).not.toHaveClass('font-semibold')
    }
    expect(container).toMatchSnapshot()
  })

  it('lists the settings last, and lights them on their own path only', async () => {
    const { container } = await renderInRouter(<SideMenu pathname="/settings" />)

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Dashboard',
      'Registrars',
      'Clients',
      'Domains',
      'Datacenters',
      'Instances',
      'SSH identities',
      'Audit log',
      'Settings'
    ])
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings')
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveClass('font-semibold')
    expect(container).toMatchSnapshot()
  })

  it('keeps the dashboard lit on an engine page, which the dashboard leads to', async () => {
    await renderInRouter(<SideMenu pathname="/engines/postgres" />)

    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveClass('font-semibold')
    for (const name of ['Registrars', 'Clients', 'Domains', 'Datacenters', 'Instances', 'Audit log', 'Settings']) {
      expect(screen.getByRole('link', { name })).not.toHaveClass('font-semibold')
    }
  })

  it('lights nothing when the path belongs to no section', async () => {
    const { container } = await renderInRouter(<SideMenu pathname="/elsewhere" />)

    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Registrars' })).not.toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Clients' })).not.toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Domains' })).not.toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Datacenters' })).not.toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Instances' })).not.toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Settings' })).not.toHaveClass('font-semibold')
    expect(container).toMatchSnapshot()
  })
})
