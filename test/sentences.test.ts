import { describe, expect, it } from 'vitest'

import { CLIENT_FIELD_GROUPS } from '@/clients/fields'
import { DATABASE_NAME_NUL, DATABASE_NAME_REQUIRED } from '@/databases/schemas'
import { GEO_SEARCH_EMPTY, GEO_SEARCH_TOO_FAST, GEO_SEARCH_UNAVAILABLE } from '@/datacenters/messages'
import * as provider from '@/datacenters/providerMessages'
import { CREDENTIAL_SECRET_MULTILINE, SECRET_MISSING, URL_MESSAGE } from '@/domains/credentialSchema'
import * as gpu from '@/gpus/messages'
import * as isoImage from '@/isoImages/messages'
import * as pageNote from '@/notes/messages'
import { HOST_KEY_MESSAGE } from '@/ssh/schemas'
import * as systemUser from '@/systemUsers/messages'

/**
 * Sentences the admin reads that no other test spells out. A page's test compares what is shown with the constant, which an
 * emptied constant still satisfies, so the words are pinned here.
 */
describe('the fixed sentences', () => {
  it('are the ones of the ISO images', () => {
    expect(isoImage.ISO_IMAGES_LOAD_UNAVAILABLE).toBe('Could not load the ISO images. Try again in a moment.')
    expect(isoImage.ISO_IMAGE_OPTIONS_UNAVAILABLE).toBe('Could not load the ISO images to choose from. Try again in a moment.')
    expect(isoImage.ISO_IMAGE_GONE).toBe('This ISO image no longer exists. Reload the page.')
    expect(isoImage.ISO_IMAGE_REFUSED).toBe('The ISO image was not saved: check the name and the icon, and save again.')
    expect(isoImage.ISO_IMAGE_NAME_TAKEN).toBe('There is already an ISO image of that name. Choose another name.')
    expect(isoImage.ISO_IMAGE_SAVE_UNAVAILABLE).toBe('Could not save the ISO image. Try again in a moment.')
    expect(isoImage.ISO_IMAGE_IN_USE).toBe('A server still has this ISO image. Give that server another one first.')
    expect(isoImage.ISO_IMAGE_DELETE_UNAVAILABLE).toBe('Could not delete the ISO image. Try again in a moment.')
  })

  it('are the ones of the GPU models', () => {
    expect(gpu.GPUS_LOAD_UNAVAILABLE).toBe('Could not load the GPU models. Try again in a moment.')
    expect(gpu.GPU_OPTIONS_UNAVAILABLE).toBe('Could not load the GPU models to choose from. Try again in a moment.')
    expect(gpu.GPU_GONE).toBe('This GPU model no longer exists. Reload the page.')
    expect(gpu.GPU_REFUSED).toBe('The GPU model was not saved: its name was refused. Change it and save again.')
    expect(gpu.GPU_NAME_TAKEN).toBe('There is already a GPU model of that name. Choose another name.')
    expect(gpu.GPU_SAVE_UNAVAILABLE).toBe('Could not save the GPU model. Try again in a moment.')
    expect(gpu.GPU_IN_USE).toBe('A server still has this GPU model. Remove it from that server first.')
    expect(gpu.GPU_DELETE_UNAVAILABLE).toBe('Could not delete the GPU model. Try again in a moment.')
  })

  it('are the ones of the place search of the datacenter map', () => {
    expect(GEO_SEARCH_TOO_FAST).toBe('One search a second: wait a moment and search again.')
    expect(GEO_SEARCH_UNAVAILABLE).toBe('The place search is not available. Try again in a moment.')
    expect(GEO_SEARCH_EMPTY).toBe('No place found.')
  })

  it('are the ones of the datacenter providers', () => {
    expect(provider.PROVIDERS_LOAD_UNAVAILABLE).toBe('Could not load the datacenter providers. Try again in a moment.')
    expect(provider.PROVIDER_LOAD_UNAVAILABLE).toBe('Could not load the datacenter provider. Try again in a moment.')
    expect(provider.PROVIDER_GONE).toBe('This datacenter provider no longer exists. Reload the page.')
    expect(provider.PROVIDER_REFUSED).toBe(
      'The datacenter provider was not saved: a value was refused. Check the fields and save again.'
    )
    expect(provider.PROVIDER_NAME_TAKEN).toBe('A datacenter provider with this name already exists. Choose another name.')
    expect(provider.PROVIDER_SAVE_UNAVAILABLE).toBe('Could not save the datacenter provider. Try again in a moment.')
    expect(provider.PROVIDER_IN_USE).toBe('A datacenter still uses this provider. Give it another provider first.')
    expect(provider.PROVIDER_DELETE_UNAVAILABLE).toBe('Could not delete the datacenter provider. Try again in a moment.')
    expect(provider.PROVIDER_OPTIONS_UNAVAILABLE).toBe('Could not load the providers to choose from. Try again in a moment.')
  })

  it('are the ones of the page notes', () => {
    expect(pageNote.PAGE_NOTE_READ_UNAVAILABLE).toBe('Could not read the note. Close it and open it again.')
    expect(pageNote.PAGE_NOTE_REFUSED).toBe('The note was not saved: it takes at most 10000 characters.')
    expect(pageNote.PAGE_NOTE_SAVE_UNAVAILABLE).toBe('Could not save the note. Try again in a moment.')
  })

  it('are the ones of the system users', () => {
    expect(systemUser.SYSTEM_USER_REFUSED).toBe(
      'The system user was not saved: a value was refused. Check the fields and save again.'
    )
    expect(systemUser.SYSTEM_USER_NAME_TAKEN).toBe('This server already has a system user of that name. Choose another name.')
    expect(systemUser.SYSTEM_USER_GONE).toBe('This system user no longer exists. Reload the page.')
    expect(systemUser.SYSTEM_USER_SAVE_UNAVAILABLE).toBe('Could not save the system user. Try again in a moment.')
    expect(systemUser.SYSTEM_USER_DELETE_UNAVAILABLE).toBe('Could not delete the system user. Try again in a moment.')
  })

  it('are the ones of the form rules', () => {
    expect(URL_MESSAGE).toBe('Enter an http, https, ftp, ftps or sftp address with no user name or password in it.')
    expect(SECRET_MISSING).toBe('Enter the secret.')
    expect(CREDENTIAL_SECRET_MULTILINE).toBe('This field takes one line: the text you pasted has several.')
    expect(DATABASE_NAME_REQUIRED).toBe('Enter the database name.')
    expect(DATABASE_NAME_NUL).toBe('The name cannot contain a NUL character.')
    expect(HOST_KEY_MESSAGE).toBe('Paste one public key line: its type and its base64, as in ssh_host_ed25519_key.pub.')
  })

  it('are the ones under the fields of a client', () => {
    const hints = Object.fromEntries(
      CLIENT_FIELD_GROUPS.flatMap((group) => group.fields.map((field) => [field.name, field.hint]))
    )

    expect(hints).toMatchObject({
      tradingName: 'The name the client trades under, when it is not the legal name.',
      province: 'An Italian client writes the two-letter code.',
      contactName: 'The person to talk to.',
      billingEmail: 'Where invoices go.',
      billingAddressLine: 'Only when it differs from the address.'
    })
  })
})
