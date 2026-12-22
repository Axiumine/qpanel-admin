import { describe, expect, it } from 'vitest'

import { isRepositoryUrl, isServiceUrl, SERVICE_ADDRESS_MAX } from '@/domains/links'

describe('isServiceUrl', () => {
  it.each([
    'http://example.test',
    'https://example.test',
    'HTTPS://Example.test/a/b?c=1#d',
    'https://example.test:8443/',
    'http://10.0.0.5:3000',
    'http://[fd00::1]:80/path',
    'https://example.test/users/a@b',
    'https://example.test?mail=a@b'
  ])('takes %s', (address) => {
    expect(isServiceUrl(address)).toBe(true)
  })

  it.each([
    '',
    'example.test',
    'https://',
    'ftp://example.test',
    'ssh://example.test',
    'javascript:alert(1)',
    'https:/example.test',
    'https:example.test',
    'https://user@example.test',
    'https://user:word@example.test',
    'https://@example.test',
    'https://exa mple.test',
    'https://example.test/a b',
    'https://example.test\\@other.test',
    'https://example.test:port',
    'https://[fd00::1',
    'a https://example.test',
    'https://example.test more'
  ])('refuses %j', (address) => {
    expect(isServiceUrl(address)).toBe(false)
  })
})

describe('isRepositoryUrl', () => {
  it.each([
    'https://git.example.test/agency/site.git',
    'http://git.example.test/agency/site',
    'ssh://git@git.example.test:2222/agency/site.git',
    'ssh://git.example.test/agency/site.git',
    'https://user@git.example.test/agency/site.git',
    'git@git.example.test:agency/site.git',
    'git@10.0.0.5:site.git'
  ])('takes %s', (address) => {
    expect(isRepositoryUrl(address)).toBe(true)
  })

  it.each([
    '',
    'git.example.test/agency/site.git',
    'ftp://git.example.test/site.git',
    'git://git.example.test/site.git',
    'javascript:alert(1)',
    'https://user:word@git.example.test/site.git',
    'ssh://git:@git.example.test/site.git',
    'ssh://git@@git.example.test/site.git',
    'https://git.example.test/a b',
    'https://git.example.test:port/site.git',
    'a https://git.example.test',
    'git@git.example.test',
    'git@git.example.test:',
    'git@:site.git',
    'git@git example.test:site.git',
    'git@git.example.test:a b',
    'git@git/example.test:site.git',
    'git@user@git.example.test:site.git',
    'deploy@git.example.test:site.git',
    'a git@git.example.test:site.git'
  ])('refuses %j', (address) => {
    expect(isRepositoryUrl(address)).toBe(false)
  })
})

it('holds an address to 2048 characters', () => {
  expect(SERVICE_ADDRESS_MAX).toBe(2048)
})
