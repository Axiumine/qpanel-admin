/* eslint-disable */
import * as types from './graphql';
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "\n  mutation AddClientNote($idClient: ID!, $body: String!) {\n    addClientNote(idClient: $idClient, body: $body) {\n      id\n    }\n  }\n": typeof types.AddClientNoteDocument,
    "\n  mutation AddSshHostKey($idServer: ID!, $publicKey: String!) {\n    addSshHostKey(idServer: $idServer, publicKey: $publicKey) {\n      id\n    }\n  }\n": typeof types.AddSshHostKeyDocument,
    "\n  query AppDatabaseUserConnection($id: ID!) {\n    appDatabaseUser(id: $id) {\n      id\n      username\n      authDatabase\n      hostPattern\n      roles\n      secretId\n      appDatabase {\n        name\n        instance {\n          engine\n          topology\n          replicaSetName\n          tls\n          srvHost\n          params\n          nodes {\n            host\n            port\n            position\n            nodeRole\n          }\n        }\n      }\n    }\n  }\n": typeof types.AppDatabaseUserConnectionDocument,
    "\n  mutation ArchiveClient($id: ID!) {\n    archiveClient(id: $id) {\n      id\n      archivedAt\n    }\n  }\n": typeof types.ArchiveClientDocument,
    "\n  query AuditActions {\n    auditActions\n  }\n": typeof types.AuditActionsDocument,
    "\n  query AuditEvents($filter: AuditEventFilter, $sort: [AuditEventSort!], $limit: Int, $offset: Int) {\n    auditEvents(filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        occurredAt\n        action\n        entityType\n        entityId\n        ip\n        userAgent\n        detail\n      }\n    }\n  }\n": typeof types.AuditEventsDocument,
    "\n  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {\n    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {\n      endedSessions\n      signedOut\n    }\n  }\n": typeof types.ChangePasswordDocument,
    "\n  query Client($id: ID!) {\n    client(id: $id) {\n      id\n      legalName\n      tradingName\n      vatNumber\n      taxCode\n      addressLine\n      postalCode\n      city\n      province\n      countryCode\n      email\n      phone\n      pec\n      sdiCode\n      billingEmail\n      billingAddressLine\n      billingPostalCode\n      billingCity\n      billingProvince\n      billingCountryCode\n      iban\n      contactName\n      contactPhone\n      contactEmail\n      archivedAt\n      createdAt\n      updatedAt\n      notes {\n        id\n        body\n        createdAt\n        updatedAt\n      }\n      domains {\n        id\n        kind\n        name\n        unicodeName\n        expiresOn\n        daysToExpiry\n      }\n    }\n  }\n": typeof types.ClientDocument,
    "\n  query ClientExport(\n    $search: String\n    $filter: ClientFilter\n    $sort: [ClientSort!]\n    $limit: Int\n    $offset: Int\n    $includeArchived: Boolean\n  ) {\n    clients(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset, includeArchived: $includeArchived) {\n      total\n      items {\n        id\n        legalName\n        tradingName\n        vatNumber\n        taxCode\n        addressLine\n        postalCode\n        city\n        province\n        countryCode\n        email\n        phone\n        pec\n        sdiCode\n        billingEmail\n        billingAddressLine\n        billingPostalCode\n        billingCity\n        billingProvince\n        billingCountryCode\n        iban\n        contactName\n        contactPhone\n        contactEmail\n        archivedAt\n        createdAt\n      }\n    }\n  }\n": typeof types.ClientExportDocument,
    "\n  query ClientHeading($id: ID!) {\n    client(id: $id) {\n      id\n      legalName\n    }\n  }\n": typeof types.ClientHeadingDocument,
    "\n  query ClientOptions($includeArchived: Boolean, $search: String) {\n    clients(limit: 100, sort: [{ field: LEGAL_NAME, direction: ASC }], includeArchived: $includeArchived, search: $search) {\n      total\n      items {\n        id\n        legalName\n      }\n    }\n  }\n": typeof types.ClientOptionsDocument,
    "\n  query ClientStatistics($id: ID!) {\n    clientStats(id: $id) {\n      domains\n      subdomains\n      services\n      notes\n      yearlyCents\n      oneOffCents\n      nextExpiry {\n        domainId\n        domainName\n        expiresOn\n        daysToExpiry\n      }\n      appDatabases {\n        engine\n        environment\n        databases\n        users\n      }\n    }\n  }\n": typeof types.ClientStatisticsDocument,
    "\n  query Clients(\n    $search: String\n    $filter: ClientFilter\n    $sort: [ClientSort!]\n    $limit: Int\n    $offset: Int\n    $includeArchived: Boolean\n  ) {\n    clients(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset, includeArchived: $includeArchived) {\n      total\n      items {\n        id\n        legalName\n        tradingName\n        city\n        email\n        archivedAt\n        createdAt\n      }\n    }\n  }\n": typeof types.ClientsDocument,
    "\n  mutation ConfirmPassword($password: String!) {\n    confirmPassword(password: $password)\n  }\n": typeof types.ConfirmPasswordDocument,
    "\n  mutation CreateAppDatabase($input: AppDatabaseInput!) {\n    createAppDatabase(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateAppDatabaseDocument,
    "\n  mutation CreateAppDatabaseUser($input: AppDatabaseUserInput!) {\n    createAppDatabaseUser(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateAppDatabaseUserDocument,
    "\n  mutation CreateClient($input: ClientInput!) {\n    createClient(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateClientDocument,
    "\n  mutation CreateDatacenter($input: DatacenterInput!) {\n    createDatacenter(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateDatacenterDocument,
    "\n  mutation CreateDatacenterProvider($input: DatacenterProviderInput!) {\n    createDatacenterProvider(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateDatacenterProviderDocument,
    "\n  mutation CreateDbAccount($input: DbAccountInput!) {\n    createDbAccount(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateDbAccountDocument,
    "\n  mutation CreateDbInstance($input: DbInstanceInput!) {\n    createDbInstance(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateDbInstanceDocument,
    "\n  mutation CreateDomain($input: DomainInput!) {\n    createDomain(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateDomainDocument,
    "\n  mutation CreateGpu($input: GpuInput!) {\n    createGpu(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateGpuDocument,
    "\n  mutation CreateIsoImage($input: IsoImageInput!) {\n    createIsoImage(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateIsoImageDocument,
    "\n  mutation CreateLanDomain($input: LanDomainInput!) {\n    createLanDomain(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateLanDomainDocument,
    "\n  mutation CreateRegistrar($input: RegistrarInput!) {\n    createRegistrar(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateRegistrarDocument,
    "\n  mutation CreateServer($input: ServerInput!) {\n    createServer(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateServerDocument,
    "\n  mutation CreateService($input: ServiceInput!) {\n    createService(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateServiceDocument,
    "\n  mutation CreateServiceCredential($idService: ID!, $input: ServiceCredentialInput!) {\n    createServiceCredential(idService: $idService, input: $input) {\n      id\n    }\n  }\n": typeof types.CreateServiceCredentialDocument,
    "\n  mutation CreateSshIdentity($input: SshKeyInput!) {\n    createSshIdentity(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateSshIdentityDocument,
    "\n  mutation CreateSshKey($idSshUser: ID!, $input: SshKeyInput!) {\n    createSshKey(idSshUser: $idSshUser, input: $input) {\n      id\n    }\n  }\n": typeof types.CreateSshKeyDocument,
    "\n  mutation CreateSshUser($input: SshUserInput!) {\n    createSshUser(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateSshUserDocument,
    "\n  mutation CreateSubdomain($input: SubdomainInput!) {\n    createSubdomain(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateSubdomainDocument,
    "\n  mutation CreateSystemUser($input: SystemUserInput!) {\n    createSystemUser(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateSystemUserDocument,
    "\n  query Datacenter($id: ID!) {\n    datacenter(id: $id) {\n      id\n      name\n      idDatacenterProvider\n      providerName\n      region\n      geoRegion {\n        name\n        latitude\n        longitude\n      }\n      notes\n      mapView {\n        latitude\n        longitude\n        zoom\n      }\n      createdAt\n      updatedAt\n    }\n  }\n": typeof types.DatacenterDocument,
    "\n  query DatacenterMap {\n    datacenterMap {\n      view {\n        latitude\n        longitude\n        zoom\n      }\n      locations {\n        id\n        name\n        idDatacenterProvider\n        providerName\n        providerColor\n        geoRegion {\n          name\n          latitude\n          longitude\n        }\n        servers\n      }\n    }\n  }\n": typeof types.DatacenterMapDocument,
    "\n  query DatacenterOptions {\n    datacenters(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n": typeof types.DatacenterOptionsDocument,
    "\n  query DatacenterProvider($id: ID!) {\n    datacenterProvider(id: $id) {\n      id\n      name\n      websiteUrl\n      username\n      secretId\n      logoDataUrl\n      color\n    }\n  }\n": typeof types.DatacenterProviderDocument,
    "\n  query DatacenterProviderLogos {\n    datacenterProviders(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      items {\n        id\n        logoDataUrl\n        color\n      }\n    }\n  }\n": typeof types.DatacenterProviderLogosDocument,
    "\n  query DatacenterProviderOptions {\n    datacenterProviders(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n": typeof types.DatacenterProviderOptionsDocument,
    "\n  query DatacenterProviders(\n    $search: String\n    $filter: DatacenterProviderFilter\n    $sort: [DatacenterProviderSort!]\n    $limit: Int\n    $offset: Int\n  ) {\n    datacenterProviders(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        websiteUrl\n        username\n        secretId\n        logoDataUrl\n        createdAt\n      }\n    }\n  }\n": typeof types.DatacenterProvidersDocument,
    "\n  query Datacenters($search: String, $filter: DatacenterFilter, $sort: [DatacenterSort!], $limit: Int, $offset: Int) {\n    datacenters(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        idDatacenterProvider\n        providerName\n        region\n        geoRegion {\n          name\n          latitude\n          longitude\n        }\n        createdAt\n      }\n    }\n  }\n": typeof types.DatacentersDocument,
    "\n  query DbAccountConnection($id: ID!) {\n    dbAccount(id: $id) {\n      id\n      username\n      authDatabase\n      hostPattern\n      roles\n      secretId\n      instance {\n        engine\n        topology\n        replicaSetName\n        tls\n        srvHost\n        params\n        nodes {\n          host\n          port\n          position\n          nodeRole\n        }\n      }\n    }\n  }\n": typeof types.DbAccountConnectionDocument,
    "\n  query DbInstance($id: ID!) {\n    dbInstance(id: $id) {\n      id\n      engine\n      name\n      version\n      topology\n      replicaSetName\n      environments\n      tls\n      srvHost\n      params\n      notes\n      createdAt\n      updatedAt\n      nodes {\n        id\n        idDatacenter\n        datacenterName\n        idServer\n        serverName\n        addresses {\n          host\n          port\n          customHost\n          customPort\n        }\n        nodeRole\n      }\n      accounts {\n        id\n        idDbInstance\n        username\n        authDatabase\n        hostPattern\n        roles\n        hasPassword\n        secretId\n        knownRoles\n        unknownRoles\n        notes\n        createdAt\n        updatedAt\n      }\n      appDatabases {\n        id\n        idDbInstance\n        name\n        subdomains {\n          id\n          idDomain\n          fqdn\n          unicodeFqdn\n        }\n        users {\n          id\n          idAppDatabase\n          username\n          authDatabase\n          hostPattern\n          roles\n          hasPassword\n          secretId\n          knownRoles\n          unknownRoles\n          notes\n        }\n      }\n    }\n  }\n": typeof types.DbInstanceDocument,
    "\n  query DbInstanceOptions {\n    dbInstances(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n        engine\n      }\n    }\n  }\n": typeof types.DbInstanceOptionsDocument,
    "\n  query DbInstances(\n    $search: String\n    $filter: DbInstanceFilter\n    $sort: [DbInstanceSort!]\n    $limit: Int\n    $offset: Int\n    $engine: DbEngine\n    $environment: Environment\n    $idDatacenter: ID\n    $idDatacenterProvider: ID\n  ) {\n    dbInstances(\n      search: $search\n      filter: $filter\n      sort: $sort\n      limit: $limit\n      offset: $offset\n      engine: $engine\n      environment: $environment\n      idDatacenter: $idDatacenter\n      idDatacenterProvider: $idDatacenterProvider\n    ) {\n      total\n      items {\n        id\n        engine\n        name\n        version\n        topology\n        environments\n        nodes {\n          id\n          idDatacenter\n          datacenterName\n        }\n        createdAt\n      }\n    }\n  }\n": typeof types.DbInstancesDocument,
    "\n  mutation DeleteAppDatabase($id: ID!) {\n    deleteAppDatabase(id: $id)\n  }\n": typeof types.DeleteAppDatabaseDocument,
    "\n  mutation DeleteAppDatabaseUser($id: ID!) {\n    deleteAppDatabaseUser(id: $id)\n  }\n": typeof types.DeleteAppDatabaseUserDocument,
    "\n  mutation DeleteClient($id: ID!) {\n    deleteClient(id: $id)\n  }\n": typeof types.DeleteClientDocument,
    "\n  mutation DeleteClientNote($id: ID!) {\n    deleteClientNote(id: $id)\n  }\n": typeof types.DeleteClientNoteDocument,
    "\n  mutation DeleteDatacenter($id: ID!) {\n    deleteDatacenter(id: $id)\n  }\n": typeof types.DeleteDatacenterDocument,
    "\n  mutation DeleteDatacenterProvider($id: ID!) {\n    deleteDatacenterProvider(id: $id)\n  }\n": typeof types.DeleteDatacenterProviderDocument,
    "\n  mutation DeleteDbAccount($id: ID!) {\n    deleteDbAccount(id: $id)\n  }\n": typeof types.DeleteDbAccountDocument,
    "\n  mutation DeleteDbInstance($id: ID!) {\n    deleteDbInstance(id: $id)\n  }\n": typeof types.DeleteDbInstanceDocument,
    "\n  mutation DeleteDomain($id: ID!) {\n    deleteDomain(id: $id)\n  }\n": typeof types.DeleteDomainDocument,
    "\n  mutation DeleteGpu($id: ID!) {\n    deleteGpu(id: $id)\n  }\n": typeof types.DeleteGpuDocument,
    "\n  mutation DeleteIsoImage($id: ID!) {\n    deleteIsoImage(id: $id)\n  }\n": typeof types.DeleteIsoImageDocument,
    "\n  mutation DeleteRegistrar($id: ID!) {\n    deleteRegistrar(id: $id)\n  }\n": typeof types.DeleteRegistrarDocument,
    "\n  mutation DeleteServer($id: ID!) {\n    deleteServer(id: $id)\n  }\n": typeof types.DeleteServerDocument,
    "\n  mutation DeleteService($id: ID!) {\n    deleteService(id: $id)\n  }\n": typeof types.DeleteServiceDocument,
    "\n  mutation DeleteServiceCredential($id: ID!) {\n    deleteServiceCredential(id: $id)\n  }\n": typeof types.DeleteServiceCredentialDocument,
    "\n  mutation DeleteSshEndpoint($idServer: ID!) {\n    deleteSshEndpoint(idServer: $idServer)\n  }\n": typeof types.DeleteSshEndpointDocument,
    "\n  mutation DeleteSshHostKey($id: ID!) {\n    deleteSshHostKey(id: $id)\n  }\n": typeof types.DeleteSshHostKeyDocument,
    "\n  mutation DeleteSshIdentity($id: ID!) {\n    deleteSshIdentity(id: $id)\n  }\n": typeof types.DeleteSshIdentityDocument,
    "\n  mutation DeleteSshKey($id: ID!) {\n    deleteSshKey(id: $id)\n  }\n": typeof types.DeleteSshKeyDocument,
    "\n  mutation DeleteSshUser($id: ID!) {\n    deleteSshUser(id: $id)\n  }\n": typeof types.DeleteSshUserDocument,
    "\n  mutation DeleteSubdomain($id: ID!) {\n    deleteSubdomain(id: $id)\n  }\n": typeof types.DeleteSubdomainDocument,
    "\n  mutation DeleteSystemUser($id: ID!) {\n    deleteSystemUser(id: $id)\n  }\n": typeof types.DeleteSystemUserDocument,
    "\n  query Domain($id: ID!) {\n    domain(id: $id) {\n      id\n      kind\n      name\n      unicodeName\n      idRegistrar\n      registrarName\n      idClient\n      clientName\n      expiresOn\n      daysToExpiry\n      priceCents\n      invoiceFrequency\n      paymentTermsDays\n      autoRenew\n      notes\n      createdAt\n      updatedAt\n      subdomains {\n        id\n        idDomain\n        label\n        fqdn\n        unicodeFqdn\n        environment\n        notes\n        services {\n          id\n          idSubdomain\n          name\n          port\n          idServer\n          server {\n            id\n            name\n            datacenterName\n          }\n          host\n          url\n          version\n          repositoryUrl\n          priceCents\n          invoiceFrequency\n          paymentTermsDays\n          notes\n          credentials {\n            id\n            kind\n            label\n            url\n            username\n            secretId\n            notes\n          }\n        }\n        databaseUsers {\n          id\n          idAppDatabase\n          databaseName\n          idDbInstance\n          instanceName\n          engine\n          username\n          authDatabase\n          hostPattern\n          roles\n          unknownRoles\n          hasPassword\n          secretId\n          notes\n        }\n      }\n    }\n  }\n": typeof types.DomainDocument,
    "\n  query DomainExport(\n    $search: String\n    $filter: DomainFilter\n    $sort: [DomainSort!]\n    $limit: Int\n    $offset: Int\n    $idClient: ID\n    $idRegistrar: ID\n    $expiringWithinDays: Int\n  ) {\n    domains(\n      search: $search\n      filter: $filter\n      sort: $sort\n      limit: $limit\n      offset: $offset\n      idClient: $idClient\n      idRegistrar: $idRegistrar\n      expiringWithinDays: $expiringWithinDays\n    ) {\n      total\n      items {\n        id\n        name\n        unicodeName\n        registrarName\n        clientName\n        expiresOn\n        priceCents\n        invoiceFrequency\n        paymentTermsDays\n        autoRenew\n        notes\n      }\n    }\n  }\n": typeof types.DomainExportDocument,
    "\n  query Domains(\n    $search: String\n    $filter: DomainFilter\n    $sort: [DomainSort!]\n    $limit: Int\n    $offset: Int\n    $idClient: ID\n    $idRegistrar: ID\n    $expiringWithinDays: Int\n  ) {\n    domains(\n      search: $search\n      filter: $filter\n      sort: $sort\n      limit: $limit\n      offset: $offset\n      idClient: $idClient\n      idRegistrar: $idRegistrar\n      expiringWithinDays: $expiringWithinDays\n    ) {\n      total\n      items {\n        id\n        name\n        unicodeName\n        idRegistrar\n        registrarName\n        idClient\n        clientName\n        expiresOn\n        daysToExpiry\n        priceCents\n        invoiceFrequency\n      }\n    }\n  }\n": typeof types.DomainsDocument,
    "\n  query EngineStats($engine: DbEngine!) {\n    engineStats(engine: $engine) {\n      instances\n      nodes\n      datacenters\n      accounts\n      clients\n      versions {\n        version\n        instances\n      }\n      appDatabases {\n        engine\n        environment\n        databases\n        users\n      }\n    }\n  }\n": typeof types.EngineStatsDocument,
    "\n  query GeoRegionSearch($query: String!) {\n    geoRegionSearch(query: $query) {\n      name\n      latitude\n      longitude\n    }\n  }\n": typeof types.GeoRegionSearchDocument,
    "\n  query GlobalStats {\n    globalStats {\n      clients {\n        active\n        archived\n      }\n      domains\n      subdomains\n      services\n      datacenters\n      instances {\n        engine\n        instances\n        nodes\n      }\n      appDatabases {\n        engine\n        environment\n        databases\n        users\n      }\n      expiry {\n        expired\n        within30Days\n        within60Days\n        within90Days\n      }\n      staleCredentials {\n        total\n        byPurpose {\n          purpose\n          count\n        }\n      }\n      revenue {\n        yearlyCents\n        oneOffCents\n        byRegistrar {\n          id\n          name\n          domains\n          yearlyCents\n          oneOffCents\n        }\n        topClients {\n          id\n          legalName\n          yearlyCents\n          oneOffCents\n        }\n      }\n    }\n  }\n": typeof types.GlobalStatsDocument,
    "\n  query Gpus {\n    gpus(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n": typeof types.GpusDocument,
    "\n  query InstanceDatabases($id: ID!) {\n    dbInstance(id: $id) {\n      id\n      name\n      engine\n      topology\n      appDatabases {\n        id\n        name\n        users {\n          id\n          username\n        }\n      }\n    }\n  }\n": typeof types.InstanceDatabasesDocument,
    "\n  query IsoImageOptions {\n    isoImages(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n": typeof types.IsoImageOptionsDocument,
    "\n  query IsoImages {\n    isoImages(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n        imageDataUrl\n      }\n    }\n  }\n": typeof types.IsoImagesDocument,
    "\n  mutation KnockServer($idServer: ID!, $sequence: KnockSequenceKind!) {\n    knockServer(idServer: $idServer, sequence: $sequence)\n  }\n": typeof types.KnockServerDocument,
    "\n  query LanDomains($filter: DomainFilter, $sort: [DomainSort!], $limit: Int, $offset: Int) {\n    domains(kind: LAN, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        unicodeName\n        idClient\n        clientName\n      }\n    }\n  }\n": typeof types.LanDomainsDocument,
    "\n  mutation LinkSubdomainDatabaseUser($idSubdomain: ID!, $idAppDatabaseUser: ID!) {\n    linkSubdomainDatabaseUser(idSubdomain: $idSubdomain, idAppDatabaseUser: $idAppDatabaseUser)\n  }\n": typeof types.LinkSubdomainDatabaseUserDocument,
    "\n  query Me {\n    me {\n      email\n    }\n  }\n": typeof types.MeDocument,
    "\n  query NodeServers($idDatacenter: ID!) {\n    servers(idDatacenter: $idDatacenter, sort: [{ field: NAME }], limit: 100) {\n      items {\n        id\n        name\n        privateIpv4\n        privateIpv6\n        publicIpv4\n        publicIpv6\n        floatingIps\n      }\n      total\n    }\n  }\n": typeof types.NodeServersDocument,
    "\n  query PageNote($page: String!) {\n    pageNote(page: $page) {\n      page\n      body\n    }\n  }\n": typeof types.PageNoteDocument,
    "\n  query ProviderServers($idDatacenterProvider: ID!, $filter: ServerFilter, $sort: [ServerSort!], $limit: Int, $offset: Int) {\n    servers(idDatacenterProvider: $idDatacenterProvider, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      items {\n        id\n        name\n        notes\n        idDatacenter\n        datacenterName\n        publicIpv4\n        publicIpv6\n        privateIpv4\n        privateIpv6\n        floatingIps\n        cpuCount\n        ramGb\n        disks {\n          sizeGb\n          technology\n        }\n        raidGroups {\n          kind\n          level\n          disks {\n            sizeGb\n            technology\n          }\n        }\n        isoImage {\n          id\n          name\n          imageDataUrl\n        }\n        createdAt\n      }\n      total\n    }\n  }\n": typeof types.ProviderServersDocument,
    "\n  query Registrar($id: ID!) {\n    registrar(id: $id) {\n      id\n      name\n      websiteUrl\n      iconDataUrl\n    }\n  }\n": typeof types.RegistrarDocument,
    "\n  query RegistrarIcons {\n    registrars(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      items {\n        id\n        iconDataUrl\n      }\n    }\n  }\n": typeof types.RegistrarIconsDocument,
    "\n  query RegistrarOptions($search: String) {\n    registrars(limit: 100, sort: [{ field: NAME, direction: ASC }], search: $search) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n": typeof types.RegistrarOptionsDocument,
    "\n  query Registrars($search: String, $filter: RegistrarFilter, $sort: [RegistrarSort!], $limit: Int, $offset: Int) {\n    registrars(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        websiteUrl\n        iconDataUrl\n        createdAt\n      }\n    }\n  }\n": typeof types.RegistrarsDocument,
    "\n  mutation RequestEmailChange($newEmail: String!, $currentPassword: String!) {\n    requestEmailChange(newEmail: $newEmail, currentPassword: $currentPassword)\n  }\n": typeof types.RequestEmailChangeDocument,
    "\n  mutation RevealSecret($id: ID!) {\n    revealSecret(id: $id)\n  }\n": typeof types.RevealSecretDocument,
    "\n  mutation SaveDatacenterDetailMapView($id: ID!, $view: DatacenterMapViewInput!) {\n    saveDatacenterDetailMapView(id: $id, view: $view)\n  }\n": typeof types.SaveDatacenterDetailMapViewDocument,
    "\n  mutation SaveDatacenterMapView($view: DatacenterMapViewInput!) {\n    saveDatacenterMapView(view: $view)\n  }\n": typeof types.SaveDatacenterMapViewDocument,
    "\n  mutation SavePageNote($page: String!, $body: String!) {\n    savePageNote(page: $page, body: $body) {\n      page\n      body\n    }\n  }\n": typeof types.SavePageNoteDocument,
    "\n  query ServerHardware($id: ID!) {\n    server(id: $id) {\n      id\n      createdAt\n      publicReverseDns {\n        address\n        name\n      }\n      model\n      cpuKind\n      cpuModel\n      cpuCount\n      cpuCores\n      cpuThreads\n      ramGb\n      disks {\n        sizeGb\n        technology\n        model\n        nvmeGen\n        sataSpeedMbps\n      }\n      raidGroups {\n        kind\n        level\n        disks {\n          sizeGb\n          technology\n          model\n          nvmeGen\n          sataSpeedMbps\n        }\n      }\n      networkCards {\n        ports\n        speedMbps\n        model\n      }\n      gpus {\n        idGpu\n        name\n        quantity\n      }\n      monthlyPriceCents\n      monthlyPriceCurrency\n      renewalMonths\n      isoImage {\n        id\n        name\n      }\n    }\n  }\n": typeof types.ServerHardwareDocument,
    "\n  query ServerOptions {\n    servers(sort: [{ field: DATACENTER_NAME }, { field: NAME }], limit: 100) {\n      items {\n        id\n        name\n        datacenterName\n      }\n      total\n    }\n  }\n": typeof types.ServerOptionsDocument,
    "\n  query Servers($idDatacenter: ID!, $filter: ServerFilter, $sort: [ServerSort!], $limit: Int, $offset: Int) {\n    servers(idDatacenter: $idDatacenter, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      items {\n        id\n        name\n        notes\n        idDatacenter\n        datacenterName\n        publicIpv4\n        publicIpv6\n        privateIpv4\n        privateIpv6\n        floatingIps\n        cpuCount\n        ramGb\n        disks {\n          sizeGb\n          technology\n        }\n        raidGroups {\n          kind\n          level\n          disks {\n            sizeGb\n            technology\n          }\n        }\n        isoImage {\n          id\n          name\n          imageDataUrl\n        }\n        createdAt\n      }\n      total\n    }\n  }\n": typeof types.ServersDocument,
    "\n  query Session {\n    session {\n      expiresAt\n    }\n  }\n": typeof types.SessionDocument,
    "\n  mutation SetSshAddresses($idServer: ID!, $addresses: [SshAddressInput!]!) {\n    setSshAddresses(idServer: $idServer, addresses: $addresses) {\n      id\n    }\n  }\n": typeof types.SetSshAddressesDocument,
    "\n  mutation SetSshEndpoint($idServer: ID!, $input: SshEndpointInput!) {\n    setSshEndpoint(idServer: $idServer, input: $input) {\n      idServer\n    }\n  }\n": typeof types.SetSshEndpointDocument,
    "\n  mutation SetSshUserIdentities($idSshUser: ID!, $idIdentities: [ID!]!) {\n    setSshUserIdentities(idSshUser: $idSshUser, idIdentities: $idIdentities) {\n      id\n    }\n  }\n": typeof types.SetSshUserIdentitiesDocument,
    "\n  query SshIdentities($search: String, $limit: Int, $offset: Int) {\n    sshIdentities(search: $search, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        kind\n        label\n        publicKey\n        certificate\n        location\n        privateKeySecretId\n        passphraseSecretId\n        pinSecretId\n        userCount\n      }\n    }\n  }\n": typeof types.SshIdentitiesDocument,
    "\n  query SshIdentityOptions($search: String) {\n    sshIdentities(search: $search, limit: 100) {\n      total\n      items {\n        id\n        label\n      }\n    }\n  }\n": typeof types.SshIdentityOptionsDocument,
    "\n  query SshJumpUsers($idServer: ID!) {\n    sshJumpUsers(idServer: $idServer) {\n      idUser\n      username\n      serverName\n      datacenterName\n    }\n  }\n": typeof types.SshJumpUsersDocument,
    "\n  query SshServer($id: ID!) {\n    server(id: $id) {\n      id\n      idDatacenter\n      datacenterName\n      name\n      notes\n      publicIpv4\n      publicIpv6\n      publicReverseDns {\n        address\n        name\n      }\n      privateIpv4\n      privateIpv6\n      floatingIps\n      model\n      cpuKind\n      cpuModel\n      cpuCount\n      cpuCores\n      cpuThreads\n      ramGb\n      disks {\n        sizeGb\n        technology\n        model\n        nvmeGen\n        sataSpeedMbps\n      }\n      raidGroups {\n        kind\n        level\n        disks {\n          sizeGb\n          technology\n          model\n          nvmeGen\n          sataSpeedMbps\n        }\n      }\n      networkCards {\n        ports\n        speedMbps\n        model\n      }\n      gpus {\n        idGpu\n        name\n        quantity\n      }\n      monthlyPriceCents\n      monthlyPriceCurrency\n      renewalMonths\n      nextRenewalOn\n      isoImage {\n        id\n        name\n        imageDataUrl\n      }\n      sshEndpoint {\n        host\n        port\n        knockSequence {\n          port\n          protocol\n        }\n        knockCloseSequence {\n          port\n          protocol\n        }\n        knockDelayMs\n        knockOpenSeconds\n        idJumpUser\n        jumps {\n          idServer\n          serverName\n          idUser\n          username\n          host\n          port\n          keyLocations\n          knockSequence {\n            port\n            protocol\n          }\n          knockCloseSequence {\n            port\n            protocol\n          }\n          knockDelayMs\n        }\n      }\n      sshAddresses {\n        id\n        label\n        host\n        port\n      }\n      sshHostKeys {\n        id\n        publicKey\n        keyType\n        fingerprint\n      }\n      systemUsers {\n        id\n        username\n        shell\n        notes\n        passwordSecretId\n      }\n      sshUsers {\n        id\n        username\n        logins {\n          id\n          methods\n          passwordSecretId\n          otpSecretId\n          notes\n        }\n        keys {\n          id\n          kind\n          label\n          publicKey\n          certificate\n          location\n          privateKeySecretId\n          passphraseSecretId\n          pinSecretId\n        }\n        identities {\n          id\n          kind\n          label\n          location\n        }\n      }\n    }\n  }\n": typeof types.SshServerDocument,
    "\n  mutation UnarchiveClient($id: ID!) {\n    unarchiveClient(id: $id) {\n      id\n      archivedAt\n    }\n  }\n": typeof types.UnarchiveClientDocument,
    "\n  mutation UnlinkSubdomainDatabaseUser($idSubdomain: ID!, $idAppDatabaseUser: ID!) {\n    unlinkSubdomainDatabaseUser(idSubdomain: $idSubdomain, idAppDatabaseUser: $idAppDatabaseUser)\n  }\n": typeof types.UnlinkSubdomainDatabaseUserDocument,
    "\n  mutation UpdateAppDatabase($id: ID!, $input: AppDatabaseUpdateInput!) {\n    updateAppDatabase(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateAppDatabaseDocument,
    "\n  mutation UpdateAppDatabaseUser($id: ID!, $input: AppDatabaseUserUpdateInput!) {\n    updateAppDatabaseUser(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateAppDatabaseUserDocument,
    "\n  mutation UpdateClient($id: ID!, $input: ClientUpdateInput!) {\n    updateClient(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateClientDocument,
    "\n  mutation UpdateClientNote($id: ID!, $body: String!) {\n    updateClientNote(id: $id, body: $body) {\n      id\n    }\n  }\n": typeof types.UpdateClientNoteDocument,
    "\n  mutation UpdateDatacenter($id: ID!, $input: DatacenterUpdateInput!) {\n    updateDatacenter(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateDatacenterDocument,
    "\n  mutation UpdateDatacenterProvider($id: ID!, $input: DatacenterProviderUpdateInput!) {\n    updateDatacenterProvider(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateDatacenterProviderDocument,
    "\n  mutation UpdateDbAccount($id: ID!, $input: DbAccountUpdateInput!) {\n    updateDbAccount(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateDbAccountDocument,
    "\n  mutation UpdateDbInstance($id: ID!, $input: DbInstanceUpdateInput!) {\n    updateDbInstance(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateDbInstanceDocument,
    "\n  mutation UpdateDomain($id: ID!, $input: DomainUpdateInput!) {\n    updateDomain(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateDomainDocument,
    "\n  mutation UpdateGpu($id: ID!, $input: GpuInput!) {\n    updateGpu(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateGpuDocument,
    "\n  mutation UpdateIsoImage($id: ID!, $input: IsoImageUpdateInput!) {\n    updateIsoImage(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateIsoImageDocument,
    "\n  mutation UpdateLanDomain($id: ID!, $input: LanDomainUpdateInput!) {\n    updateLanDomain(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateLanDomainDocument,
    "\n  mutation UpdateRegistrar($id: ID!, $input: RegistrarUpdateInput!) {\n    updateRegistrar(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateRegistrarDocument,
    "\n  mutation UpdateServer($id: ID!, $input: ServerUpdateInput!) {\n    updateServer(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateServerDocument,
    "\n  mutation UpdateService($id: ID!, $input: ServiceUpdateInput!) {\n    updateService(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateServiceDocument,
    "\n  mutation UpdateServiceCredential($id: ID!, $input: ServiceCredentialUpdateInput!) {\n    updateServiceCredential(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateServiceCredentialDocument,
    "\n  mutation UpdateSshIdentity($id: ID!, $input: SshKeyUpdateInput!) {\n    updateSshIdentity(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateSshIdentityDocument,
    "\n  mutation UpdateSshKey($id: ID!, $input: SshKeyUpdateInput!) {\n    updateSshKey(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateSshKeyDocument,
    "\n  mutation UpdateSshUser($id: ID!, $input: SshUserUpdateInput!) {\n    updateSshUser(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateSshUserDocument,
    "\n  mutation UpdateSubdomain($id: ID!, $input: SubdomainUpdateInput!) {\n    updateSubdomain(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateSubdomainDocument,
    "\n  mutation UpdateSystemUser($id: ID!, $input: SystemUserUpdateInput!) {\n    updateSystemUser(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateSystemUserDocument,
};
const documents: Documents = {
    "\n  mutation AddClientNote($idClient: ID!, $body: String!) {\n    addClientNote(idClient: $idClient, body: $body) {\n      id\n    }\n  }\n": types.AddClientNoteDocument,
    "\n  mutation AddSshHostKey($idServer: ID!, $publicKey: String!) {\n    addSshHostKey(idServer: $idServer, publicKey: $publicKey) {\n      id\n    }\n  }\n": types.AddSshHostKeyDocument,
    "\n  query AppDatabaseUserConnection($id: ID!) {\n    appDatabaseUser(id: $id) {\n      id\n      username\n      authDatabase\n      hostPattern\n      roles\n      secretId\n      appDatabase {\n        name\n        instance {\n          engine\n          topology\n          replicaSetName\n          tls\n          srvHost\n          params\n          nodes {\n            host\n            port\n            position\n            nodeRole\n          }\n        }\n      }\n    }\n  }\n": types.AppDatabaseUserConnectionDocument,
    "\n  mutation ArchiveClient($id: ID!) {\n    archiveClient(id: $id) {\n      id\n      archivedAt\n    }\n  }\n": types.ArchiveClientDocument,
    "\n  query AuditActions {\n    auditActions\n  }\n": types.AuditActionsDocument,
    "\n  query AuditEvents($filter: AuditEventFilter, $sort: [AuditEventSort!], $limit: Int, $offset: Int) {\n    auditEvents(filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        occurredAt\n        action\n        entityType\n        entityId\n        ip\n        userAgent\n        detail\n      }\n    }\n  }\n": types.AuditEventsDocument,
    "\n  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {\n    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {\n      endedSessions\n      signedOut\n    }\n  }\n": types.ChangePasswordDocument,
    "\n  query Client($id: ID!) {\n    client(id: $id) {\n      id\n      legalName\n      tradingName\n      vatNumber\n      taxCode\n      addressLine\n      postalCode\n      city\n      province\n      countryCode\n      email\n      phone\n      pec\n      sdiCode\n      billingEmail\n      billingAddressLine\n      billingPostalCode\n      billingCity\n      billingProvince\n      billingCountryCode\n      iban\n      contactName\n      contactPhone\n      contactEmail\n      archivedAt\n      createdAt\n      updatedAt\n      notes {\n        id\n        body\n        createdAt\n        updatedAt\n      }\n      domains {\n        id\n        kind\n        name\n        unicodeName\n        expiresOn\n        daysToExpiry\n      }\n    }\n  }\n": types.ClientDocument,
    "\n  query ClientExport(\n    $search: String\n    $filter: ClientFilter\n    $sort: [ClientSort!]\n    $limit: Int\n    $offset: Int\n    $includeArchived: Boolean\n  ) {\n    clients(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset, includeArchived: $includeArchived) {\n      total\n      items {\n        id\n        legalName\n        tradingName\n        vatNumber\n        taxCode\n        addressLine\n        postalCode\n        city\n        province\n        countryCode\n        email\n        phone\n        pec\n        sdiCode\n        billingEmail\n        billingAddressLine\n        billingPostalCode\n        billingCity\n        billingProvince\n        billingCountryCode\n        iban\n        contactName\n        contactPhone\n        contactEmail\n        archivedAt\n        createdAt\n      }\n    }\n  }\n": types.ClientExportDocument,
    "\n  query ClientHeading($id: ID!) {\n    client(id: $id) {\n      id\n      legalName\n    }\n  }\n": types.ClientHeadingDocument,
    "\n  query ClientOptions($includeArchived: Boolean, $search: String) {\n    clients(limit: 100, sort: [{ field: LEGAL_NAME, direction: ASC }], includeArchived: $includeArchived, search: $search) {\n      total\n      items {\n        id\n        legalName\n      }\n    }\n  }\n": types.ClientOptionsDocument,
    "\n  query ClientStatistics($id: ID!) {\n    clientStats(id: $id) {\n      domains\n      subdomains\n      services\n      notes\n      yearlyCents\n      oneOffCents\n      nextExpiry {\n        domainId\n        domainName\n        expiresOn\n        daysToExpiry\n      }\n      appDatabases {\n        engine\n        environment\n        databases\n        users\n      }\n    }\n  }\n": types.ClientStatisticsDocument,
    "\n  query Clients(\n    $search: String\n    $filter: ClientFilter\n    $sort: [ClientSort!]\n    $limit: Int\n    $offset: Int\n    $includeArchived: Boolean\n  ) {\n    clients(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset, includeArchived: $includeArchived) {\n      total\n      items {\n        id\n        legalName\n        tradingName\n        city\n        email\n        archivedAt\n        createdAt\n      }\n    }\n  }\n": types.ClientsDocument,
    "\n  mutation ConfirmPassword($password: String!) {\n    confirmPassword(password: $password)\n  }\n": types.ConfirmPasswordDocument,
    "\n  mutation CreateAppDatabase($input: AppDatabaseInput!) {\n    createAppDatabase(input: $input) {\n      id\n    }\n  }\n": types.CreateAppDatabaseDocument,
    "\n  mutation CreateAppDatabaseUser($input: AppDatabaseUserInput!) {\n    createAppDatabaseUser(input: $input) {\n      id\n    }\n  }\n": types.CreateAppDatabaseUserDocument,
    "\n  mutation CreateClient($input: ClientInput!) {\n    createClient(input: $input) {\n      id\n    }\n  }\n": types.CreateClientDocument,
    "\n  mutation CreateDatacenter($input: DatacenterInput!) {\n    createDatacenter(input: $input) {\n      id\n    }\n  }\n": types.CreateDatacenterDocument,
    "\n  mutation CreateDatacenterProvider($input: DatacenterProviderInput!) {\n    createDatacenterProvider(input: $input) {\n      id\n    }\n  }\n": types.CreateDatacenterProviderDocument,
    "\n  mutation CreateDbAccount($input: DbAccountInput!) {\n    createDbAccount(input: $input) {\n      id\n    }\n  }\n": types.CreateDbAccountDocument,
    "\n  mutation CreateDbInstance($input: DbInstanceInput!) {\n    createDbInstance(input: $input) {\n      id\n    }\n  }\n": types.CreateDbInstanceDocument,
    "\n  mutation CreateDomain($input: DomainInput!) {\n    createDomain(input: $input) {\n      id\n    }\n  }\n": types.CreateDomainDocument,
    "\n  mutation CreateGpu($input: GpuInput!) {\n    createGpu(input: $input) {\n      id\n    }\n  }\n": types.CreateGpuDocument,
    "\n  mutation CreateIsoImage($input: IsoImageInput!) {\n    createIsoImage(input: $input) {\n      id\n    }\n  }\n": types.CreateIsoImageDocument,
    "\n  mutation CreateLanDomain($input: LanDomainInput!) {\n    createLanDomain(input: $input) {\n      id\n    }\n  }\n": types.CreateLanDomainDocument,
    "\n  mutation CreateRegistrar($input: RegistrarInput!) {\n    createRegistrar(input: $input) {\n      id\n    }\n  }\n": types.CreateRegistrarDocument,
    "\n  mutation CreateServer($input: ServerInput!) {\n    createServer(input: $input) {\n      id\n    }\n  }\n": types.CreateServerDocument,
    "\n  mutation CreateService($input: ServiceInput!) {\n    createService(input: $input) {\n      id\n    }\n  }\n": types.CreateServiceDocument,
    "\n  mutation CreateServiceCredential($idService: ID!, $input: ServiceCredentialInput!) {\n    createServiceCredential(idService: $idService, input: $input) {\n      id\n    }\n  }\n": types.CreateServiceCredentialDocument,
    "\n  mutation CreateSshIdentity($input: SshKeyInput!) {\n    createSshIdentity(input: $input) {\n      id\n    }\n  }\n": types.CreateSshIdentityDocument,
    "\n  mutation CreateSshKey($idSshUser: ID!, $input: SshKeyInput!) {\n    createSshKey(idSshUser: $idSshUser, input: $input) {\n      id\n    }\n  }\n": types.CreateSshKeyDocument,
    "\n  mutation CreateSshUser($input: SshUserInput!) {\n    createSshUser(input: $input) {\n      id\n    }\n  }\n": types.CreateSshUserDocument,
    "\n  mutation CreateSubdomain($input: SubdomainInput!) {\n    createSubdomain(input: $input) {\n      id\n    }\n  }\n": types.CreateSubdomainDocument,
    "\n  mutation CreateSystemUser($input: SystemUserInput!) {\n    createSystemUser(input: $input) {\n      id\n    }\n  }\n": types.CreateSystemUserDocument,
    "\n  query Datacenter($id: ID!) {\n    datacenter(id: $id) {\n      id\n      name\n      idDatacenterProvider\n      providerName\n      region\n      geoRegion {\n        name\n        latitude\n        longitude\n      }\n      notes\n      mapView {\n        latitude\n        longitude\n        zoom\n      }\n      createdAt\n      updatedAt\n    }\n  }\n": types.DatacenterDocument,
    "\n  query DatacenterMap {\n    datacenterMap {\n      view {\n        latitude\n        longitude\n        zoom\n      }\n      locations {\n        id\n        name\n        idDatacenterProvider\n        providerName\n        providerColor\n        geoRegion {\n          name\n          latitude\n          longitude\n        }\n        servers\n      }\n    }\n  }\n": types.DatacenterMapDocument,
    "\n  query DatacenterOptions {\n    datacenters(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n": types.DatacenterOptionsDocument,
    "\n  query DatacenterProvider($id: ID!) {\n    datacenterProvider(id: $id) {\n      id\n      name\n      websiteUrl\n      username\n      secretId\n      logoDataUrl\n      color\n    }\n  }\n": types.DatacenterProviderDocument,
    "\n  query DatacenterProviderLogos {\n    datacenterProviders(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      items {\n        id\n        logoDataUrl\n        color\n      }\n    }\n  }\n": types.DatacenterProviderLogosDocument,
    "\n  query DatacenterProviderOptions {\n    datacenterProviders(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n": types.DatacenterProviderOptionsDocument,
    "\n  query DatacenterProviders(\n    $search: String\n    $filter: DatacenterProviderFilter\n    $sort: [DatacenterProviderSort!]\n    $limit: Int\n    $offset: Int\n  ) {\n    datacenterProviders(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        websiteUrl\n        username\n        secretId\n        logoDataUrl\n        createdAt\n      }\n    }\n  }\n": types.DatacenterProvidersDocument,
    "\n  query Datacenters($search: String, $filter: DatacenterFilter, $sort: [DatacenterSort!], $limit: Int, $offset: Int) {\n    datacenters(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        idDatacenterProvider\n        providerName\n        region\n        geoRegion {\n          name\n          latitude\n          longitude\n        }\n        createdAt\n      }\n    }\n  }\n": types.DatacentersDocument,
    "\n  query DbAccountConnection($id: ID!) {\n    dbAccount(id: $id) {\n      id\n      username\n      authDatabase\n      hostPattern\n      roles\n      secretId\n      instance {\n        engine\n        topology\n        replicaSetName\n        tls\n        srvHost\n        params\n        nodes {\n          host\n          port\n          position\n          nodeRole\n        }\n      }\n    }\n  }\n": types.DbAccountConnectionDocument,
    "\n  query DbInstance($id: ID!) {\n    dbInstance(id: $id) {\n      id\n      engine\n      name\n      version\n      topology\n      replicaSetName\n      environments\n      tls\n      srvHost\n      params\n      notes\n      createdAt\n      updatedAt\n      nodes {\n        id\n        idDatacenter\n        datacenterName\n        idServer\n        serverName\n        addresses {\n          host\n          port\n          customHost\n          customPort\n        }\n        nodeRole\n      }\n      accounts {\n        id\n        idDbInstance\n        username\n        authDatabase\n        hostPattern\n        roles\n        hasPassword\n        secretId\n        knownRoles\n        unknownRoles\n        notes\n        createdAt\n        updatedAt\n      }\n      appDatabases {\n        id\n        idDbInstance\n        name\n        subdomains {\n          id\n          idDomain\n          fqdn\n          unicodeFqdn\n        }\n        users {\n          id\n          idAppDatabase\n          username\n          authDatabase\n          hostPattern\n          roles\n          hasPassword\n          secretId\n          knownRoles\n          unknownRoles\n          notes\n        }\n      }\n    }\n  }\n": types.DbInstanceDocument,
    "\n  query DbInstanceOptions {\n    dbInstances(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n        engine\n      }\n    }\n  }\n": types.DbInstanceOptionsDocument,
    "\n  query DbInstances(\n    $search: String\n    $filter: DbInstanceFilter\n    $sort: [DbInstanceSort!]\n    $limit: Int\n    $offset: Int\n    $engine: DbEngine\n    $environment: Environment\n    $idDatacenter: ID\n    $idDatacenterProvider: ID\n  ) {\n    dbInstances(\n      search: $search\n      filter: $filter\n      sort: $sort\n      limit: $limit\n      offset: $offset\n      engine: $engine\n      environment: $environment\n      idDatacenter: $idDatacenter\n      idDatacenterProvider: $idDatacenterProvider\n    ) {\n      total\n      items {\n        id\n        engine\n        name\n        version\n        topology\n        environments\n        nodes {\n          id\n          idDatacenter\n          datacenterName\n        }\n        createdAt\n      }\n    }\n  }\n": types.DbInstancesDocument,
    "\n  mutation DeleteAppDatabase($id: ID!) {\n    deleteAppDatabase(id: $id)\n  }\n": types.DeleteAppDatabaseDocument,
    "\n  mutation DeleteAppDatabaseUser($id: ID!) {\n    deleteAppDatabaseUser(id: $id)\n  }\n": types.DeleteAppDatabaseUserDocument,
    "\n  mutation DeleteClient($id: ID!) {\n    deleteClient(id: $id)\n  }\n": types.DeleteClientDocument,
    "\n  mutation DeleteClientNote($id: ID!) {\n    deleteClientNote(id: $id)\n  }\n": types.DeleteClientNoteDocument,
    "\n  mutation DeleteDatacenter($id: ID!) {\n    deleteDatacenter(id: $id)\n  }\n": types.DeleteDatacenterDocument,
    "\n  mutation DeleteDatacenterProvider($id: ID!) {\n    deleteDatacenterProvider(id: $id)\n  }\n": types.DeleteDatacenterProviderDocument,
    "\n  mutation DeleteDbAccount($id: ID!) {\n    deleteDbAccount(id: $id)\n  }\n": types.DeleteDbAccountDocument,
    "\n  mutation DeleteDbInstance($id: ID!) {\n    deleteDbInstance(id: $id)\n  }\n": types.DeleteDbInstanceDocument,
    "\n  mutation DeleteDomain($id: ID!) {\n    deleteDomain(id: $id)\n  }\n": types.DeleteDomainDocument,
    "\n  mutation DeleteGpu($id: ID!) {\n    deleteGpu(id: $id)\n  }\n": types.DeleteGpuDocument,
    "\n  mutation DeleteIsoImage($id: ID!) {\n    deleteIsoImage(id: $id)\n  }\n": types.DeleteIsoImageDocument,
    "\n  mutation DeleteRegistrar($id: ID!) {\n    deleteRegistrar(id: $id)\n  }\n": types.DeleteRegistrarDocument,
    "\n  mutation DeleteServer($id: ID!) {\n    deleteServer(id: $id)\n  }\n": types.DeleteServerDocument,
    "\n  mutation DeleteService($id: ID!) {\n    deleteService(id: $id)\n  }\n": types.DeleteServiceDocument,
    "\n  mutation DeleteServiceCredential($id: ID!) {\n    deleteServiceCredential(id: $id)\n  }\n": types.DeleteServiceCredentialDocument,
    "\n  mutation DeleteSshEndpoint($idServer: ID!) {\n    deleteSshEndpoint(idServer: $idServer)\n  }\n": types.DeleteSshEndpointDocument,
    "\n  mutation DeleteSshHostKey($id: ID!) {\n    deleteSshHostKey(id: $id)\n  }\n": types.DeleteSshHostKeyDocument,
    "\n  mutation DeleteSshIdentity($id: ID!) {\n    deleteSshIdentity(id: $id)\n  }\n": types.DeleteSshIdentityDocument,
    "\n  mutation DeleteSshKey($id: ID!) {\n    deleteSshKey(id: $id)\n  }\n": types.DeleteSshKeyDocument,
    "\n  mutation DeleteSshUser($id: ID!) {\n    deleteSshUser(id: $id)\n  }\n": types.DeleteSshUserDocument,
    "\n  mutation DeleteSubdomain($id: ID!) {\n    deleteSubdomain(id: $id)\n  }\n": types.DeleteSubdomainDocument,
    "\n  mutation DeleteSystemUser($id: ID!) {\n    deleteSystemUser(id: $id)\n  }\n": types.DeleteSystemUserDocument,
    "\n  query Domain($id: ID!) {\n    domain(id: $id) {\n      id\n      kind\n      name\n      unicodeName\n      idRegistrar\n      registrarName\n      idClient\n      clientName\n      expiresOn\n      daysToExpiry\n      priceCents\n      invoiceFrequency\n      paymentTermsDays\n      autoRenew\n      notes\n      createdAt\n      updatedAt\n      subdomains {\n        id\n        idDomain\n        label\n        fqdn\n        unicodeFqdn\n        environment\n        notes\n        services {\n          id\n          idSubdomain\n          name\n          port\n          idServer\n          server {\n            id\n            name\n            datacenterName\n          }\n          host\n          url\n          version\n          repositoryUrl\n          priceCents\n          invoiceFrequency\n          paymentTermsDays\n          notes\n          credentials {\n            id\n            kind\n            label\n            url\n            username\n            secretId\n            notes\n          }\n        }\n        databaseUsers {\n          id\n          idAppDatabase\n          databaseName\n          idDbInstance\n          instanceName\n          engine\n          username\n          authDatabase\n          hostPattern\n          roles\n          unknownRoles\n          hasPassword\n          secretId\n          notes\n        }\n      }\n    }\n  }\n": types.DomainDocument,
    "\n  query DomainExport(\n    $search: String\n    $filter: DomainFilter\n    $sort: [DomainSort!]\n    $limit: Int\n    $offset: Int\n    $idClient: ID\n    $idRegistrar: ID\n    $expiringWithinDays: Int\n  ) {\n    domains(\n      search: $search\n      filter: $filter\n      sort: $sort\n      limit: $limit\n      offset: $offset\n      idClient: $idClient\n      idRegistrar: $idRegistrar\n      expiringWithinDays: $expiringWithinDays\n    ) {\n      total\n      items {\n        id\n        name\n        unicodeName\n        registrarName\n        clientName\n        expiresOn\n        priceCents\n        invoiceFrequency\n        paymentTermsDays\n        autoRenew\n        notes\n      }\n    }\n  }\n": types.DomainExportDocument,
    "\n  query Domains(\n    $search: String\n    $filter: DomainFilter\n    $sort: [DomainSort!]\n    $limit: Int\n    $offset: Int\n    $idClient: ID\n    $idRegistrar: ID\n    $expiringWithinDays: Int\n  ) {\n    domains(\n      search: $search\n      filter: $filter\n      sort: $sort\n      limit: $limit\n      offset: $offset\n      idClient: $idClient\n      idRegistrar: $idRegistrar\n      expiringWithinDays: $expiringWithinDays\n    ) {\n      total\n      items {\n        id\n        name\n        unicodeName\n        idRegistrar\n        registrarName\n        idClient\n        clientName\n        expiresOn\n        daysToExpiry\n        priceCents\n        invoiceFrequency\n      }\n    }\n  }\n": types.DomainsDocument,
    "\n  query EngineStats($engine: DbEngine!) {\n    engineStats(engine: $engine) {\n      instances\n      nodes\n      datacenters\n      accounts\n      clients\n      versions {\n        version\n        instances\n      }\n      appDatabases {\n        engine\n        environment\n        databases\n        users\n      }\n    }\n  }\n": types.EngineStatsDocument,
    "\n  query GeoRegionSearch($query: String!) {\n    geoRegionSearch(query: $query) {\n      name\n      latitude\n      longitude\n    }\n  }\n": types.GeoRegionSearchDocument,
    "\n  query GlobalStats {\n    globalStats {\n      clients {\n        active\n        archived\n      }\n      domains\n      subdomains\n      services\n      datacenters\n      instances {\n        engine\n        instances\n        nodes\n      }\n      appDatabases {\n        engine\n        environment\n        databases\n        users\n      }\n      expiry {\n        expired\n        within30Days\n        within60Days\n        within90Days\n      }\n      staleCredentials {\n        total\n        byPurpose {\n          purpose\n          count\n        }\n      }\n      revenue {\n        yearlyCents\n        oneOffCents\n        byRegistrar {\n          id\n          name\n          domains\n          yearlyCents\n          oneOffCents\n        }\n        topClients {\n          id\n          legalName\n          yearlyCents\n          oneOffCents\n        }\n      }\n    }\n  }\n": types.GlobalStatsDocument,
    "\n  query Gpus {\n    gpus(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n": types.GpusDocument,
    "\n  query InstanceDatabases($id: ID!) {\n    dbInstance(id: $id) {\n      id\n      name\n      engine\n      topology\n      appDatabases {\n        id\n        name\n        users {\n          id\n          username\n        }\n      }\n    }\n  }\n": types.InstanceDatabasesDocument,
    "\n  query IsoImageOptions {\n    isoImages(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n": types.IsoImageOptionsDocument,
    "\n  query IsoImages {\n    isoImages(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n        imageDataUrl\n      }\n    }\n  }\n": types.IsoImagesDocument,
    "\n  mutation KnockServer($idServer: ID!, $sequence: KnockSequenceKind!) {\n    knockServer(idServer: $idServer, sequence: $sequence)\n  }\n": types.KnockServerDocument,
    "\n  query LanDomains($filter: DomainFilter, $sort: [DomainSort!], $limit: Int, $offset: Int) {\n    domains(kind: LAN, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        unicodeName\n        idClient\n        clientName\n      }\n    }\n  }\n": types.LanDomainsDocument,
    "\n  mutation LinkSubdomainDatabaseUser($idSubdomain: ID!, $idAppDatabaseUser: ID!) {\n    linkSubdomainDatabaseUser(idSubdomain: $idSubdomain, idAppDatabaseUser: $idAppDatabaseUser)\n  }\n": types.LinkSubdomainDatabaseUserDocument,
    "\n  query Me {\n    me {\n      email\n    }\n  }\n": types.MeDocument,
    "\n  query NodeServers($idDatacenter: ID!) {\n    servers(idDatacenter: $idDatacenter, sort: [{ field: NAME }], limit: 100) {\n      items {\n        id\n        name\n        privateIpv4\n        privateIpv6\n        publicIpv4\n        publicIpv6\n        floatingIps\n      }\n      total\n    }\n  }\n": types.NodeServersDocument,
    "\n  query PageNote($page: String!) {\n    pageNote(page: $page) {\n      page\n      body\n    }\n  }\n": types.PageNoteDocument,
    "\n  query ProviderServers($idDatacenterProvider: ID!, $filter: ServerFilter, $sort: [ServerSort!], $limit: Int, $offset: Int) {\n    servers(idDatacenterProvider: $idDatacenterProvider, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      items {\n        id\n        name\n        notes\n        idDatacenter\n        datacenterName\n        publicIpv4\n        publicIpv6\n        privateIpv4\n        privateIpv6\n        floatingIps\n        cpuCount\n        ramGb\n        disks {\n          sizeGb\n          technology\n        }\n        raidGroups {\n          kind\n          level\n          disks {\n            sizeGb\n            technology\n          }\n        }\n        isoImage {\n          id\n          name\n          imageDataUrl\n        }\n        createdAt\n      }\n      total\n    }\n  }\n": types.ProviderServersDocument,
    "\n  query Registrar($id: ID!) {\n    registrar(id: $id) {\n      id\n      name\n      websiteUrl\n      iconDataUrl\n    }\n  }\n": types.RegistrarDocument,
    "\n  query RegistrarIcons {\n    registrars(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      items {\n        id\n        iconDataUrl\n      }\n    }\n  }\n": types.RegistrarIconsDocument,
    "\n  query RegistrarOptions($search: String) {\n    registrars(limit: 100, sort: [{ field: NAME, direction: ASC }], search: $search) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n": types.RegistrarOptionsDocument,
    "\n  query Registrars($search: String, $filter: RegistrarFilter, $sort: [RegistrarSort!], $limit: Int, $offset: Int) {\n    registrars(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        websiteUrl\n        iconDataUrl\n        createdAt\n      }\n    }\n  }\n": types.RegistrarsDocument,
    "\n  mutation RequestEmailChange($newEmail: String!, $currentPassword: String!) {\n    requestEmailChange(newEmail: $newEmail, currentPassword: $currentPassword)\n  }\n": types.RequestEmailChangeDocument,
    "\n  mutation RevealSecret($id: ID!) {\n    revealSecret(id: $id)\n  }\n": types.RevealSecretDocument,
    "\n  mutation SaveDatacenterDetailMapView($id: ID!, $view: DatacenterMapViewInput!) {\n    saveDatacenterDetailMapView(id: $id, view: $view)\n  }\n": types.SaveDatacenterDetailMapViewDocument,
    "\n  mutation SaveDatacenterMapView($view: DatacenterMapViewInput!) {\n    saveDatacenterMapView(view: $view)\n  }\n": types.SaveDatacenterMapViewDocument,
    "\n  mutation SavePageNote($page: String!, $body: String!) {\n    savePageNote(page: $page, body: $body) {\n      page\n      body\n    }\n  }\n": types.SavePageNoteDocument,
    "\n  query ServerHardware($id: ID!) {\n    server(id: $id) {\n      id\n      createdAt\n      publicReverseDns {\n        address\n        name\n      }\n      model\n      cpuKind\n      cpuModel\n      cpuCount\n      cpuCores\n      cpuThreads\n      ramGb\n      disks {\n        sizeGb\n        technology\n        model\n        nvmeGen\n        sataSpeedMbps\n      }\n      raidGroups {\n        kind\n        level\n        disks {\n          sizeGb\n          technology\n          model\n          nvmeGen\n          sataSpeedMbps\n        }\n      }\n      networkCards {\n        ports\n        speedMbps\n        model\n      }\n      gpus {\n        idGpu\n        name\n        quantity\n      }\n      monthlyPriceCents\n      monthlyPriceCurrency\n      renewalMonths\n      isoImage {\n        id\n        name\n      }\n    }\n  }\n": types.ServerHardwareDocument,
    "\n  query ServerOptions {\n    servers(sort: [{ field: DATACENTER_NAME }, { field: NAME }], limit: 100) {\n      items {\n        id\n        name\n        datacenterName\n      }\n      total\n    }\n  }\n": types.ServerOptionsDocument,
    "\n  query Servers($idDatacenter: ID!, $filter: ServerFilter, $sort: [ServerSort!], $limit: Int, $offset: Int) {\n    servers(idDatacenter: $idDatacenter, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      items {\n        id\n        name\n        notes\n        idDatacenter\n        datacenterName\n        publicIpv4\n        publicIpv6\n        privateIpv4\n        privateIpv6\n        floatingIps\n        cpuCount\n        ramGb\n        disks {\n          sizeGb\n          technology\n        }\n        raidGroups {\n          kind\n          level\n          disks {\n            sizeGb\n            technology\n          }\n        }\n        isoImage {\n          id\n          name\n          imageDataUrl\n        }\n        createdAt\n      }\n      total\n    }\n  }\n": types.ServersDocument,
    "\n  query Session {\n    session {\n      expiresAt\n    }\n  }\n": types.SessionDocument,
    "\n  mutation SetSshAddresses($idServer: ID!, $addresses: [SshAddressInput!]!) {\n    setSshAddresses(idServer: $idServer, addresses: $addresses) {\n      id\n    }\n  }\n": types.SetSshAddressesDocument,
    "\n  mutation SetSshEndpoint($idServer: ID!, $input: SshEndpointInput!) {\n    setSshEndpoint(idServer: $idServer, input: $input) {\n      idServer\n    }\n  }\n": types.SetSshEndpointDocument,
    "\n  mutation SetSshUserIdentities($idSshUser: ID!, $idIdentities: [ID!]!) {\n    setSshUserIdentities(idSshUser: $idSshUser, idIdentities: $idIdentities) {\n      id\n    }\n  }\n": types.SetSshUserIdentitiesDocument,
    "\n  query SshIdentities($search: String, $limit: Int, $offset: Int) {\n    sshIdentities(search: $search, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        kind\n        label\n        publicKey\n        certificate\n        location\n        privateKeySecretId\n        passphraseSecretId\n        pinSecretId\n        userCount\n      }\n    }\n  }\n": types.SshIdentitiesDocument,
    "\n  query SshIdentityOptions($search: String) {\n    sshIdentities(search: $search, limit: 100) {\n      total\n      items {\n        id\n        label\n      }\n    }\n  }\n": types.SshIdentityOptionsDocument,
    "\n  query SshJumpUsers($idServer: ID!) {\n    sshJumpUsers(idServer: $idServer) {\n      idUser\n      username\n      serverName\n      datacenterName\n    }\n  }\n": types.SshJumpUsersDocument,
    "\n  query SshServer($id: ID!) {\n    server(id: $id) {\n      id\n      idDatacenter\n      datacenterName\n      name\n      notes\n      publicIpv4\n      publicIpv6\n      publicReverseDns {\n        address\n        name\n      }\n      privateIpv4\n      privateIpv6\n      floatingIps\n      model\n      cpuKind\n      cpuModel\n      cpuCount\n      cpuCores\n      cpuThreads\n      ramGb\n      disks {\n        sizeGb\n        technology\n        model\n        nvmeGen\n        sataSpeedMbps\n      }\n      raidGroups {\n        kind\n        level\n        disks {\n          sizeGb\n          technology\n          model\n          nvmeGen\n          sataSpeedMbps\n        }\n      }\n      networkCards {\n        ports\n        speedMbps\n        model\n      }\n      gpus {\n        idGpu\n        name\n        quantity\n      }\n      monthlyPriceCents\n      monthlyPriceCurrency\n      renewalMonths\n      nextRenewalOn\n      isoImage {\n        id\n        name\n        imageDataUrl\n      }\n      sshEndpoint {\n        host\n        port\n        knockSequence {\n          port\n          protocol\n        }\n        knockCloseSequence {\n          port\n          protocol\n        }\n        knockDelayMs\n        knockOpenSeconds\n        idJumpUser\n        jumps {\n          idServer\n          serverName\n          idUser\n          username\n          host\n          port\n          keyLocations\n          knockSequence {\n            port\n            protocol\n          }\n          knockCloseSequence {\n            port\n            protocol\n          }\n          knockDelayMs\n        }\n      }\n      sshAddresses {\n        id\n        label\n        host\n        port\n      }\n      sshHostKeys {\n        id\n        publicKey\n        keyType\n        fingerprint\n      }\n      systemUsers {\n        id\n        username\n        shell\n        notes\n        passwordSecretId\n      }\n      sshUsers {\n        id\n        username\n        logins {\n          id\n          methods\n          passwordSecretId\n          otpSecretId\n          notes\n        }\n        keys {\n          id\n          kind\n          label\n          publicKey\n          certificate\n          location\n          privateKeySecretId\n          passphraseSecretId\n          pinSecretId\n        }\n        identities {\n          id\n          kind\n          label\n          location\n        }\n      }\n    }\n  }\n": types.SshServerDocument,
    "\n  mutation UnarchiveClient($id: ID!) {\n    unarchiveClient(id: $id) {\n      id\n      archivedAt\n    }\n  }\n": types.UnarchiveClientDocument,
    "\n  mutation UnlinkSubdomainDatabaseUser($idSubdomain: ID!, $idAppDatabaseUser: ID!) {\n    unlinkSubdomainDatabaseUser(idSubdomain: $idSubdomain, idAppDatabaseUser: $idAppDatabaseUser)\n  }\n": types.UnlinkSubdomainDatabaseUserDocument,
    "\n  mutation UpdateAppDatabase($id: ID!, $input: AppDatabaseUpdateInput!) {\n    updateAppDatabase(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateAppDatabaseDocument,
    "\n  mutation UpdateAppDatabaseUser($id: ID!, $input: AppDatabaseUserUpdateInput!) {\n    updateAppDatabaseUser(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateAppDatabaseUserDocument,
    "\n  mutation UpdateClient($id: ID!, $input: ClientUpdateInput!) {\n    updateClient(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateClientDocument,
    "\n  mutation UpdateClientNote($id: ID!, $body: String!) {\n    updateClientNote(id: $id, body: $body) {\n      id\n    }\n  }\n": types.UpdateClientNoteDocument,
    "\n  mutation UpdateDatacenter($id: ID!, $input: DatacenterUpdateInput!) {\n    updateDatacenter(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateDatacenterDocument,
    "\n  mutation UpdateDatacenterProvider($id: ID!, $input: DatacenterProviderUpdateInput!) {\n    updateDatacenterProvider(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateDatacenterProviderDocument,
    "\n  mutation UpdateDbAccount($id: ID!, $input: DbAccountUpdateInput!) {\n    updateDbAccount(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateDbAccountDocument,
    "\n  mutation UpdateDbInstance($id: ID!, $input: DbInstanceUpdateInput!) {\n    updateDbInstance(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateDbInstanceDocument,
    "\n  mutation UpdateDomain($id: ID!, $input: DomainUpdateInput!) {\n    updateDomain(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateDomainDocument,
    "\n  mutation UpdateGpu($id: ID!, $input: GpuInput!) {\n    updateGpu(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateGpuDocument,
    "\n  mutation UpdateIsoImage($id: ID!, $input: IsoImageUpdateInput!) {\n    updateIsoImage(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateIsoImageDocument,
    "\n  mutation UpdateLanDomain($id: ID!, $input: LanDomainUpdateInput!) {\n    updateLanDomain(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateLanDomainDocument,
    "\n  mutation UpdateRegistrar($id: ID!, $input: RegistrarUpdateInput!) {\n    updateRegistrar(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateRegistrarDocument,
    "\n  mutation UpdateServer($id: ID!, $input: ServerUpdateInput!) {\n    updateServer(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateServerDocument,
    "\n  mutation UpdateService($id: ID!, $input: ServiceUpdateInput!) {\n    updateService(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateServiceDocument,
    "\n  mutation UpdateServiceCredential($id: ID!, $input: ServiceCredentialUpdateInput!) {\n    updateServiceCredential(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateServiceCredentialDocument,
    "\n  mutation UpdateSshIdentity($id: ID!, $input: SshKeyUpdateInput!) {\n    updateSshIdentity(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateSshIdentityDocument,
    "\n  mutation UpdateSshKey($id: ID!, $input: SshKeyUpdateInput!) {\n    updateSshKey(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateSshKeyDocument,
    "\n  mutation UpdateSshUser($id: ID!, $input: SshUserUpdateInput!) {\n    updateSshUser(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateSshUserDocument,
    "\n  mutation UpdateSubdomain($id: ID!, $input: SubdomainUpdateInput!) {\n    updateSubdomain(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateSubdomainDocument,
    "\n  mutation UpdateSystemUser($id: ID!, $input: SystemUserUpdateInput!) {\n    updateSystemUser(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateSystemUserDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = graphql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function graphql(source: string): unknown;

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation AddClientNote($idClient: ID!, $body: String!) {\n    addClientNote(idClient: $idClient, body: $body) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation AddClientNote($idClient: ID!, $body: String!) {\n    addClientNote(idClient: $idClient, body: $body) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation AddSshHostKey($idServer: ID!, $publicKey: String!) {\n    addSshHostKey(idServer: $idServer, publicKey: $publicKey) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation AddSshHostKey($idServer: ID!, $publicKey: String!) {\n    addSshHostKey(idServer: $idServer, publicKey: $publicKey) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query AppDatabaseUserConnection($id: ID!) {\n    appDatabaseUser(id: $id) {\n      id\n      username\n      authDatabase\n      hostPattern\n      roles\n      secretId\n      appDatabase {\n        name\n        instance {\n          engine\n          topology\n          replicaSetName\n          tls\n          srvHost\n          params\n          nodes {\n            host\n            port\n            position\n            nodeRole\n          }\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query AppDatabaseUserConnection($id: ID!) {\n    appDatabaseUser(id: $id) {\n      id\n      username\n      authDatabase\n      hostPattern\n      roles\n      secretId\n      appDatabase {\n        name\n        instance {\n          engine\n          topology\n          replicaSetName\n          tls\n          srvHost\n          params\n          nodes {\n            host\n            port\n            position\n            nodeRole\n          }\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ArchiveClient($id: ID!) {\n    archiveClient(id: $id) {\n      id\n      archivedAt\n    }\n  }\n"): (typeof documents)["\n  mutation ArchiveClient($id: ID!) {\n    archiveClient(id: $id) {\n      id\n      archivedAt\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query AuditActions {\n    auditActions\n  }\n"): (typeof documents)["\n  query AuditActions {\n    auditActions\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query AuditEvents($filter: AuditEventFilter, $sort: [AuditEventSort!], $limit: Int, $offset: Int) {\n    auditEvents(filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        occurredAt\n        action\n        entityType\n        entityId\n        ip\n        userAgent\n        detail\n      }\n    }\n  }\n"): (typeof documents)["\n  query AuditEvents($filter: AuditEventFilter, $sort: [AuditEventSort!], $limit: Int, $offset: Int) {\n    auditEvents(filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        occurredAt\n        action\n        entityType\n        entityId\n        ip\n        userAgent\n        detail\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {\n    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {\n      endedSessions\n      signedOut\n    }\n  }\n"): (typeof documents)["\n  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {\n    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {\n      endedSessions\n      signedOut\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Client($id: ID!) {\n    client(id: $id) {\n      id\n      legalName\n      tradingName\n      vatNumber\n      taxCode\n      addressLine\n      postalCode\n      city\n      province\n      countryCode\n      email\n      phone\n      pec\n      sdiCode\n      billingEmail\n      billingAddressLine\n      billingPostalCode\n      billingCity\n      billingProvince\n      billingCountryCode\n      iban\n      contactName\n      contactPhone\n      contactEmail\n      archivedAt\n      createdAt\n      updatedAt\n      notes {\n        id\n        body\n        createdAt\n        updatedAt\n      }\n      domains {\n        id\n        kind\n        name\n        unicodeName\n        expiresOn\n        daysToExpiry\n      }\n    }\n  }\n"): (typeof documents)["\n  query Client($id: ID!) {\n    client(id: $id) {\n      id\n      legalName\n      tradingName\n      vatNumber\n      taxCode\n      addressLine\n      postalCode\n      city\n      province\n      countryCode\n      email\n      phone\n      pec\n      sdiCode\n      billingEmail\n      billingAddressLine\n      billingPostalCode\n      billingCity\n      billingProvince\n      billingCountryCode\n      iban\n      contactName\n      contactPhone\n      contactEmail\n      archivedAt\n      createdAt\n      updatedAt\n      notes {\n        id\n        body\n        createdAt\n        updatedAt\n      }\n      domains {\n        id\n        kind\n        name\n        unicodeName\n        expiresOn\n        daysToExpiry\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query ClientExport(\n    $search: String\n    $filter: ClientFilter\n    $sort: [ClientSort!]\n    $limit: Int\n    $offset: Int\n    $includeArchived: Boolean\n  ) {\n    clients(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset, includeArchived: $includeArchived) {\n      total\n      items {\n        id\n        legalName\n        tradingName\n        vatNumber\n        taxCode\n        addressLine\n        postalCode\n        city\n        province\n        countryCode\n        email\n        phone\n        pec\n        sdiCode\n        billingEmail\n        billingAddressLine\n        billingPostalCode\n        billingCity\n        billingProvince\n        billingCountryCode\n        iban\n        contactName\n        contactPhone\n        contactEmail\n        archivedAt\n        createdAt\n      }\n    }\n  }\n"): (typeof documents)["\n  query ClientExport(\n    $search: String\n    $filter: ClientFilter\n    $sort: [ClientSort!]\n    $limit: Int\n    $offset: Int\n    $includeArchived: Boolean\n  ) {\n    clients(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset, includeArchived: $includeArchived) {\n      total\n      items {\n        id\n        legalName\n        tradingName\n        vatNumber\n        taxCode\n        addressLine\n        postalCode\n        city\n        province\n        countryCode\n        email\n        phone\n        pec\n        sdiCode\n        billingEmail\n        billingAddressLine\n        billingPostalCode\n        billingCity\n        billingProvince\n        billingCountryCode\n        iban\n        contactName\n        contactPhone\n        contactEmail\n        archivedAt\n        createdAt\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query ClientHeading($id: ID!) {\n    client(id: $id) {\n      id\n      legalName\n    }\n  }\n"): (typeof documents)["\n  query ClientHeading($id: ID!) {\n    client(id: $id) {\n      id\n      legalName\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query ClientOptions($includeArchived: Boolean, $search: String) {\n    clients(limit: 100, sort: [{ field: LEGAL_NAME, direction: ASC }], includeArchived: $includeArchived, search: $search) {\n      total\n      items {\n        id\n        legalName\n      }\n    }\n  }\n"): (typeof documents)["\n  query ClientOptions($includeArchived: Boolean, $search: String) {\n    clients(limit: 100, sort: [{ field: LEGAL_NAME, direction: ASC }], includeArchived: $includeArchived, search: $search) {\n      total\n      items {\n        id\n        legalName\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query ClientStatistics($id: ID!) {\n    clientStats(id: $id) {\n      domains\n      subdomains\n      services\n      notes\n      yearlyCents\n      oneOffCents\n      nextExpiry {\n        domainId\n        domainName\n        expiresOn\n        daysToExpiry\n      }\n      appDatabases {\n        engine\n        environment\n        databases\n        users\n      }\n    }\n  }\n"): (typeof documents)["\n  query ClientStatistics($id: ID!) {\n    clientStats(id: $id) {\n      domains\n      subdomains\n      services\n      notes\n      yearlyCents\n      oneOffCents\n      nextExpiry {\n        domainId\n        domainName\n        expiresOn\n        daysToExpiry\n      }\n      appDatabases {\n        engine\n        environment\n        databases\n        users\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Clients(\n    $search: String\n    $filter: ClientFilter\n    $sort: [ClientSort!]\n    $limit: Int\n    $offset: Int\n    $includeArchived: Boolean\n  ) {\n    clients(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset, includeArchived: $includeArchived) {\n      total\n      items {\n        id\n        legalName\n        tradingName\n        city\n        email\n        archivedAt\n        createdAt\n      }\n    }\n  }\n"): (typeof documents)["\n  query Clients(\n    $search: String\n    $filter: ClientFilter\n    $sort: [ClientSort!]\n    $limit: Int\n    $offset: Int\n    $includeArchived: Boolean\n  ) {\n    clients(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset, includeArchived: $includeArchived) {\n      total\n      items {\n        id\n        legalName\n        tradingName\n        city\n        email\n        archivedAt\n        createdAt\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ConfirmPassword($password: String!) {\n    confirmPassword(password: $password)\n  }\n"): (typeof documents)["\n  mutation ConfirmPassword($password: String!) {\n    confirmPassword(password: $password)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateAppDatabase($input: AppDatabaseInput!) {\n    createAppDatabase(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateAppDatabase($input: AppDatabaseInput!) {\n    createAppDatabase(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateAppDatabaseUser($input: AppDatabaseUserInput!) {\n    createAppDatabaseUser(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateAppDatabaseUser($input: AppDatabaseUserInput!) {\n    createAppDatabaseUser(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateClient($input: ClientInput!) {\n    createClient(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateClient($input: ClientInput!) {\n    createClient(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateDatacenter($input: DatacenterInput!) {\n    createDatacenter(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateDatacenter($input: DatacenterInput!) {\n    createDatacenter(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateDatacenterProvider($input: DatacenterProviderInput!) {\n    createDatacenterProvider(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateDatacenterProvider($input: DatacenterProviderInput!) {\n    createDatacenterProvider(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateDbAccount($input: DbAccountInput!) {\n    createDbAccount(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateDbAccount($input: DbAccountInput!) {\n    createDbAccount(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateDbInstance($input: DbInstanceInput!) {\n    createDbInstance(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateDbInstance($input: DbInstanceInput!) {\n    createDbInstance(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateDomain($input: DomainInput!) {\n    createDomain(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateDomain($input: DomainInput!) {\n    createDomain(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateGpu($input: GpuInput!) {\n    createGpu(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateGpu($input: GpuInput!) {\n    createGpu(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateIsoImage($input: IsoImageInput!) {\n    createIsoImage(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateIsoImage($input: IsoImageInput!) {\n    createIsoImage(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateLanDomain($input: LanDomainInput!) {\n    createLanDomain(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateLanDomain($input: LanDomainInput!) {\n    createLanDomain(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateRegistrar($input: RegistrarInput!) {\n    createRegistrar(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateRegistrar($input: RegistrarInput!) {\n    createRegistrar(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateServer($input: ServerInput!) {\n    createServer(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateServer($input: ServerInput!) {\n    createServer(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateService($input: ServiceInput!) {\n    createService(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateService($input: ServiceInput!) {\n    createService(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateServiceCredential($idService: ID!, $input: ServiceCredentialInput!) {\n    createServiceCredential(idService: $idService, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateServiceCredential($idService: ID!, $input: ServiceCredentialInput!) {\n    createServiceCredential(idService: $idService, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateSshIdentity($input: SshKeyInput!) {\n    createSshIdentity(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateSshIdentity($input: SshKeyInput!) {\n    createSshIdentity(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateSshKey($idSshUser: ID!, $input: SshKeyInput!) {\n    createSshKey(idSshUser: $idSshUser, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateSshKey($idSshUser: ID!, $input: SshKeyInput!) {\n    createSshKey(idSshUser: $idSshUser, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateSshUser($input: SshUserInput!) {\n    createSshUser(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateSshUser($input: SshUserInput!) {\n    createSshUser(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateSubdomain($input: SubdomainInput!) {\n    createSubdomain(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateSubdomain($input: SubdomainInput!) {\n    createSubdomain(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateSystemUser($input: SystemUserInput!) {\n    createSystemUser(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateSystemUser($input: SystemUserInput!) {\n    createSystemUser(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Datacenter($id: ID!) {\n    datacenter(id: $id) {\n      id\n      name\n      idDatacenterProvider\n      providerName\n      region\n      geoRegion {\n        name\n        latitude\n        longitude\n      }\n      notes\n      mapView {\n        latitude\n        longitude\n        zoom\n      }\n      createdAt\n      updatedAt\n    }\n  }\n"): (typeof documents)["\n  query Datacenter($id: ID!) {\n    datacenter(id: $id) {\n      id\n      name\n      idDatacenterProvider\n      providerName\n      region\n      geoRegion {\n        name\n        latitude\n        longitude\n      }\n      notes\n      mapView {\n        latitude\n        longitude\n        zoom\n      }\n      createdAt\n      updatedAt\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DatacenterMap {\n    datacenterMap {\n      view {\n        latitude\n        longitude\n        zoom\n      }\n      locations {\n        id\n        name\n        idDatacenterProvider\n        providerName\n        providerColor\n        geoRegion {\n          name\n          latitude\n          longitude\n        }\n        servers\n      }\n    }\n  }\n"): (typeof documents)["\n  query DatacenterMap {\n    datacenterMap {\n      view {\n        latitude\n        longitude\n        zoom\n      }\n      locations {\n        id\n        name\n        idDatacenterProvider\n        providerName\n        providerColor\n        geoRegion {\n          name\n          latitude\n          longitude\n        }\n        servers\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DatacenterOptions {\n    datacenters(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n"): (typeof documents)["\n  query DatacenterOptions {\n    datacenters(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DatacenterProvider($id: ID!) {\n    datacenterProvider(id: $id) {\n      id\n      name\n      websiteUrl\n      username\n      secretId\n      logoDataUrl\n      color\n    }\n  }\n"): (typeof documents)["\n  query DatacenterProvider($id: ID!) {\n    datacenterProvider(id: $id) {\n      id\n      name\n      websiteUrl\n      username\n      secretId\n      logoDataUrl\n      color\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DatacenterProviderLogos {\n    datacenterProviders(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      items {\n        id\n        logoDataUrl\n        color\n      }\n    }\n  }\n"): (typeof documents)["\n  query DatacenterProviderLogos {\n    datacenterProviders(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      items {\n        id\n        logoDataUrl\n        color\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DatacenterProviderOptions {\n    datacenterProviders(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n"): (typeof documents)["\n  query DatacenterProviderOptions {\n    datacenterProviders(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DatacenterProviders(\n    $search: String\n    $filter: DatacenterProviderFilter\n    $sort: [DatacenterProviderSort!]\n    $limit: Int\n    $offset: Int\n  ) {\n    datacenterProviders(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        websiteUrl\n        username\n        secretId\n        logoDataUrl\n        createdAt\n      }\n    }\n  }\n"): (typeof documents)["\n  query DatacenterProviders(\n    $search: String\n    $filter: DatacenterProviderFilter\n    $sort: [DatacenterProviderSort!]\n    $limit: Int\n    $offset: Int\n  ) {\n    datacenterProviders(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        websiteUrl\n        username\n        secretId\n        logoDataUrl\n        createdAt\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Datacenters($search: String, $filter: DatacenterFilter, $sort: [DatacenterSort!], $limit: Int, $offset: Int) {\n    datacenters(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        idDatacenterProvider\n        providerName\n        region\n        geoRegion {\n          name\n          latitude\n          longitude\n        }\n        createdAt\n      }\n    }\n  }\n"): (typeof documents)["\n  query Datacenters($search: String, $filter: DatacenterFilter, $sort: [DatacenterSort!], $limit: Int, $offset: Int) {\n    datacenters(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        idDatacenterProvider\n        providerName\n        region\n        geoRegion {\n          name\n          latitude\n          longitude\n        }\n        createdAt\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DbAccountConnection($id: ID!) {\n    dbAccount(id: $id) {\n      id\n      username\n      authDatabase\n      hostPattern\n      roles\n      secretId\n      instance {\n        engine\n        topology\n        replicaSetName\n        tls\n        srvHost\n        params\n        nodes {\n          host\n          port\n          position\n          nodeRole\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query DbAccountConnection($id: ID!) {\n    dbAccount(id: $id) {\n      id\n      username\n      authDatabase\n      hostPattern\n      roles\n      secretId\n      instance {\n        engine\n        topology\n        replicaSetName\n        tls\n        srvHost\n        params\n        nodes {\n          host\n          port\n          position\n          nodeRole\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DbInstance($id: ID!) {\n    dbInstance(id: $id) {\n      id\n      engine\n      name\n      version\n      topology\n      replicaSetName\n      environments\n      tls\n      srvHost\n      params\n      notes\n      createdAt\n      updatedAt\n      nodes {\n        id\n        idDatacenter\n        datacenterName\n        idServer\n        serverName\n        addresses {\n          host\n          port\n          customHost\n          customPort\n        }\n        nodeRole\n      }\n      accounts {\n        id\n        idDbInstance\n        username\n        authDatabase\n        hostPattern\n        roles\n        hasPassword\n        secretId\n        knownRoles\n        unknownRoles\n        notes\n        createdAt\n        updatedAt\n      }\n      appDatabases {\n        id\n        idDbInstance\n        name\n        subdomains {\n          id\n          idDomain\n          fqdn\n          unicodeFqdn\n        }\n        users {\n          id\n          idAppDatabase\n          username\n          authDatabase\n          hostPattern\n          roles\n          hasPassword\n          secretId\n          knownRoles\n          unknownRoles\n          notes\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query DbInstance($id: ID!) {\n    dbInstance(id: $id) {\n      id\n      engine\n      name\n      version\n      topology\n      replicaSetName\n      environments\n      tls\n      srvHost\n      params\n      notes\n      createdAt\n      updatedAt\n      nodes {\n        id\n        idDatacenter\n        datacenterName\n        idServer\n        serverName\n        addresses {\n          host\n          port\n          customHost\n          customPort\n        }\n        nodeRole\n      }\n      accounts {\n        id\n        idDbInstance\n        username\n        authDatabase\n        hostPattern\n        roles\n        hasPassword\n        secretId\n        knownRoles\n        unknownRoles\n        notes\n        createdAt\n        updatedAt\n      }\n      appDatabases {\n        id\n        idDbInstance\n        name\n        subdomains {\n          id\n          idDomain\n          fqdn\n          unicodeFqdn\n        }\n        users {\n          id\n          idAppDatabase\n          username\n          authDatabase\n          hostPattern\n          roles\n          hasPassword\n          secretId\n          knownRoles\n          unknownRoles\n          notes\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DbInstanceOptions {\n    dbInstances(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n        engine\n      }\n    }\n  }\n"): (typeof documents)["\n  query DbInstanceOptions {\n    dbInstances(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n        engine\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DbInstances(\n    $search: String\n    $filter: DbInstanceFilter\n    $sort: [DbInstanceSort!]\n    $limit: Int\n    $offset: Int\n    $engine: DbEngine\n    $environment: Environment\n    $idDatacenter: ID\n    $idDatacenterProvider: ID\n  ) {\n    dbInstances(\n      search: $search\n      filter: $filter\n      sort: $sort\n      limit: $limit\n      offset: $offset\n      engine: $engine\n      environment: $environment\n      idDatacenter: $idDatacenter\n      idDatacenterProvider: $idDatacenterProvider\n    ) {\n      total\n      items {\n        id\n        engine\n        name\n        version\n        topology\n        environments\n        nodes {\n          id\n          idDatacenter\n          datacenterName\n        }\n        createdAt\n      }\n    }\n  }\n"): (typeof documents)["\n  query DbInstances(\n    $search: String\n    $filter: DbInstanceFilter\n    $sort: [DbInstanceSort!]\n    $limit: Int\n    $offset: Int\n    $engine: DbEngine\n    $environment: Environment\n    $idDatacenter: ID\n    $idDatacenterProvider: ID\n  ) {\n    dbInstances(\n      search: $search\n      filter: $filter\n      sort: $sort\n      limit: $limit\n      offset: $offset\n      engine: $engine\n      environment: $environment\n      idDatacenter: $idDatacenter\n      idDatacenterProvider: $idDatacenterProvider\n    ) {\n      total\n      items {\n        id\n        engine\n        name\n        version\n        topology\n        environments\n        nodes {\n          id\n          idDatacenter\n          datacenterName\n        }\n        createdAt\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteAppDatabase($id: ID!) {\n    deleteAppDatabase(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteAppDatabase($id: ID!) {\n    deleteAppDatabase(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteAppDatabaseUser($id: ID!) {\n    deleteAppDatabaseUser(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteAppDatabaseUser($id: ID!) {\n    deleteAppDatabaseUser(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteClient($id: ID!) {\n    deleteClient(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteClient($id: ID!) {\n    deleteClient(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteClientNote($id: ID!) {\n    deleteClientNote(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteClientNote($id: ID!) {\n    deleteClientNote(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteDatacenter($id: ID!) {\n    deleteDatacenter(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteDatacenter($id: ID!) {\n    deleteDatacenter(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteDatacenterProvider($id: ID!) {\n    deleteDatacenterProvider(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteDatacenterProvider($id: ID!) {\n    deleteDatacenterProvider(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteDbAccount($id: ID!) {\n    deleteDbAccount(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteDbAccount($id: ID!) {\n    deleteDbAccount(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteDbInstance($id: ID!) {\n    deleteDbInstance(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteDbInstance($id: ID!) {\n    deleteDbInstance(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteDomain($id: ID!) {\n    deleteDomain(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteDomain($id: ID!) {\n    deleteDomain(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteGpu($id: ID!) {\n    deleteGpu(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteGpu($id: ID!) {\n    deleteGpu(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteIsoImage($id: ID!) {\n    deleteIsoImage(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteIsoImage($id: ID!) {\n    deleteIsoImage(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteRegistrar($id: ID!) {\n    deleteRegistrar(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteRegistrar($id: ID!) {\n    deleteRegistrar(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteServer($id: ID!) {\n    deleteServer(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteServer($id: ID!) {\n    deleteServer(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteService($id: ID!) {\n    deleteService(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteService($id: ID!) {\n    deleteService(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteServiceCredential($id: ID!) {\n    deleteServiceCredential(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteServiceCredential($id: ID!) {\n    deleteServiceCredential(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteSshEndpoint($idServer: ID!) {\n    deleteSshEndpoint(idServer: $idServer)\n  }\n"): (typeof documents)["\n  mutation DeleteSshEndpoint($idServer: ID!) {\n    deleteSshEndpoint(idServer: $idServer)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteSshHostKey($id: ID!) {\n    deleteSshHostKey(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteSshHostKey($id: ID!) {\n    deleteSshHostKey(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteSshIdentity($id: ID!) {\n    deleteSshIdentity(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteSshIdentity($id: ID!) {\n    deleteSshIdentity(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteSshKey($id: ID!) {\n    deleteSshKey(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteSshKey($id: ID!) {\n    deleteSshKey(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteSshUser($id: ID!) {\n    deleteSshUser(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteSshUser($id: ID!) {\n    deleteSshUser(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteSubdomain($id: ID!) {\n    deleteSubdomain(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteSubdomain($id: ID!) {\n    deleteSubdomain(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteSystemUser($id: ID!) {\n    deleteSystemUser(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteSystemUser($id: ID!) {\n    deleteSystemUser(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Domain($id: ID!) {\n    domain(id: $id) {\n      id\n      kind\n      name\n      unicodeName\n      idRegistrar\n      registrarName\n      idClient\n      clientName\n      expiresOn\n      daysToExpiry\n      priceCents\n      invoiceFrequency\n      paymentTermsDays\n      autoRenew\n      notes\n      createdAt\n      updatedAt\n      subdomains {\n        id\n        idDomain\n        label\n        fqdn\n        unicodeFqdn\n        environment\n        notes\n        services {\n          id\n          idSubdomain\n          name\n          port\n          idServer\n          server {\n            id\n            name\n            datacenterName\n          }\n          host\n          url\n          version\n          repositoryUrl\n          priceCents\n          invoiceFrequency\n          paymentTermsDays\n          notes\n          credentials {\n            id\n            kind\n            label\n            url\n            username\n            secretId\n            notes\n          }\n        }\n        databaseUsers {\n          id\n          idAppDatabase\n          databaseName\n          idDbInstance\n          instanceName\n          engine\n          username\n          authDatabase\n          hostPattern\n          roles\n          unknownRoles\n          hasPassword\n          secretId\n          notes\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query Domain($id: ID!) {\n    domain(id: $id) {\n      id\n      kind\n      name\n      unicodeName\n      idRegistrar\n      registrarName\n      idClient\n      clientName\n      expiresOn\n      daysToExpiry\n      priceCents\n      invoiceFrequency\n      paymentTermsDays\n      autoRenew\n      notes\n      createdAt\n      updatedAt\n      subdomains {\n        id\n        idDomain\n        label\n        fqdn\n        unicodeFqdn\n        environment\n        notes\n        services {\n          id\n          idSubdomain\n          name\n          port\n          idServer\n          server {\n            id\n            name\n            datacenterName\n          }\n          host\n          url\n          version\n          repositoryUrl\n          priceCents\n          invoiceFrequency\n          paymentTermsDays\n          notes\n          credentials {\n            id\n            kind\n            label\n            url\n            username\n            secretId\n            notes\n          }\n        }\n        databaseUsers {\n          id\n          idAppDatabase\n          databaseName\n          idDbInstance\n          instanceName\n          engine\n          username\n          authDatabase\n          hostPattern\n          roles\n          unknownRoles\n          hasPassword\n          secretId\n          notes\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DomainExport(\n    $search: String\n    $filter: DomainFilter\n    $sort: [DomainSort!]\n    $limit: Int\n    $offset: Int\n    $idClient: ID\n    $idRegistrar: ID\n    $expiringWithinDays: Int\n  ) {\n    domains(\n      search: $search\n      filter: $filter\n      sort: $sort\n      limit: $limit\n      offset: $offset\n      idClient: $idClient\n      idRegistrar: $idRegistrar\n      expiringWithinDays: $expiringWithinDays\n    ) {\n      total\n      items {\n        id\n        name\n        unicodeName\n        registrarName\n        clientName\n        expiresOn\n        priceCents\n        invoiceFrequency\n        paymentTermsDays\n        autoRenew\n        notes\n      }\n    }\n  }\n"): (typeof documents)["\n  query DomainExport(\n    $search: String\n    $filter: DomainFilter\n    $sort: [DomainSort!]\n    $limit: Int\n    $offset: Int\n    $idClient: ID\n    $idRegistrar: ID\n    $expiringWithinDays: Int\n  ) {\n    domains(\n      search: $search\n      filter: $filter\n      sort: $sort\n      limit: $limit\n      offset: $offset\n      idClient: $idClient\n      idRegistrar: $idRegistrar\n      expiringWithinDays: $expiringWithinDays\n    ) {\n      total\n      items {\n        id\n        name\n        unicodeName\n        registrarName\n        clientName\n        expiresOn\n        priceCents\n        invoiceFrequency\n        paymentTermsDays\n        autoRenew\n        notes\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Domains(\n    $search: String\n    $filter: DomainFilter\n    $sort: [DomainSort!]\n    $limit: Int\n    $offset: Int\n    $idClient: ID\n    $idRegistrar: ID\n    $expiringWithinDays: Int\n  ) {\n    domains(\n      search: $search\n      filter: $filter\n      sort: $sort\n      limit: $limit\n      offset: $offset\n      idClient: $idClient\n      idRegistrar: $idRegistrar\n      expiringWithinDays: $expiringWithinDays\n    ) {\n      total\n      items {\n        id\n        name\n        unicodeName\n        idRegistrar\n        registrarName\n        idClient\n        clientName\n        expiresOn\n        daysToExpiry\n        priceCents\n        invoiceFrequency\n      }\n    }\n  }\n"): (typeof documents)["\n  query Domains(\n    $search: String\n    $filter: DomainFilter\n    $sort: [DomainSort!]\n    $limit: Int\n    $offset: Int\n    $idClient: ID\n    $idRegistrar: ID\n    $expiringWithinDays: Int\n  ) {\n    domains(\n      search: $search\n      filter: $filter\n      sort: $sort\n      limit: $limit\n      offset: $offset\n      idClient: $idClient\n      idRegistrar: $idRegistrar\n      expiringWithinDays: $expiringWithinDays\n    ) {\n      total\n      items {\n        id\n        name\n        unicodeName\n        idRegistrar\n        registrarName\n        idClient\n        clientName\n        expiresOn\n        daysToExpiry\n        priceCents\n        invoiceFrequency\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query EngineStats($engine: DbEngine!) {\n    engineStats(engine: $engine) {\n      instances\n      nodes\n      datacenters\n      accounts\n      clients\n      versions {\n        version\n        instances\n      }\n      appDatabases {\n        engine\n        environment\n        databases\n        users\n      }\n    }\n  }\n"): (typeof documents)["\n  query EngineStats($engine: DbEngine!) {\n    engineStats(engine: $engine) {\n      instances\n      nodes\n      datacenters\n      accounts\n      clients\n      versions {\n        version\n        instances\n      }\n      appDatabases {\n        engine\n        environment\n        databases\n        users\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query GeoRegionSearch($query: String!) {\n    geoRegionSearch(query: $query) {\n      name\n      latitude\n      longitude\n    }\n  }\n"): (typeof documents)["\n  query GeoRegionSearch($query: String!) {\n    geoRegionSearch(query: $query) {\n      name\n      latitude\n      longitude\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query GlobalStats {\n    globalStats {\n      clients {\n        active\n        archived\n      }\n      domains\n      subdomains\n      services\n      datacenters\n      instances {\n        engine\n        instances\n        nodes\n      }\n      appDatabases {\n        engine\n        environment\n        databases\n        users\n      }\n      expiry {\n        expired\n        within30Days\n        within60Days\n        within90Days\n      }\n      staleCredentials {\n        total\n        byPurpose {\n          purpose\n          count\n        }\n      }\n      revenue {\n        yearlyCents\n        oneOffCents\n        byRegistrar {\n          id\n          name\n          domains\n          yearlyCents\n          oneOffCents\n        }\n        topClients {\n          id\n          legalName\n          yearlyCents\n          oneOffCents\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query GlobalStats {\n    globalStats {\n      clients {\n        active\n        archived\n      }\n      domains\n      subdomains\n      services\n      datacenters\n      instances {\n        engine\n        instances\n        nodes\n      }\n      appDatabases {\n        engine\n        environment\n        databases\n        users\n      }\n      expiry {\n        expired\n        within30Days\n        within60Days\n        within90Days\n      }\n      staleCredentials {\n        total\n        byPurpose {\n          purpose\n          count\n        }\n      }\n      revenue {\n        yearlyCents\n        oneOffCents\n        byRegistrar {\n          id\n          name\n          domains\n          yearlyCents\n          oneOffCents\n        }\n        topClients {\n          id\n          legalName\n          yearlyCents\n          oneOffCents\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Gpus {\n    gpus(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n"): (typeof documents)["\n  query Gpus {\n    gpus(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query InstanceDatabases($id: ID!) {\n    dbInstance(id: $id) {\n      id\n      name\n      engine\n      topology\n      appDatabases {\n        id\n        name\n        users {\n          id\n          username\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query InstanceDatabases($id: ID!) {\n    dbInstance(id: $id) {\n      id\n      name\n      engine\n      topology\n      appDatabases {\n        id\n        name\n        users {\n          id\n          username\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query IsoImageOptions {\n    isoImages(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n"): (typeof documents)["\n  query IsoImageOptions {\n    isoImages(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query IsoImages {\n    isoImages(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n        imageDataUrl\n      }\n    }\n  }\n"): (typeof documents)["\n  query IsoImages {\n    isoImages(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      total\n      items {\n        id\n        name\n        imageDataUrl\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation KnockServer($idServer: ID!, $sequence: KnockSequenceKind!) {\n    knockServer(idServer: $idServer, sequence: $sequence)\n  }\n"): (typeof documents)["\n  mutation KnockServer($idServer: ID!, $sequence: KnockSequenceKind!) {\n    knockServer(idServer: $idServer, sequence: $sequence)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query LanDomains($filter: DomainFilter, $sort: [DomainSort!], $limit: Int, $offset: Int) {\n    domains(kind: LAN, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        unicodeName\n        idClient\n        clientName\n      }\n    }\n  }\n"): (typeof documents)["\n  query LanDomains($filter: DomainFilter, $sort: [DomainSort!], $limit: Int, $offset: Int) {\n    domains(kind: LAN, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        unicodeName\n        idClient\n        clientName\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation LinkSubdomainDatabaseUser($idSubdomain: ID!, $idAppDatabaseUser: ID!) {\n    linkSubdomainDatabaseUser(idSubdomain: $idSubdomain, idAppDatabaseUser: $idAppDatabaseUser)\n  }\n"): (typeof documents)["\n  mutation LinkSubdomainDatabaseUser($idSubdomain: ID!, $idAppDatabaseUser: ID!) {\n    linkSubdomainDatabaseUser(idSubdomain: $idSubdomain, idAppDatabaseUser: $idAppDatabaseUser)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Me {\n    me {\n      email\n    }\n  }\n"): (typeof documents)["\n  query Me {\n    me {\n      email\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query NodeServers($idDatacenter: ID!) {\n    servers(idDatacenter: $idDatacenter, sort: [{ field: NAME }], limit: 100) {\n      items {\n        id\n        name\n        privateIpv4\n        privateIpv6\n        publicIpv4\n        publicIpv6\n        floatingIps\n      }\n      total\n    }\n  }\n"): (typeof documents)["\n  query NodeServers($idDatacenter: ID!) {\n    servers(idDatacenter: $idDatacenter, sort: [{ field: NAME }], limit: 100) {\n      items {\n        id\n        name\n        privateIpv4\n        privateIpv6\n        publicIpv4\n        publicIpv6\n        floatingIps\n      }\n      total\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query PageNote($page: String!) {\n    pageNote(page: $page) {\n      page\n      body\n    }\n  }\n"): (typeof documents)["\n  query PageNote($page: String!) {\n    pageNote(page: $page) {\n      page\n      body\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query ProviderServers($idDatacenterProvider: ID!, $filter: ServerFilter, $sort: [ServerSort!], $limit: Int, $offset: Int) {\n    servers(idDatacenterProvider: $idDatacenterProvider, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      items {\n        id\n        name\n        notes\n        idDatacenter\n        datacenterName\n        publicIpv4\n        publicIpv6\n        privateIpv4\n        privateIpv6\n        floatingIps\n        cpuCount\n        ramGb\n        disks {\n          sizeGb\n          technology\n        }\n        raidGroups {\n          kind\n          level\n          disks {\n            sizeGb\n            technology\n          }\n        }\n        isoImage {\n          id\n          name\n          imageDataUrl\n        }\n        createdAt\n      }\n      total\n    }\n  }\n"): (typeof documents)["\n  query ProviderServers($idDatacenterProvider: ID!, $filter: ServerFilter, $sort: [ServerSort!], $limit: Int, $offset: Int) {\n    servers(idDatacenterProvider: $idDatacenterProvider, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      items {\n        id\n        name\n        notes\n        idDatacenter\n        datacenterName\n        publicIpv4\n        publicIpv6\n        privateIpv4\n        privateIpv6\n        floatingIps\n        cpuCount\n        ramGb\n        disks {\n          sizeGb\n          technology\n        }\n        raidGroups {\n          kind\n          level\n          disks {\n            sizeGb\n            technology\n          }\n        }\n        isoImage {\n          id\n          name\n          imageDataUrl\n        }\n        createdAt\n      }\n      total\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Registrar($id: ID!) {\n    registrar(id: $id) {\n      id\n      name\n      websiteUrl\n      iconDataUrl\n    }\n  }\n"): (typeof documents)["\n  query Registrar($id: ID!) {\n    registrar(id: $id) {\n      id\n      name\n      websiteUrl\n      iconDataUrl\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query RegistrarIcons {\n    registrars(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      items {\n        id\n        iconDataUrl\n      }\n    }\n  }\n"): (typeof documents)["\n  query RegistrarIcons {\n    registrars(limit: 100, sort: [{ field: NAME, direction: ASC }]) {\n      items {\n        id\n        iconDataUrl\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query RegistrarOptions($search: String) {\n    registrars(limit: 100, sort: [{ field: NAME, direction: ASC }], search: $search) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n"): (typeof documents)["\n  query RegistrarOptions($search: String) {\n    registrars(limit: 100, sort: [{ field: NAME, direction: ASC }], search: $search) {\n      total\n      items {\n        id\n        name\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Registrars($search: String, $filter: RegistrarFilter, $sort: [RegistrarSort!], $limit: Int, $offset: Int) {\n    registrars(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        websiteUrl\n        iconDataUrl\n        createdAt\n      }\n    }\n  }\n"): (typeof documents)["\n  query Registrars($search: String, $filter: RegistrarFilter, $sort: [RegistrarSort!], $limit: Int, $offset: Int) {\n    registrars(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        websiteUrl\n        iconDataUrl\n        createdAt\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation RequestEmailChange($newEmail: String!, $currentPassword: String!) {\n    requestEmailChange(newEmail: $newEmail, currentPassword: $currentPassword)\n  }\n"): (typeof documents)["\n  mutation RequestEmailChange($newEmail: String!, $currentPassword: String!) {\n    requestEmailChange(newEmail: $newEmail, currentPassword: $currentPassword)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation RevealSecret($id: ID!) {\n    revealSecret(id: $id)\n  }\n"): (typeof documents)["\n  mutation RevealSecret($id: ID!) {\n    revealSecret(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SaveDatacenterDetailMapView($id: ID!, $view: DatacenterMapViewInput!) {\n    saveDatacenterDetailMapView(id: $id, view: $view)\n  }\n"): (typeof documents)["\n  mutation SaveDatacenterDetailMapView($id: ID!, $view: DatacenterMapViewInput!) {\n    saveDatacenterDetailMapView(id: $id, view: $view)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SaveDatacenterMapView($view: DatacenterMapViewInput!) {\n    saveDatacenterMapView(view: $view)\n  }\n"): (typeof documents)["\n  mutation SaveDatacenterMapView($view: DatacenterMapViewInput!) {\n    saveDatacenterMapView(view: $view)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SavePageNote($page: String!, $body: String!) {\n    savePageNote(page: $page, body: $body) {\n      page\n      body\n    }\n  }\n"): (typeof documents)["\n  mutation SavePageNote($page: String!, $body: String!) {\n    savePageNote(page: $page, body: $body) {\n      page\n      body\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query ServerHardware($id: ID!) {\n    server(id: $id) {\n      id\n      createdAt\n      publicReverseDns {\n        address\n        name\n      }\n      model\n      cpuKind\n      cpuModel\n      cpuCount\n      cpuCores\n      cpuThreads\n      ramGb\n      disks {\n        sizeGb\n        technology\n        model\n        nvmeGen\n        sataSpeedMbps\n      }\n      raidGroups {\n        kind\n        level\n        disks {\n          sizeGb\n          technology\n          model\n          nvmeGen\n          sataSpeedMbps\n        }\n      }\n      networkCards {\n        ports\n        speedMbps\n        model\n      }\n      gpus {\n        idGpu\n        name\n        quantity\n      }\n      monthlyPriceCents\n      monthlyPriceCurrency\n      renewalMonths\n      isoImage {\n        id\n        name\n      }\n    }\n  }\n"): (typeof documents)["\n  query ServerHardware($id: ID!) {\n    server(id: $id) {\n      id\n      createdAt\n      publicReverseDns {\n        address\n        name\n      }\n      model\n      cpuKind\n      cpuModel\n      cpuCount\n      cpuCores\n      cpuThreads\n      ramGb\n      disks {\n        sizeGb\n        technology\n        model\n        nvmeGen\n        sataSpeedMbps\n      }\n      raidGroups {\n        kind\n        level\n        disks {\n          sizeGb\n          technology\n          model\n          nvmeGen\n          sataSpeedMbps\n        }\n      }\n      networkCards {\n        ports\n        speedMbps\n        model\n      }\n      gpus {\n        idGpu\n        name\n        quantity\n      }\n      monthlyPriceCents\n      monthlyPriceCurrency\n      renewalMonths\n      isoImage {\n        id\n        name\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query ServerOptions {\n    servers(sort: [{ field: DATACENTER_NAME }, { field: NAME }], limit: 100) {\n      items {\n        id\n        name\n        datacenterName\n      }\n      total\n    }\n  }\n"): (typeof documents)["\n  query ServerOptions {\n    servers(sort: [{ field: DATACENTER_NAME }, { field: NAME }], limit: 100) {\n      items {\n        id\n        name\n        datacenterName\n      }\n      total\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Servers($idDatacenter: ID!, $filter: ServerFilter, $sort: [ServerSort!], $limit: Int, $offset: Int) {\n    servers(idDatacenter: $idDatacenter, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      items {\n        id\n        name\n        notes\n        idDatacenter\n        datacenterName\n        publicIpv4\n        publicIpv6\n        privateIpv4\n        privateIpv6\n        floatingIps\n        cpuCount\n        ramGb\n        disks {\n          sizeGb\n          technology\n        }\n        raidGroups {\n          kind\n          level\n          disks {\n            sizeGb\n            technology\n          }\n        }\n        isoImage {\n          id\n          name\n          imageDataUrl\n        }\n        createdAt\n      }\n      total\n    }\n  }\n"): (typeof documents)["\n  query Servers($idDatacenter: ID!, $filter: ServerFilter, $sort: [ServerSort!], $limit: Int, $offset: Int) {\n    servers(idDatacenter: $idDatacenter, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {\n      items {\n        id\n        name\n        notes\n        idDatacenter\n        datacenterName\n        publicIpv4\n        publicIpv6\n        privateIpv4\n        privateIpv6\n        floatingIps\n        cpuCount\n        ramGb\n        disks {\n          sizeGb\n          technology\n        }\n        raidGroups {\n          kind\n          level\n          disks {\n            sizeGb\n            technology\n          }\n        }\n        isoImage {\n          id\n          name\n          imageDataUrl\n        }\n        createdAt\n      }\n      total\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Session {\n    session {\n      expiresAt\n    }\n  }\n"): (typeof documents)["\n  query Session {\n    session {\n      expiresAt\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SetSshAddresses($idServer: ID!, $addresses: [SshAddressInput!]!) {\n    setSshAddresses(idServer: $idServer, addresses: $addresses) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation SetSshAddresses($idServer: ID!, $addresses: [SshAddressInput!]!) {\n    setSshAddresses(idServer: $idServer, addresses: $addresses) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SetSshEndpoint($idServer: ID!, $input: SshEndpointInput!) {\n    setSshEndpoint(idServer: $idServer, input: $input) {\n      idServer\n    }\n  }\n"): (typeof documents)["\n  mutation SetSshEndpoint($idServer: ID!, $input: SshEndpointInput!) {\n    setSshEndpoint(idServer: $idServer, input: $input) {\n      idServer\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SetSshUserIdentities($idSshUser: ID!, $idIdentities: [ID!]!) {\n    setSshUserIdentities(idSshUser: $idSshUser, idIdentities: $idIdentities) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation SetSshUserIdentities($idSshUser: ID!, $idIdentities: [ID!]!) {\n    setSshUserIdentities(idSshUser: $idSshUser, idIdentities: $idIdentities) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query SshIdentities($search: String, $limit: Int, $offset: Int) {\n    sshIdentities(search: $search, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        kind\n        label\n        publicKey\n        certificate\n        location\n        privateKeySecretId\n        passphraseSecretId\n        pinSecretId\n        userCount\n      }\n    }\n  }\n"): (typeof documents)["\n  query SshIdentities($search: String, $limit: Int, $offset: Int) {\n    sshIdentities(search: $search, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        kind\n        label\n        publicKey\n        certificate\n        location\n        privateKeySecretId\n        passphraseSecretId\n        pinSecretId\n        userCount\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query SshIdentityOptions($search: String) {\n    sshIdentities(search: $search, limit: 100) {\n      total\n      items {\n        id\n        label\n      }\n    }\n  }\n"): (typeof documents)["\n  query SshIdentityOptions($search: String) {\n    sshIdentities(search: $search, limit: 100) {\n      total\n      items {\n        id\n        label\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query SshJumpUsers($idServer: ID!) {\n    sshJumpUsers(idServer: $idServer) {\n      idUser\n      username\n      serverName\n      datacenterName\n    }\n  }\n"): (typeof documents)["\n  query SshJumpUsers($idServer: ID!) {\n    sshJumpUsers(idServer: $idServer) {\n      idUser\n      username\n      serverName\n      datacenterName\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query SshServer($id: ID!) {\n    server(id: $id) {\n      id\n      idDatacenter\n      datacenterName\n      name\n      notes\n      publicIpv4\n      publicIpv6\n      publicReverseDns {\n        address\n        name\n      }\n      privateIpv4\n      privateIpv6\n      floatingIps\n      model\n      cpuKind\n      cpuModel\n      cpuCount\n      cpuCores\n      cpuThreads\n      ramGb\n      disks {\n        sizeGb\n        technology\n        model\n        nvmeGen\n        sataSpeedMbps\n      }\n      raidGroups {\n        kind\n        level\n        disks {\n          sizeGb\n          technology\n          model\n          nvmeGen\n          sataSpeedMbps\n        }\n      }\n      networkCards {\n        ports\n        speedMbps\n        model\n      }\n      gpus {\n        idGpu\n        name\n        quantity\n      }\n      monthlyPriceCents\n      monthlyPriceCurrency\n      renewalMonths\n      nextRenewalOn\n      isoImage {\n        id\n        name\n        imageDataUrl\n      }\n      sshEndpoint {\n        host\n        port\n        knockSequence {\n          port\n          protocol\n        }\n        knockCloseSequence {\n          port\n          protocol\n        }\n        knockDelayMs\n        knockOpenSeconds\n        idJumpUser\n        jumps {\n          idServer\n          serverName\n          idUser\n          username\n          host\n          port\n          keyLocations\n          knockSequence {\n            port\n            protocol\n          }\n          knockCloseSequence {\n            port\n            protocol\n          }\n          knockDelayMs\n        }\n      }\n      sshAddresses {\n        id\n        label\n        host\n        port\n      }\n      sshHostKeys {\n        id\n        publicKey\n        keyType\n        fingerprint\n      }\n      systemUsers {\n        id\n        username\n        shell\n        notes\n        passwordSecretId\n      }\n      sshUsers {\n        id\n        username\n        logins {\n          id\n          methods\n          passwordSecretId\n          otpSecretId\n          notes\n        }\n        keys {\n          id\n          kind\n          label\n          publicKey\n          certificate\n          location\n          privateKeySecretId\n          passphraseSecretId\n          pinSecretId\n        }\n        identities {\n          id\n          kind\n          label\n          location\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query SshServer($id: ID!) {\n    server(id: $id) {\n      id\n      idDatacenter\n      datacenterName\n      name\n      notes\n      publicIpv4\n      publicIpv6\n      publicReverseDns {\n        address\n        name\n      }\n      privateIpv4\n      privateIpv6\n      floatingIps\n      model\n      cpuKind\n      cpuModel\n      cpuCount\n      cpuCores\n      cpuThreads\n      ramGb\n      disks {\n        sizeGb\n        technology\n        model\n        nvmeGen\n        sataSpeedMbps\n      }\n      raidGroups {\n        kind\n        level\n        disks {\n          sizeGb\n          technology\n          model\n          nvmeGen\n          sataSpeedMbps\n        }\n      }\n      networkCards {\n        ports\n        speedMbps\n        model\n      }\n      gpus {\n        idGpu\n        name\n        quantity\n      }\n      monthlyPriceCents\n      monthlyPriceCurrency\n      renewalMonths\n      nextRenewalOn\n      isoImage {\n        id\n        name\n        imageDataUrl\n      }\n      sshEndpoint {\n        host\n        port\n        knockSequence {\n          port\n          protocol\n        }\n        knockCloseSequence {\n          port\n          protocol\n        }\n        knockDelayMs\n        knockOpenSeconds\n        idJumpUser\n        jumps {\n          idServer\n          serverName\n          idUser\n          username\n          host\n          port\n          keyLocations\n          knockSequence {\n            port\n            protocol\n          }\n          knockCloseSequence {\n            port\n            protocol\n          }\n          knockDelayMs\n        }\n      }\n      sshAddresses {\n        id\n        label\n        host\n        port\n      }\n      sshHostKeys {\n        id\n        publicKey\n        keyType\n        fingerprint\n      }\n      systemUsers {\n        id\n        username\n        shell\n        notes\n        passwordSecretId\n      }\n      sshUsers {\n        id\n        username\n        logins {\n          id\n          methods\n          passwordSecretId\n          otpSecretId\n          notes\n        }\n        keys {\n          id\n          kind\n          label\n          publicKey\n          certificate\n          location\n          privateKeySecretId\n          passphraseSecretId\n          pinSecretId\n        }\n        identities {\n          id\n          kind\n          label\n          location\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UnarchiveClient($id: ID!) {\n    unarchiveClient(id: $id) {\n      id\n      archivedAt\n    }\n  }\n"): (typeof documents)["\n  mutation UnarchiveClient($id: ID!) {\n    unarchiveClient(id: $id) {\n      id\n      archivedAt\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UnlinkSubdomainDatabaseUser($idSubdomain: ID!, $idAppDatabaseUser: ID!) {\n    unlinkSubdomainDatabaseUser(idSubdomain: $idSubdomain, idAppDatabaseUser: $idAppDatabaseUser)\n  }\n"): (typeof documents)["\n  mutation UnlinkSubdomainDatabaseUser($idSubdomain: ID!, $idAppDatabaseUser: ID!) {\n    unlinkSubdomainDatabaseUser(idSubdomain: $idSubdomain, idAppDatabaseUser: $idAppDatabaseUser)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateAppDatabase($id: ID!, $input: AppDatabaseUpdateInput!) {\n    updateAppDatabase(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateAppDatabase($id: ID!, $input: AppDatabaseUpdateInput!) {\n    updateAppDatabase(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateAppDatabaseUser($id: ID!, $input: AppDatabaseUserUpdateInput!) {\n    updateAppDatabaseUser(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateAppDatabaseUser($id: ID!, $input: AppDatabaseUserUpdateInput!) {\n    updateAppDatabaseUser(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateClient($id: ID!, $input: ClientUpdateInput!) {\n    updateClient(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateClient($id: ID!, $input: ClientUpdateInput!) {\n    updateClient(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateClientNote($id: ID!, $body: String!) {\n    updateClientNote(id: $id, body: $body) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateClientNote($id: ID!, $body: String!) {\n    updateClientNote(id: $id, body: $body) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateDatacenter($id: ID!, $input: DatacenterUpdateInput!) {\n    updateDatacenter(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateDatacenter($id: ID!, $input: DatacenterUpdateInput!) {\n    updateDatacenter(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateDatacenterProvider($id: ID!, $input: DatacenterProviderUpdateInput!) {\n    updateDatacenterProvider(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateDatacenterProvider($id: ID!, $input: DatacenterProviderUpdateInput!) {\n    updateDatacenterProvider(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateDbAccount($id: ID!, $input: DbAccountUpdateInput!) {\n    updateDbAccount(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateDbAccount($id: ID!, $input: DbAccountUpdateInput!) {\n    updateDbAccount(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateDbInstance($id: ID!, $input: DbInstanceUpdateInput!) {\n    updateDbInstance(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateDbInstance($id: ID!, $input: DbInstanceUpdateInput!) {\n    updateDbInstance(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateDomain($id: ID!, $input: DomainUpdateInput!) {\n    updateDomain(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateDomain($id: ID!, $input: DomainUpdateInput!) {\n    updateDomain(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateGpu($id: ID!, $input: GpuInput!) {\n    updateGpu(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateGpu($id: ID!, $input: GpuInput!) {\n    updateGpu(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateIsoImage($id: ID!, $input: IsoImageUpdateInput!) {\n    updateIsoImage(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateIsoImage($id: ID!, $input: IsoImageUpdateInput!) {\n    updateIsoImage(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateLanDomain($id: ID!, $input: LanDomainUpdateInput!) {\n    updateLanDomain(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateLanDomain($id: ID!, $input: LanDomainUpdateInput!) {\n    updateLanDomain(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateRegistrar($id: ID!, $input: RegistrarUpdateInput!) {\n    updateRegistrar(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateRegistrar($id: ID!, $input: RegistrarUpdateInput!) {\n    updateRegistrar(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateServer($id: ID!, $input: ServerUpdateInput!) {\n    updateServer(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateServer($id: ID!, $input: ServerUpdateInput!) {\n    updateServer(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateService($id: ID!, $input: ServiceUpdateInput!) {\n    updateService(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateService($id: ID!, $input: ServiceUpdateInput!) {\n    updateService(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateServiceCredential($id: ID!, $input: ServiceCredentialUpdateInput!) {\n    updateServiceCredential(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateServiceCredential($id: ID!, $input: ServiceCredentialUpdateInput!) {\n    updateServiceCredential(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateSshIdentity($id: ID!, $input: SshKeyUpdateInput!) {\n    updateSshIdentity(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateSshIdentity($id: ID!, $input: SshKeyUpdateInput!) {\n    updateSshIdentity(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateSshKey($id: ID!, $input: SshKeyUpdateInput!) {\n    updateSshKey(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateSshKey($id: ID!, $input: SshKeyUpdateInput!) {\n    updateSshKey(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateSshUser($id: ID!, $input: SshUserUpdateInput!) {\n    updateSshUser(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateSshUser($id: ID!, $input: SshUserUpdateInput!) {\n    updateSshUser(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateSubdomain($id: ID!, $input: SubdomainUpdateInput!) {\n    updateSubdomain(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateSubdomain($id: ID!, $input: SubdomainUpdateInput!) {\n    updateSubdomain(id: $id, input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateSystemUser($id: ID!, $input: SystemUserUpdateInput!) {\n    updateSystemUser(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateSystemUser($id: ID!, $input: SystemUserUpdateInput!) {\n    updateSystemUser(id: $id, input: $input) {\n      id\n    }\n  }\n"];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;