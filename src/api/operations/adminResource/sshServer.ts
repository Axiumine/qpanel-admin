import { graphql } from '@gql/adminResource'

/**
 * A server with everything its page shows: where it is, how it is reached over SSH (the knock and the hosts passed through) and who
 * logs in there. Never a stored secret: a user and a key answer only the ids that `revealSecret` takes.
 */
export const SshServerDocument = graphql(`
  query SshServer($id: ID!) {
    server(id: $id) {
      id
      idDatacenter
      datacenterName
      name
      notes
      publicIpv4
      publicIpv6
      publicReverseDns {
        address
        name
      }
      privateIpv4
      privateIpv6
      floatingIps
      model
      cpuKind
      cpuModel
      cpuCount
      cpuCores
      cpuThreads
      ramGb
      disks {
        sizeGb
        technology
        model
        nvmeGen
        sataSpeedMbps
      }
      raidGroups {
        kind
        level
        disks {
          sizeGb
          technology
          model
          nvmeGen
          sataSpeedMbps
        }
      }
      networkCards {
        ports
        speedMbps
        model
      }
      gpus {
        idGpu
        name
        quantity
      }
      monthlyPriceCents
      monthlyPriceCurrency
      renewalMonths
      nextRenewalOn
      isoImage {
        id
        name
        imageDataUrl
      }
      sshEndpoint {
        host
        port
        knockSequence {
          port
          protocol
        }
        knockCloseSequence {
          port
          protocol
        }
        knockDelayMs
        knockOpenSeconds
        idJumpUser
        jumps {
          idServer
          serverName
          idUser
          username
          host
          port
          keyLocations
          knockSequence {
            port
            protocol
          }
          knockCloseSequence {
            port
            protocol
          }
          knockDelayMs
        }
      }
      sshAddresses {
        id
        label
        host
        port
      }
      sshHostKeys {
        id
        publicKey
        keyType
        fingerprint
      }
      systemUsers {
        id
        username
        shell
        notes
        passwordSecretId
      }
      sshUsers {
        id
        username
        logins {
          id
          methods
          passwordSecretId
          otpSecretId
          notes
        }
        keys {
          id
          kind
          label
          publicKey
          certificate
          location
          privateKeySecretId
          passphraseSecretId
          pinSecretId
        }
        identities {
          id
          kind
          label
          location
        }
      }
    }
  }
`)
