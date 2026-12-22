import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { WebLink } from '@/components/ui/WebLink'

const shown = (address: string | null | undefined) => render(<WebLink address={address} className="truncate" />)

describe('the link of a stored address', () => {
  it.each([
    ['https://alpha.example.test', 'https://alpha.example.test/'],
    ['http://alpha.example.test:8080/a b?q=1#top', 'http://alpha.example.test:8080/a%20b?q=1#top'],
    ['HtTpS://Alpha.Example.TEST/Path', 'https://alpha.example.test/Path'],
    ['  https://alpha.example.test/', 'https://alpha.example.test/'],
    ['\u0001https://alpha.example.test/', 'https://alpha.example.test/'],
    ['ht\ntps://alpha.example.test/', 'https://alpha.example.test/']
  ])('goes to what the parser makes of %j, and shows the stored text', (address, href) => {
    shown(address)

    const link = screen.getByRole('link')

    expect(link.getAttribute('href')).toBe(href)
    expect(link.textContent).toBe(address)
    expect(link).toHaveAttribute('title', address)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link).toHaveClass('truncate', 'text-brand', 'underline')
  })

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    ' javascript:alert(1)',
    '\u0001javascript:alert(1)',
    'java\tscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'ssh://git.example.test/a.git',
    'git@git.example.test:a.git',
    'alpha.example.test',
    'https://someone@alpha.example.test/',
    'https://:hunter2@alpha.example.test/'
  ])('is plain text for %j', (address) => {
    shown(address)

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    const text = screen.getByTitle(address, { normalizer: (value) => value })
    expect(text.tagName).toBe('SPAN')
    expect(text.textContent).toBe(address)
    expect(text).toHaveClass('truncate')
  })

  it.each([null, undefined, ''])('is nothing for %j', (address) => {
    expect(shown(address).container).toBeEmptyDOMElement()
  })
})
