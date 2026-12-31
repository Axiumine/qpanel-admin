import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { GPU_OPTIONS_UNAVAILABLE } from '@/gpus/messages'
import { ISO_IMAGE_OPTIONS_UNAVAILABLE } from '@/isoImages/messages'
import { dayOf } from '@/lib/format'
import { SERVER_GONE, SERVERS_LOAD_UNAVAILABLE } from '@/servers/messages'

import { callsOf, waitForCalls } from '../helpers/calls'
import { datacenterDetail } from '../helpers/datacenters'
import { fill, press } from '../helpers/forms'
import type { GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { renderRoute } from '../helpers/render'
import { gpuModel, gpusPage, isoImage, isoImagesPage, serverHardware, serverRow, serversPage } from '../helpers/servers'
import { sshJumpUsers, sshServer } from '../helpers/ssh'

const SAVED = {
  cpuCount: 8,
  ramGb: 32,
  disks: [
    { sizeGb: 512, technology: 'NVME' },
    { sizeGb: 4000, technology: 'HDD' }
  ],
  raidGroups: [],
  gpus: [
    { idGpu: 'gpu-2', name: 'model-2', quantity: 2 },
    { idGpu: 'gpu-1', name: 'model-1', quantity: 1 }
  ],
  monthlyPriceCents: 4950,
  monthlyPriceCurrency: 'EUR',
  renewalMonths: 12,
  isoImage: { id: 'iso-2', name: 'image-2' }
}

/** The page of `dc-1` with one server. */
const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({
    Datacenter: datacenterDetail(1),
    Servers: serversPage([serverRow(1)]),
    IsoImageOptions: isoImagesPage(),
    Gpus: gpusPage(),
    ServerHardware: serverHardware(1, SAVED),
    UpdateServer: { data: { updateServer: { id: 'srv-1' } } },
    CreateServer: { data: { createServer: { id: 'srv-2' } } },
    ...replies
  })
  await renderRoute('/datacenters/dc-1')
  await screen.findByRole('table', { name: 'Servers' })

  return stub
}

const edit = async () => {
  press('Edit server server-1')
  await screen.findByLabelText('Server name')
}

const options = (label: string) =>
  within(screen.getByLabelText(label))
    .getAllByRole('option')
    .map((option) => option.textContent)

describe('the hardware in the form of a server', () => {
  it('offers the technologies, the periods and the ISO images', async () => {
    await open()
    press('Add server')
    press('Add disk')

    await waitFor(() => {
      expect(options('ISO image')).toEqual(['None', 'image-1', 'image-2'])
    })
    expect(screen.getByLabelText('ISO image')).toHaveAccessibleDescription('The list is kept in Settings.')
    expect(options('Disk 1 technology')).toEqual(['HDD', 'SATA', 'NVMe'])
    expect(screen.getByLabelText('Disk 1 technology')).toHaveValue('NVME')
    expect(screen.getByLabelText('Disk 1 size (GB)')).toHaveValue('')
    expect(options('Renewed')).toEqual([
      'Not set',
      'Every month',
      'Every 2 months',
      'Every 4 months',
      'Every 6 months',
      'Every 12 months',
      'Every 24 months',
      'Every 36 months',
      'Every 48 months'
    ])
  })

  it('sends what was typed, the disks left after one was removed', async () => {
    const stub = await open()
    press('Add server')
    await waitFor(() => {
      expect(options('ISO image')).toHaveLength(3)
    })

    fill('Server name', 'db-1')
    fill('CPU type', 'VIRTUAL')
    fill('vCPUs', '4')
    fill('RAM (GB)', '16')
    press('Add disk')
    expect(screen.getByLabelText('Disk 1 size (GB)')).toHaveFocus()
    press('Add disk')
    expect(screen.getByLabelText('Disk 2 size (GB)')).toHaveFocus()
    fill('Disk 1 size (GB)', '100')
    fill('Disk 2 size (GB)', '200')
    fill('Disk 2 technology', 'SATA')
    press('Remove disk 1')
    fill('Monthly price', '12.50')
    // Euro is what the form starts on.
    expect(screen.getByLabelText('Price currency')).toHaveValue('EUR')
    expect(options('Price currency')).toEqual(['EUR', 'USD', 'GBP', 'CHF'])
    fill('Price currency', 'USD')
    fill('Renewed', '6')
    fill('ISO image', 'iso-1')
    press('Save new server')

    await waitForCalls(stub.calls, 'CreateServer', 1)
    expect(callsOf(stub.calls, 'CreateServer')[0]?.variables).toStrictEqual({
      input: {
        idDatacenter: 'dc-1',
        name: 'db-1',
        notes: null,
        publicIpv4: [],
        publicIpv6: [],
        privateIpv4: [],
        privateIpv6: [],
        floatingIps: [],
        publicReverseDns: [],
        model: null,
        cpuKind: 'VIRTUAL',
        cpuModel: null,
        cpuCount: 4,
        cpuCores: null,
        cpuThreads: null,
        networkCards: [],
        ramGb: 16,
        disks: [{ sizeGb: 200, technology: 'SATA', model: null, nvmeGen: null, sataSpeedMbps: null }],
        raidGroups: [],
        gpus: [],
        monthlyPriceCents: 1250,
        monthlyPriceCurrency: 'USD',
        renewalMonths: 6,
        idIsoImage: 'iso-1',
        createdOn: null
      }
    })
  })

  it('starts on what is saved, and sends it again', async () => {
    const stub = await open()
    await edit()

    expect(callsOf(stub.calls, 'ServerHardware')[0]?.variables).toStrictEqual({ id: 'srv-1' })
    expect(screen.getByLabelText('vCPUs')).toHaveValue('8')
    expect(screen.getByLabelText('RAM (GB)')).toHaveValue('32')
    expect(screen.getByLabelText('Disk 1 size (GB)')).toHaveValue('512')
    expect(screen.getByLabelText('Disk 2 technology')).toHaveValue('HDD')
    expect(screen.getByLabelText('Monthly price')).toHaveValue('49.50')
    expect(screen.getByLabelText('Price currency')).toHaveValue('EUR')
    expect(screen.getByLabelText('Renewed')).toHaveValue('12')
    expect(screen.getByLabelText('ISO image')).toHaveValue('iso-2')
    // The image of the server is in the list that was read, so it is offered once.
    await waitFor(() => {
      expect(options('ISO image')).toEqual(['None', 'image-1', 'image-2'])
    })

    press('Save server')

    await waitForCalls(stub.calls, 'UpdateServer', 1)
    expect(callsOf(stub.calls, 'UpdateServer')[0]?.variables).toMatchObject({
      input: {
        cpuCount: 8,
        monthlyPriceCents: 4950,
        monthlyPriceCurrency: 'EUR',
        renewalMonths: 12,
        idIsoImage: 'iso-2',
        disks: SAVED.disks
      }
    })
  })

  it('keeps the image of the server when the list does not reach it, or is not read', async () => {
    await open({ IsoImageOptions: isoImagesPage([isoImage(1)]) })
    await edit()

    await waitFor(() => {
      expect(options('ISO image')).toEqual(['None', 'image-2', 'image-1'])
    })
    expect(screen.getByLabelText('ISO image')).toHaveValue('iso-2')
  })

  it('offers no image but None for a new server until the list is read', async () => {
    await open({ IsoImageOptions: { pending: true } })

    press('Add server')

    expect(options('ISO image')).toEqual(['None'])
  })

  it('asks for the ISO images again each time a form is opened', async () => {
    const stub = await open()
    press('Add server')
    await waitFor(() => {
      expect(options('ISO image')).toHaveLength(3)
    })

    press('Cancel server form')
    press('Add server')

    await waitForCalls(stub.calls, 'IsoImageOptions', 2)
  })

  it('reads the hardware of a server again each time its form is opened', async () => {
    const stub = await open()
    await edit()

    press('Cancel server form')
    await edit()

    await waitForCalls(stub.calls, 'ServerHardware', 2)
  })

  it('says beside the disk whose size is refused why, and sends nothing', async () => {
    const stub = await open()
    press('Add server')
    fill('Server name', 'db-1')
    fill('CPU type', 'VIRTUAL')
    press('Add disk')
    press('Add disk')
    fill('Disk 1 size (GB)', '100')
    fill('Disk 2 size (GB)', 'many')

    press('Save new server')

    await waitFor(() => {
      expect(screen.getByLabelText('Disk 2 size (GB)')).toHaveAccessibleDescription('Enter a whole number, 1 or more.')
    })
    expect(screen.getByLabelText('Disk 1 size (GB)')).toBeValid()
    expect(callsOf(stub.calls, 'CreateServer')).toHaveLength(0)
  })

  it('goes to the technology of a saved disk that the form does not know, and sends nothing', async () => {
    const stub = await open({ ServerHardware: serverHardware(1, { disks: [{ sizeGb: 512, technology: 'TAPE' }] }) })
    await edit()

    press('Save server')

    // The refusal is of the technology alone: the size beside it has nothing to say.
    await waitFor(() => {
      expect(screen.getByLabelText('Disk 1 technology')).toHaveFocus()
    })
    expect(screen.getByLabelText('Disk 1 size (GB)')).toBeValid()
    expect(callsOf(stub.calls, 'UpdateServer')).toHaveLength(0)
  })

  it('says the images could not be read', async () => {
    await open({ IsoImageOptions: refusedWithCode('INTERNAL', 'a message of the service') })
    await edit()

    expect(await screen.findByRole('alert')).toHaveTextContent(ISO_IMAGE_OPTIONS_UNAVAILABLE)
    // Under the picker too, which is where the admin looks for what is missing from it.
    expect(screen.getByLabelText('ISO image')).toHaveAccessibleDescription(ISO_IMAGE_OPTIONS_UNAVAILABLE)
    expect(screen.getByLabelText('ISO image')).toBeValid()
    expect(screen.getByLabelText('ISO image')).toHaveValue('iso-2')
  })

  it('takes no more than 64 disks', async () => {
    const disks = Array.from({ length: 63 }, () => ({ sizeGb: 1, technology: 'HDD' }))
    await open({ ServerHardware: serverHardware(1, { disks }) })
    await edit()

    press('Add disk')

    expect(screen.queryByRole('button', { name: 'Add disk' })).not.toBeInTheDocument()
  })

  it('says it is loading the server, and can be left meanwhile', async () => {
    await open({ ServerHardware: { pending: true } })

    press('Edit server server-1')

    expect(screen.getByText('Loading the server…')).toBeInTheDocument()
    press('Cancel server form')
    expect(screen.queryByText('Loading the server…')).not.toBeInTheDocument()
  })

  it.each([
    ['NOT_FOUND', SERVER_GONE],
    ['INTERNAL', SERVERS_LOAD_UNAVAILABLE]
  ])('offers no form for a server that could not be read (%s)', async (code, sentence) => {
    await open({ ServerHardware: refusedWithCode(code, 'a message of the service') })

    press('Edit server server-1')

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByLabelText('Server name')).not.toBeInTheDocument()
  })
})

describe('the RAID groups in the form of a server', () => {
  const nvme = { sizeGb: 512, technology: 'NVME' }
  const hdd = { sizeGb: 4000, technology: 'HDD' }
  const groups = [
    { kind: 'SOFTWARE', level: 'RAID1', disks: [nvme, nvme] },
    { kind: 'HARDWARE', level: 'RAID5', disks: [hdd, hdd, hdd] }
  ]

  it('adds a mirror of two disks, and sends several groups as typed', async () => {
    const stub = await open()
    press('Add server')
    fill('Server name', 'db-1')
    fill('CPU type', 'VIRTUAL')

    press('Add RAID group')

    expect(options('Group 1 type')).toEqual(['Hardware', 'Software'])
    expect(screen.getByLabelText('Group 1 level')).toHaveValue('RAID1')
    expect(options('Group 1 level')).toEqual(['RAID 0', 'RAID 1', 'RAID 5', 'RAID 6', 'RAID 10', 'RAID 50', 'RAID 60'])

    fill('Group 1 type', 'SOFTWARE')
    fill('Group 1 disk 1 size (GB)', '512')
    fill('Group 1 disk 2 size (GB)', '512')
    press('Add RAID group')
    fill('Group 2 level', 'RAID5')
    press('Add disk to group 2')
    for (const number of [1, 2, 3]) {
      fill(`Group 2 disk ${String(number)} size (GB)`, '4000')
      fill(`Group 2 disk ${String(number)} technology`, 'HDD')
    }
    press('Save new server')

    await waitForCalls(stub.calls, 'CreateServer', 1)
    expect(callsOf(stub.calls, 'CreateServer')[0]?.variables).toMatchObject({ input: { disks: [], raidGroups: groups } })
  })

  it('keeps the disks of the group that is left when one before it is removed', async () => {
    const stub = await open({ ServerHardware: serverHardware(1, { raidGroups: groups }) })
    await edit()

    expect(screen.getByLabelText('Group 1 disk 2 size (GB)')).toHaveValue('512')
    press('Remove RAID group 1')

    expect(screen.getByLabelText('Group 1 level')).toHaveValue('RAID5')
    expect(screen.getByLabelText('Group 1 disk 3 size (GB)')).toHaveValue('4000')
    press('Save server')

    await waitForCalls(stub.calls, 'UpdateServer', 1)
    expect(callsOf(stub.calls, 'UpdateServer')[0]?.variables).toMatchObject({ input: { raidGroups: [groups[1]] } })
  })

  it('says on the level that the group has too few disks, and sends nothing', async () => {
    const stub = await open({ ServerHardware: serverHardware(1, { raidGroups: groups }) })
    await edit()

    press('Remove disk 3 of group 2')
    press('Save server')

    await waitFor(() => {
      expect(screen.getByLabelText('Group 2 level')).toHaveAccessibleDescription('RAID 5 takes at least 3 disks.')
    })
    expect(callsOf(stub.calls, 'UpdateServer')).toHaveLength(0)
  })

  it('starts a new group with two disks of no size, and says so on each disk, not on the level', async () => {
    const stub = await open()
    press('Add server')
    fill('Server name', 'db-1')
    fill('CPU type', 'VIRTUAL')

    press('Add RAID group')

    expect(screen.getByLabelText('Group 1 disk 1 size (GB)')).toHaveValue('')
    expect(screen.getByLabelText('Group 1 disk 2 size (GB)')).toHaveValue('')
    press('Save new server')

    await waitFor(() => {
      expect(screen.getByLabelText('Group 1 disk 2 size (GB)')).toHaveAccessibleDescription('Enter a whole number, 1 or more.')
    })
    expect(screen.getByLabelText('Group 1 disk 1 size (GB)')).toHaveAccessibleDescription('Enter a whole number, 1 or more.')
    expect(screen.getByLabelText('Group 1 level')).toBeValid()
    expect(callsOf(stub.calls, 'CreateServer')).toHaveLength(0)
  })

  it('takes no more than 64 disks among the groups', async () => {
    const disks = Array.from({ length: 63 }, () => ({ sizeGb: 1, technology: 'HDD' }))
    await open({ ServerHardware: serverHardware(1, { raidGroups: [{ kind: 'HARDWARE', level: 'RAID0', disks }] }) })
    await edit()

    // One more disk fits, a group of two does not.
    expect(screen.queryByRole('button', { name: 'Add RAID group' })).not.toBeInTheDocument()
    press('Add disk to group 1')

    expect(screen.queryByRole('button', { name: 'Add disk to group 1' })).not.toBeInTheDocument()
  })

  it('offers a new group while its two disks still fit', async () => {
    const disks = Array.from({ length: 62 }, () => ({ sizeGb: 1, technology: 'HDD' }))
    await open({ ServerHardware: serverHardware(1, { raidGroups: [{ kind: 'HARDWARE', level: 'RAID0', disks }] }) })
    await edit()

    press('Add RAID group')

    expect(screen.getByLabelText('Group 2 disk 2 size (GB)')).toBeInTheDocument()
  })

  it('takes no more than 16 groups', async () => {
    const raidGroups = Array.from({ length: 15 }, () => ({ kind: 'SOFTWARE', level: 'RAID1', disks: [nvme, nvme] }))
    await open({ ServerHardware: serverHardware(1, { raidGroups }) })
    await edit()

    press('Add RAID group')

    expect(screen.queryByRole('button', { name: 'Add RAID group' })).not.toBeInTheDocument()
  })
})

describe('the CPU, the disks and the network cards in the form of a server', () => {
  const sent = async (calls: Parameters<typeof callsOf>[0]) => {
    await waitForCalls(calls, 'CreateServer', 1)

    return (callsOf(calls, 'CreateServer')[0]?.variables as { input: Record<string, unknown> }).input
  }
  const add = async () => {
    const stub = await open()
    press('Add server')
    fill('Server name', 'db-1')

    return stub
  }

  it('asks for the kind of CPU, and sends nothing without one', async () => {
    const stub = await add()

    expect(options('CPU type')).toEqual(['Choose a type', 'Virtual', 'Physical'])
    expect(screen.queryByLabelText('vCPUs')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('CPU sockets')).not.toBeInTheDocument()
    press('Save new server')

    await waitFor(() => {
      expect(screen.getByLabelText('CPU type')).toHaveAccessibleDescription('Choose virtual or physical.')
    })
    expect(callsOf(stub.calls, 'CreateServer')).toHaveLength(0)
  })

  it('asks a physical CPU for its sockets, cores and threads, and sends them with the models', async () => {
    const stub = await add()
    fill('CPU type', 'PHYSICAL')
    press('Save new server')

    await waitFor(() => {
      expect(screen.getByLabelText('CPU sockets')).toHaveAccessibleDescription('Enter the number of CPU sockets.')
    })
    expect(screen.getByLabelText('Cores per CPU')).toHaveAccessibleDescription('Enter the cores of each CPU.')
    expect(screen.getByLabelText('Threads per CPU')).toHaveAccessibleDescription('Enter the threads of each CPU.')

    fill('Server model', ' PowerEdge R640 ')
    fill('CPU model', 'EPYC 7302')
    fill('CPU sockets', '2')
    fill('Cores per CPU', '16')
    fill('Threads per CPU', '32')
    press('Save new server')

    expect(await sent(stub.calls)).toMatchObject({
      model: 'PowerEdge R640',
      cpuKind: 'PHYSICAL',
      cpuModel: 'EPYC 7302',
      cpuCount: 2,
      cpuCores: 16,
      cpuThreads: 32
    })
  })

  it('offers a generation on an NVMe disk, a speed on a SATA one and a model on each', async () => {
    const stub = await add()
    fill('CPU type', 'VIRTUAL')
    press('Add disk')
    press('Add disk')
    fill('Disk 1 size (GB)', '960')
    fill('Disk 1 PCIe Gen', '4')
    fill('Disk 1 model', 'PM9A3')
    fill('Disk 2 size (GB)', '480')
    fill('Disk 2 technology', 'SATA')
    expect(screen.queryByLabelText('Disk 2 PCIe Gen')).not.toBeInTheDocument()
    expect(options('Disk 2 SATA speed')).toEqual(['Not set', '1.5 Gbit/s', '3 Gbit/s', '6 Gbit/s'])
    fill('Disk 2 SATA speed', '6000')
    press('Save new server')

    expect((await sent(stub.calls))['disks']).toEqual([
      { sizeGb: 960, technology: 'NVME', model: 'PM9A3', nvmeGen: 4, sataSpeedMbps: null },
      { sizeGb: 480, technology: 'SATA', model: null, nvmeGen: null, sataSpeedMbps: 6000 }
    ])
  })

  it('adds network cards, each with its ports, their speed and a model, and removes them', async () => {
    const stub = await add()
    fill('CPU type', 'VIRTUAL')
    press('Add network card')
    press('Add network card')
    expect(options('Network card 1 port speed')[0]).toBe('100 Mbit/s')
    expect(screen.getByLabelText('Network card 1 port speed')).toHaveValue('1000')
    fill('Network card 2 ports', '2')
    fill('Network card 2 port speed', '25000')
    fill('Network card 2 model', 'ConnectX-5')
    press('Remove network card 1')
    press('Save new server')

    expect((await sent(stub.calls))['networkCards']).toEqual([{ ports: 2, speedMbps: 25_000, model: 'ConnectX-5' }])
  })

  it('takes 16 network cards at most, of 1 to 128 ports each', async () => {
    const card = { ports: 1, speedMbps: 1000, model: null }
    await open({ ServerHardware: serverHardware(1, { networkCards: Array.from({ length: 16 }, () => card) }) })
    await edit()

    expect(screen.queryByRole('button', { name: 'Add network card' })).not.toBeInTheDocument()
    fill('Network card 1 ports', '129')
    press('Save server')

    await waitFor(() => {
      expect(screen.getByLabelText('Network card 1 ports')).toHaveAccessibleDescription('Enter a whole number from 1 to 128.')
    })
  })
})

describe('the GPUs in the form of a server', () => {
  it('adds a row of one GPU for each press, and sends the rows left', async () => {
    const stub = await open()
    press('Add server')
    fill('Server name', 'db-1')
    fill('CPU type', 'VIRTUAL')

    press('Add GPU')
    expect(screen.getByLabelText('GPU 1 model')).toHaveFocus()
    expect(screen.getByLabelText('GPU 1 quantity')).toHaveValue('1')
    await waitFor(() => {
      expect(options('GPU 1 model')).toEqual(['Choose a model', 'model-1', 'model-2'])
    })
    press('Add GPU')
    fill('GPU 1 model', 'gpu-1')
    fill('GPU 2 model', 'gpu-2')
    fill('GPU 2 quantity', '4')
    press('Remove GPU 1')
    press('Save new server')

    await waitForCalls(stub.calls, 'CreateServer', 1)
    expect(callsOf(stub.calls, 'CreateServer')[0]?.variables).toMatchObject({
      input: { gpus: [{ idGpu: 'gpu-2', quantity: 4 }] }
    })
  })

  it('says each refusal of a row on its own field, and nothing on the others, and sends nothing', async () => {
    const stub = await open()
    press('Add server')
    fill('Server name', 'db-1')
    fill('CPU type', 'VIRTUAL')
    press('Add GPU')
    await waitFor(() => {
      expect(options('GPU 1 model')).toHaveLength(3)
    })
    press('Add GPU')
    press('Add GPU')

    // The first row is complete, the second has a wrong quantity alone, the third a missing model alone.
    fill('GPU 1 model', 'gpu-1')
    fill('GPU 2 model', 'gpu-2')
    fill('GPU 2 quantity', '0')
    press('Save new server')

    await waitFor(() => {
      expect(screen.getByLabelText('GPU 2 quantity')).toHaveAccessibleDescription('Enter a whole number from 1 to 64.')
    })
    expect(screen.getByLabelText('GPU 3 model')).toHaveAccessibleDescription('Choose a GPU model.')
    for (const label of ['GPU 1 model', 'GPU 1 quantity', 'GPU 2 model', 'GPU 3 quantity'])
      expect(screen.getByLabelText(label)).toBeValid()
    expect(callsOf(stub.calls, 'CreateServer')).toHaveLength(0)
  })

  it('starts on what is saved, and sends it again', async () => {
    const stub = await open()
    await edit()

    expect(screen.getByLabelText('GPU 1 model')).toHaveValue('gpu-2')
    expect(screen.getByLabelText('GPU 1 quantity')).toHaveValue('2')
    expect(screen.getByLabelText('GPU 2 model')).toHaveValue('gpu-1')
    // The models of the server are in the list that was read, so each is offered once.
    await waitFor(() => {
      expect(options('GPU 1 model')).toEqual(['Choose a model', 'model-1', 'model-2'])
    })
    press('Save server')

    await waitForCalls(stub.calls, 'UpdateServer', 1)
    expect(callsOf(stub.calls, 'UpdateServer')[0]?.variables).toMatchObject({
      input: {
        gpus: [
          { idGpu: 'gpu-2', quantity: 2 },
          { idGpu: 'gpu-1', quantity: 1 }
        ]
      }
    })
  })

  it('offers no model but the choice to make until the list is read', async () => {
    await open({ Gpus: { pending: true } })
    press('Add server')
    press('Add GPU')

    expect(options('GPU 1 model')).toEqual(['Choose a model'])
  })

  it('asks for the models again each time a form is opened', async () => {
    const stub = await open()
    press('Add server')
    press('Add GPU')
    await waitFor(() => {
      expect(options('GPU 1 model')).toHaveLength(3)
    })

    press('Cancel server form')
    press('Add server')

    await waitForCalls(stub.calls, 'Gpus', 2)
  })

  it('keeps the models of the server when the list does not reach them', async () => {
    await open({ Gpus: gpusPage([gpuModel(1)]) })
    await edit()

    await waitFor(() => {
      expect(options('GPU 1 model')).toEqual(['Choose a model', 'model-2', 'model-1'])
    })
    expect(screen.getByLabelText('GPU 1 model')).toHaveValue('gpu-2')
  })

  it('says the models could not be read', async () => {
    await open({ Gpus: refusedWithCode('INTERNAL', 'a message of the service') })
    await edit()

    expect(await screen.findByRole('alert')).toHaveTextContent(GPU_OPTIONS_UNAVAILABLE)
    expect(screen.getByLabelText('GPU 1 model')).toHaveValue('gpu-2')
  })

  it('says beside the row why it is refused, and sends nothing', async () => {
    const stub = await open()
    press('Add server')
    fill('Server name', 'db-1')
    fill('CPU type', 'VIRTUAL')
    press('Add GPU')
    fill('GPU 1 quantity', '0')

    press('Save new server')

    await waitFor(() => {
      expect(screen.getByLabelText('GPU 1 model')).toHaveAccessibleDescription('Choose a GPU model.')
    })
    expect(screen.getByLabelText('GPU 1 quantity')).toHaveAccessibleDescription('Enter a whole number from 1 to 64.')
    expect(callsOf(stub.calls, 'CreateServer')).toHaveLength(0)
  })

  it('takes no more than 16 models', async () => {
    const gpus = Array.from({ length: 15 }, (_, index) => ({
      idGpu: `gpu-${String(index)}`,
      name: `model-${String(index)}`,
      quantity: 1
    }))
    await open({ ServerHardware: serverHardware(1, { gpus }) })
    await edit()

    press('Add GPU')

    expect(screen.queryByRole('button', { name: 'Add GPU' })).not.toBeInTheDocument()
  })
})

describe('the server info of a server page', () => {
  const page = async (overrides: Record<string, unknown>) => {
    stubGraphQL({ SshServer: sshServer(overrides), SshJumpUsers: sshJumpUsers() })
    await renderRoute('/servers/srv-1')
    await screen.findByRole('heading', { level: 1, name: 'server-1' })
  }
  const card = () => screen.getByRole('region', { name: 'Server info' })
  const lines = () => [...card().querySelectorAll('dt')].map((term) => [term.textContent, term.nextSibling?.textContent])

  it('puts an icon before the CPUs, the RAM, the disks, each RAID group, the GPUs and the monthly price alone', async () => {
    const disk = { sizeGb: 512, technology: 'NVME' }
    await page({ ...SAVED, raidGroups: [{ kind: 'HARDWARE', level: 'RAID1', disks: [disk, disk] }] })

    const withIcon = [...card().querySelectorAll('dt')].filter((term) => term.querySelector('svg') !== null)
    expect(withIcon.map((term) => term.textContent)).toEqual(['CPUs', 'RAM', 'Disks', 'RAID group 1', 'GPUs', 'Monthly price'])
  })

  it('writes what is known, with the picture of the ISO image', async () => {
    const isoImage = { id: 'iso-2', name: 'Debian 13', imageDataUrl: 'data:image/png;base64,AA==' }
    await page({ ...SAVED, nextRenewalOn: '2026-12-31', isoImage })

    expect(lines()).toEqual([
      ['CPUs', '8'],
      ['RAM', '32 GB'],
      ['Disks', '512 GB NVMe, 4,000 GB HDD'],
      ['GPUs', 'model-2 × 2, model-1'],
      ['Monthly price', '€49.50'],
      ['Renewal', 'Every 12 months'],
      ['Next renewal', dayOf('2026-12-31')],
      ['ISO image', 'Debian 13']
    ])
    expect(card().querySelector('img')).toHaveAttribute('src', 'data:image/png;base64,AA==')
  })

  it('puts the machine in a row of its own, apart from the rest', async () => {
    await page(SAVED)

    const [machine, rest] = [...card().querySelectorAll('dl')]
    expect(machine).toHaveClass('flex', 'flex-wrap')
    expect([...(machine?.querySelectorAll('dt') ?? [])].map((term) => term.textContent)).toEqual([
      'CPUs',
      'RAM',
      'Disks',
      'GPUs'
    ])
    expect(rest).toHaveClass('grid')
    expect(rest?.querySelector('dt')?.textContent).toBe('Monthly price')
  })

  it('writes a line for each RAID group', async () => {
    const nvme = { sizeGb: 512, technology: 'NVME' }
    await page({ raidGroups: [{ kind: 'HARDWARE', level: 'RAID10', disks: [nvme, nvme, nvme, nvme] }] })

    expect(lines()).toEqual([['RAID group 1', 'Hardware RAID 10: 512 GB NVMe, 512 GB NVMe, 512 GB NVMe, 512 GB NVMe']])
  })

  it('writes the models, the physical CPUs, the disks and the network cards', async () => {
    await page({
      model: 'PowerEdge R640',
      cpuKind: 'PHYSICAL',
      cpuModel: 'EPYC 7302',
      cpuCount: 2,
      cpuCores: 16,
      cpuThreads: 32,
      disks: [
        { sizeGb: 960, technology: 'NVME', nvmeGen: 4, model: 'PM9A3' },
        { sizeGb: 480, technology: 'SATA', sataSpeedMbps: 6000 }
      ],
      networkCards: [{ ports: 2, speedMbps: 25_000, model: 'ConnectX-5' }]
    })

    expect(lines()).toEqual([
      ['Model', 'PowerEdge R640'],
      ['CPUs', 'Physical: 2 × EPYC 7302, 16 cores and 32 threads each'],
      ['Disks', '960 GB NVMe Gen 4 (PM9A3), 480 GB SATA 6 Gbit/s'],
      ['Network card 1', '2 × 25 Gbit/s (ConnectX-5)']
    ])
    expect(screen.getByText('Network card 1').querySelector('svg')).not.toBeNull()
  })

  it('writes an ISO image with no picture, alone', async () => {
    await page({ isoImage: { id: 'iso-2', name: 'Debian 13', imageDataUrl: null } })

    expect(lines()).toEqual([['ISO image', 'Debian 13']])
    expect(card().querySelector('img')).toBeNull()
    // No empty row for a machine of which nothing is known.
    expect(card().querySelectorAll('dl')).toHaveLength(1)
  })

  it('writes no ISO image for a server with none', async () => {
    await page({ cpuCount: 2 })

    expect(lines()).toEqual([['CPUs', '2']])
    expect(card().querySelectorAll('dl')).toHaveLength(1)
  })

  it('shows no card when nothing is known', async () => {
    await page({})

    expect(screen.queryByRole('region', { name: 'Server info' })).not.toBeInTheDocument()
  })
})
