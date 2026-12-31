/* eslint-disable */
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/**
 * A new application database. name is checked against the instance's engine: PostgreSQL up to 63 bytes, MySQL up to 64 characters, MongoDB
 * up to 63 bytes with none of / \ . " $ * < > : | ? and no space, Neo4j 3 to 63 characters (an ASCII letter, then ASCII letters,
 * digits, . and -) not starting with system, stored in lower case, Qdrant (a collection) up to 255 characters with none of
 * < > : " / \ | ? * and no control character, Redis a database index 0 to 15 written as text, and 0 alone on an instance with the
 * CLUSTER topology (a Redis Cluster has database 0 only). Unique on the instance.
 */
export type AppDatabaseInput = {
  idDbInstance: string | number;
  name: string;
};

/** What updateAppDatabase changes: the name (renamed, checked as above). A database stays on its instance. */
export type AppDatabaseUpdateInput = {
  name?: string | null | undefined;
};

/**
 * A new application database user: the same fields as a management account. username is 1 to 128 characters and unique on the
 * database. On a QDRANT collection a user is one API key: username its name, password the key. authDatabase (up to 64 characters) is for MONGODB instances and must be null for the others. hostPattern (up to 255
 * characters of letters, digits and . - _ : / %) is for MYSQL instances, where it defaults to '%', and must be null for the others.
 * roles is up to 100 entries of 1 to 500 characters each, free entries allowed; left out it is empty. password is written, never read:
 * left out or null, the user has none; a string is stored encrypted (1 byte to 64 KB, kept exactly as typed, no trimming).
 */
export type AppDatabaseUserInput = {
  authDatabase?: string | null | undefined;
  hostPattern?: string | null | undefined;
  idAppDatabase: string | number;
  notes?: string | null | undefined;
  password?: string | null | undefined;
  roles?: Array<string> | null | undefined;
  username: string;
};

/**
 * What updateAppDatabaseUser changes. A user stays in its database. A field that is absent stays as it is; authDatabase, hostPattern (a
 * MySQL user takes '%') and notes accept null (or a blank text) to clear the value; username and roles take no null. password: absent
 * leaves the stored password alone, null removes it, a string replaces it (or stores the first one).
 */
export type AppDatabaseUserUpdateInput = {
  authDatabase?: string | null | undefined;
  hostPattern?: string | null | undefined;
  notes?: string | null | undefined;
  password?: string | null | undefined;
  roles?: Array<string> | null | undefined;
  username?: string | null | undefined;
};

/**
 * What auditEvents keeps. Every field is optional and a blank text is as absent as null. actions: one or more of auditActions, any
 * other is BAD_USER_INPUT, none is every action. entityType (up to 64 characters) and entityId (up to 128) match exactly. from and to
 * are YYYY-MM-DD dates in UTC, both days included; from after to is BAD_USER_INPUT.
 *
 * The rest are the filters of the table's columns, which apply with those above: action, about and ip match anywhere in the value,
 * ignoring case (% and _ match themselves), about in the entity's type, a space and its id; occurredAt is a range of days.
 */
export type AuditEventFilter = {
  about?: string | null | undefined;
  action?: string | null | undefined;
  actions?: Array<string> | null | undefined;
  entityId?: string | null | undefined;
  entityType?: string | null | undefined;
  from?: string | null | undefined;
  ip?: string | null | undefined;
  occurredAt?: DayRange | null | undefined;
  to?: string | null | undefined;
};

export type AuditEventSort = {
  direction?: SortDirection;
  field: AuditEventSortField;
};

/**
 * What the audit log can be sorted by. ENTITY is the entity's type and then its id, both compared case-insensitively; IP is the order
 * of the addresses. A row with no value comes last in either direction.
 */
export type AuditEventSortField =
  | 'ACTION'
  | 'ENTITY'
  | 'IP'
  | 'OCCURRED_AT';

/**
 * The column filters of clients. Each field given narrows the list, and all of them apply with the search and includeArchived
 * (archived: true with includeArchived false keeps nothing). A text matches anywhere in the value, ignoring case (% and _ match
 * themselves), and a blank one is as absent as null.
 */
export type ClientFilter = {
  archived?: boolean | null | undefined;
  city?: string | null | undefined;
  createdAt?: DayRange | null | undefined;
  email?: string | null | undefined;
  legalName?: string | null | undefined;
  tradingName?: string | null | undefined;
};

/**
 * What createClient takes: the fields of Client a caller may set. Every field but legalName is optional, and null or blank leaves
 * it empty.
 */
export type ClientInput = {
  /** Up to 200 characters. */
  addressLine?: string | null | undefined;
  /** The billing address, when it differs from the address. Up to 200 characters. */
  billingAddressLine?: string | null | undefined;
  /** Up to 100 characters. */
  billingCity?: string | null | undefined;
  /** ISO 3166-1 alpha-2, two letters. Stored in upper case. */
  billingCountryCode?: string | null | undefined;
  /** Where invoices go. Same shape as email. */
  billingEmail?: string | null | undefined;
  /** Up to 20 characters. */
  billingPostalCode?: string | null | undefined;
  /** Up to 100 characters. */
  billingProvince?: string | null | undefined;
  /** Up to 100 characters. */
  city?: string | null | undefined;
  /** Same shape as email. */
  contactEmail?: string | null | undefined;
  /** The person to talk to. Up to 200 characters. */
  contactName?: string | null | undefined;
  /** Up to 40 characters. */
  contactPhone?: string | null | undefined;
  /** ISO 3166-1 alpha-2, two letters. Stored in upper case. */
  countryCode?: string | null | undefined;
  /** An email address, stored in lower case. */
  email?: string | null | undefined;
  /** Spaces are ignored and the value is stored in upper case, once its ISO 7064 mod-97 check passes. */
  iban?: string | null | undefined;
  /** 1 to 200 characters. */
  legalName: string;
  /** The certified email address (PEC, Italian). Same shape as email. */
  pec?: string | null | undefined;
  /** Up to 40 characters. */
  phone?: string | null | undefined;
  /** Up to 20 characters. */
  postalCode?: string | null | undefined;
  /** Up to 100 characters (an Italian client writes the two-letter code). */
  province?: string | null | undefined;
  /** The e-invoicing recipient code (codice SDI, Italian). Free text, up to 16 characters. */
  sdiCode?: string | null | undefined;
  /** Codice fiscale (the tax code). Free text, up to 32 characters. */
  taxCode?: string | null | undefined;
  /** The name the client trades under, when it differs from the legal name. Up to 200 characters. */
  tradingName?: string | null | undefined;
  /** Partita IVA (the VAT number), as the client gives it. Free text, up to 32 characters: a foreign client has none, so no checksum is asked. */
  vatNumber?: string | null | undefined;
};

export type ClientSort = {
  direction?: SortDirection;
  field: ClientSortField;
};

/**
 * What clients can be sorted by. Text is compared case-insensitively, and a client with no value comes last in either direction.
 * STATUS ascending is the active clients before the archived ones.
 */
export type ClientSortField =
  | 'CITY'
  | 'CREATED_AT'
  | 'EMAIL'
  | 'LEGAL_NAME'
  | 'STATUS'
  | 'TRADING_NAME'
  | 'UPDATED_AT';

/**
 * What updateClient changes. A field that is absent stays as it is; null or blank clears an optional one; legalName cannot be
 * cleared. The caps and shapes are those of ClientInput.
 */
export type ClientUpdateInput = {
  addressLine?: string | null | undefined;
  billingAddressLine?: string | null | undefined;
  billingCity?: string | null | undefined;
  billingCountryCode?: string | null | undefined;
  billingEmail?: string | null | undefined;
  billingPostalCode?: string | null | undefined;
  billingProvince?: string | null | undefined;
  city?: string | null | undefined;
  contactEmail?: string | null | undefined;
  contactName?: string | null | undefined;
  contactPhone?: string | null | undefined;
  countryCode?: string | null | undefined;
  email?: string | null | undefined;
  iban?: string | null | undefined;
  legalName?: string | null | undefined;
  pec?: string | null | undefined;
  phone?: string | null | undefined;
  postalCode?: string | null | undefined;
  province?: string | null | undefined;
  sdiCode?: string | null | undefined;
  taxCode?: string | null | undefined;
  tradingName?: string | null | undefined;
  vatNumber?: string | null | undefined;
};

/** Whether the CPUs of a server are virtual or physical. */
export type CpuKind =
  | 'PHYSICAL'
  | 'VIRTUAL';

/** The currency of a server's monthly price. */
export type Currency =
  | 'CHF'
  | 'EUR'
  | 'GBP'
  | 'USD';

/**
 * The column filters of datacenters. Each field given narrows the list, and all of them apply with the search. A text matches
 * anywhere in the value, ignoring case (% and _ match themselves), and a blank one is as absent as null.
 */
export type DatacenterFilter = {
  createdAt?: DayRange | null | undefined;
  geoRegion?: string | null | undefined;
  name?: string | null | undefined;
  providerName?: string | null | undefined;
  region?: string | null | undefined;
};

export type DatacenterInput = {
  /** Null for none. */
  geoRegion?: GeoRegionInput | null | undefined;
  /** A datacenter provider of the settings. Null for none. */
  idDatacenterProvider?: string | number | null | undefined;
  /** 1 to 100 characters, unique. */
  name: string;
  /** Up to 10000 characters. Blank or null for none. */
  notes?: string | null | undefined;
  /** Up to 100 characters. Blank or null for none. region, geoRegion or both are required. */
  region?: string | null | undefined;
};

export type DatacenterMapViewInput = {
  latitude: number;
  longitude: number;
  zoom: number;
};

/**
 * The column filters of datacenter providers. Each field given narrows the list, and all of them apply with the search. A text
 * matches anywhere in the value, ignoring case (% and _ match themselves), and a blank one is as absent as null. hasPassword keeps the
 * providers that have a stored password (true) or none (false).
 */
export type DatacenterProviderFilter = {
  createdAt?: DayRange | null | undefined;
  hasPassword?: boolean | null | undefined;
  name?: string | null | undefined;
  username?: string | null | undefined;
  websiteUrl?: string | null | undefined;
};

/**
 * A new datacenter provider. Only name is required: 1 to 100 characters, unique ignoring case. websiteUrl is an absolute http or
 * https address up to 2048 characters, username up to 128 characters; blank or null for none. password is written, never read: left
 * out or null, the provider has none; a string is stored encrypted (1 byte to 64 KB, kept exactly as typed, no trimming). logo is
 * as a registrar's icon (IconInput); absent or null for none. color is #rrggbb in either case, blank or null for none.
 */
export type DatacenterProviderInput = {
  color?: string | null | undefined;
  logo?: IconInput | null | undefined;
  name: string;
  password?: string | null | undefined;
  username?: string | null | undefined;
  websiteUrl?: string | null | undefined;
};

export type DatacenterProviderSort = {
  direction?: SortDirection;
  field: DatacenterProviderSortField;
};

/**
 * What datacenter providers can be sorted by. Text is compared case-insensitively, and a provider with no value for the field comes
 * last. HAS_PASSWORD ascending is the providers with no stored password before those with one.
 */
export type DatacenterProviderSortField =
  | 'CREATED_AT'
  | 'HAS_PASSWORD'
  | 'NAME'
  | 'UPDATED_AT'
  | 'USERNAME'
  | 'WEBSITE_URL';

/**
 * What updateDatacenterProvider changes. A field that is absent stays as it is; websiteUrl, username and color accept null (or a
 * blank text) to clear the value, and logo accepts null; name takes no null. password: absent leaves the stored password alone, null removes it, a string
 * replaces it (or stores the first one).
 */
export type DatacenterProviderUpdateInput = {
  color?: string | null | undefined;
  logo?: IconInput | null | undefined;
  name?: string | null | undefined;
  password?: string | null | undefined;
  username?: string | null | undefined;
  websiteUrl?: string | null | undefined;
};

export type DatacenterSort = {
  direction?: SortDirection;
  field: DatacenterSortField;
};

/** What datacenters can be sorted by. Text is compared case-insensitively, and a datacenter with no value for the field comes last. */
export type DatacenterSortField =
  | 'CREATED_AT'
  | 'GEO_REGION'
  | 'NAME'
  | 'PROVIDER'
  | 'REGION'
  | 'UPDATED_AT';

/**
 * What updateDatacenter changes. A field that is absent stays as it is; idDatacenterProvider, region, geoRegion and notes accept null
 * (or, for a text, a blank one) to clear the value, but a datacenter keeps a region or a geoRegion.
 */
export type DatacenterUpdateInput = {
  geoRegion?: GeoRegionInput | null | undefined;
  idDatacenterProvider?: string | number | null | undefined;
  name?: string | null | undefined;
  notes?: string | null | undefined;
  region?: string | null | undefined;
};

/**
 * A range of calendar days, YYYY-MM-DD in UTC, both included, for a list's filter. Either end may be left out; a blank one is as
 * absent as null, and a text that is no calendar date is BAD_USER_INPUT. from after to keeps nothing.
 */
export type DayRange = {
  from?: string | null | undefined;
  to?: string | null | undefined;
};

/**
 * A new management account. username is 1 to 128 characters. authDatabase (up to 64 characters) is for MONGODB instances and must be
 * null for the others. hostPattern (up to 255 characters of letters, digits and . - _ : / %) is for MYSQL instances, where it defaults
 * to '%', and must be null for the others. roles is up to 100 entries of 1 to 500 characters each, free entries allowed; left out it is
 * empty. password is written, never read: left out or null, the account has none; a string is stored encrypted (1 byte to 64 KB, kept
 * exactly as typed, no trimming).
 */
export type DbAccountInput = {
  authDatabase?: string | null | undefined;
  hostPattern?: string | null | undefined;
  idDbInstance: string | number;
  notes?: string | null | undefined;
  password?: string | null | undefined;
  roles?: Array<string> | null | undefined;
  username: string;
};

/**
 * What updateDbAccount changes. An account stays on its instance. A field that is absent stays as it is; authDatabase, hostPattern
 * (a MySQL account takes '%') and notes accept null (or a blank text) to clear the value; username and roles take no null. password:
 * absent leaves the stored password alone, null removes it, a string replaces it (or stores the first one).
 */
export type DbAccountUpdateInput = {
  authDatabase?: string | null | undefined;
  hostPattern?: string | null | undefined;
  notes?: string | null | undefined;
  password?: string | null | undefined;
  roles?: Array<string> | null | undefined;
  username?: string | null | undefined;
};

/** The database engines qPanel keeps instances of. */
export type DbEngine =
  | 'MONGODB'
  | 'MYSQL'
  | 'NEO4J'
  | 'POSTGRES'
  | 'QDRANT'
  | 'REDIS';

/**
 * The column filters of database instances. Each field given narrows the list, and all of them apply with the search and the other
 * arguments. A text matches anywhere in the value, ignoring case (% and _ match themselves), and a blank one is as absent as null:
 * datacenter matches the name of a datacenter of any node. environment keeps every instance that serves it; nodeCount is how many
 * nodes the instance has.
 */
export type DbInstanceFilter = {
  createdAt?: DayRange | null | undefined;
  datacenter?: string | null | undefined;
  engine?: DbEngine | null | undefined;
  environment?: Environment | null | undefined;
  name?: string | null | undefined;
  nodeCount?: IntRange | null | undefined;
  topology?: DbTopology | null | undefined;
};

/**
 * A new instance. The topology must be one the engine has (MONGODB: STANDALONE, REPLICA_SET, SHARDED; REDIS: STANDALONE,
 * REPLICA_SET, CLUSTER, SENTINEL; POSTGRES and MYSQL: STANDALONE, REPLICA_SET, CLUSTER; NEO4J and QDRANT: STANDALONE, CLUSTER).
 * replicaSetName goes with a MONGODB
 * REPLICA_SET (the set's name) or a REDIS SENTINEL (the master's name) and with nothing else. srvHost goes with MONGODB and with
 * no other engine. nodes has 1 to 50 entries, and exactly 1 when the topology is STANDALONE, whatever the engine. params is a flat object: keys a letter followed by up to 63 letters, digits or
 * underscores, values strings, numbers or booleans, 4096 bytes of JSON at most. environments has at least one entry and names none
 * twice; any order is taken and the enum's order is stored. A field left out takes the column's default: tls false, params {}. tls
 * and params take no null.
 */
export type DbInstanceInput = {
  engine: DbEngine;
  environments: Array<Environment>;
  /** 1 to 100 characters, unique. */
  name: string;
  nodes: Array<DbInstanceNodeInput>;
  /** Up to 10000 characters. */
  notes?: string | null | undefined;
  params?: { readonly [key: string]: string | number | boolean } | null | undefined;
  /** Up to 100 characters. MONGODB REPLICA_SET and REDIS SENTINEL only. */
  replicaSetName?: string | null | undefined;
  /** A host name or an IP literal. MONGODB only. */
  srvHost?: string | null | undefined;
  tls?: boolean | null | undefined;
  topology: DbTopology;
  /** Up to 50 characters. */
  version?: string | null | undefined;
};

/**
 * A host and a port a node listens on. host is a host name (one or more labels) or an IP literal, up to 253 characters; left out,
 * null or blank for the server's address. port is 1 to 65535; left out or null for the engine's port.
 */
export type DbInstanceNodeAddressInput = {
  host?: string | null | undefined;
  port?: number | null | undefined;
};

/**
 * One server of an instance. idServer must name a server (BAD_USER_INPUT otherwise); the node is in that server's datacenter.
 * addresses has up to 32 entries, none twice; left out or empty for the defaults alone. A server with no address of its own needs
 * a host in every entry, and at least one entry. nodeRole is up to 100 characters.
 */
export type DbInstanceNodeInput = {
  addresses?: Array<DbInstanceNodeAddressInput> | null | undefined;
  idServer: string | number;
  nodeRole?: string | null | undefined;
};

export type DbInstanceSort = {
  direction?: SortDirection;
  field: DbInstanceSortField;
};

/**
 * What database instances can be sorted by. NAME is compared case-insensitively. ENGINE is alphabetical by the engine's name;
 * TOPOLOGY follows the order DbTopology declares. DATACENTERS is the list of the instance's datacenter names, each once, in the order
 * of its nodes, compared as one text in lower case. ENVIRONMENTS compares the lists element by element in the order Environment
 * declares, a shorter list before a longer one that starts with it. NODE_COUNT is how many nodes the instance has.
 */
export type DbInstanceSortField =
  | 'CREATED_AT'
  | 'DATACENTERS'
  | 'ENGINE'
  | 'ENVIRONMENTS'
  | 'NAME'
  | 'NODE_COUNT'
  | 'TOPOLOGY'
  | 'UPDATED_AT';

/**
 * What updateDbInstance changes. The engine is not here: an instance keeps its engine. A field that is absent stays as it is;
 * version, replicaSetName, srvHost and notes accept null to clear the value. environments, when present, replaces the whole list
 * (at least one entry, none twice; null and an empty list are refused). nodes, when present, replaces the whole list (1 to 50
 * entries). The topology, the replica set name and the SRV host are checked as they would be after the update: moving a MongoDB
 * replica set or a Redis Sentinel setup to another topology needs replicaSetName: null in the same call, and an instance of
 * another engine than MongoDB that has an SRV host stored needs srvHost: null. A STANDALONE instance has exactly one node, also
 * checked as the instance would be after the update: the stored nodes count when nodes is absent, so a stored STANDALONE instance
 * with several nodes refuses every update until a call gives it one node or another topology.
 */
export type DbInstanceUpdateInput = {
  environments?: Array<Environment> | null | undefined;
  name?: string | null | undefined;
  nodes?: Array<DbInstanceNodeInput> | null | undefined;
  notes?: string | null | undefined;
  params?: { readonly [key: string]: string | number | boolean } | null | undefined;
  replicaSetName?: string | null | undefined;
  srvHost?: string | null | undefined;
  tls?: boolean | null | undefined;
  topology?: DbTopology | null | undefined;
  version?: string | null | undefined;
};

/**
 * How a database instance is laid out. Which ones an engine has is the instance's rule (MongoDB: STANDALONE, REPLICA_SET, SHARDED;
 * Redis: STANDALONE, REPLICA_SET, CLUSTER, SENTINEL; PostgreSQL and MySQL: STANDALONE, REPLICA_SET, CLUSTER; Neo4j and Qdrant:
 * STANDALONE, CLUSTER). A STANDALONE instance has exactly one node.
 */
export type DbTopology =
  | 'CLUSTER'
  | 'REPLICA_SET'
  | 'SENTINEL'
  | 'SHARDED'
  | 'STANDALONE';

/** What a disk of a server is. */
export type DiskTechnology =
  | 'HDD'
  | 'NVME'
  | 'SATA';

/**
 * The column filters of domains. Each field given narrows the list, and all of them apply with the search and the other arguments.
 * A text matches anywhere in the value, ignoring case (% and _ match themselves), and a blank one is as absent as null; name is read
 * as search is. daysToExpiry counts whole days from today (UTC), negative for a domain that has expired; priceCents is in cents.
 */
export type DomainFilter = {
  clientName?: string | null | undefined;
  daysToExpiry?: IntRange | null | undefined;
  expiresOn?: DayRange | null | undefined;
  name?: string | null | undefined;
  priceCents?: IntRange | null | undefined;
  registrarName?: string | null | undefined;
};

/**
 * A new domain. name is a U-label or an A-label (müller.de or xn--mller-kva.de), at least two labels, at most 253 characters in
 * the A-label form, one final dot allowed. expiresOn is a real calendar date, YYYY-MM-DD. priceCents is at least 0. The client
 * must exist and must not be archived. A field left out takes the column's default: ANNUAL, 30 days, no auto-renew, no notes.
 * None of the fields that have a default takes null.
 */
export type DomainInput = {
  autoRenew?: boolean | null | undefined;
  expiresOn: string;
  idClient: string | number;
  idRegistrar: string | number;
  invoiceFrequency?: InvoiceFrequency | null | undefined;
  name: string;
  notes?: string | null | undefined;
  paymentTermsDays?: number | null | undefined;
  priceCents: number;
};

/** A public domain, or a LAN website: a name served only on the owner's own network. */
export type DomainKind =
  | 'LAN'
  | 'PUBLIC';

export type DomainSort = {
  direction?: SortDirection;
  field: DomainSortField;
};

/**
 * What domains can be sorted by. Text is compared case-insensitively. REGISTRAR_NAME and CLIENT_NAME are the row's registrarName
 * and clientName.
 */
export type DomainSortField =
  | 'CLIENT_NAME'
  | 'CREATED_AT'
  | 'EXPIRES_ON'
  | 'NAME'
  | 'PRICE_CENTS'
  | 'REGISTRAR_NAME'
  | 'UPDATED_AT';

/**
 * A patch: a field left out is unchanged, and only notes takes null (which clears it). A move to another client is refused when
 * that client is archived.
 */
export type DomainUpdateInput = {
  autoRenew?: boolean | null | undefined;
  expiresOn?: string | null | undefined;
  idClient?: string | number | null | undefined;
  idRegistrar?: string | number | null | undefined;
  invoiceFrequency?: InvoiceFrequency | null | undefined;
  name?: string | null | undefined;
  notes?: string | null | undefined;
  paymentTermsDays?: number | null | undefined;
  priceCents?: number | null | undefined;
};

/** Where a piece of infrastructure runs. A subdomain may carry one; a database instance serves one or more. */
export type Environment =
  | 'DEVELOPMENT'
  | 'PRODUCTION'
  | 'STAGING'
  | 'TESTING';

/** name is 1 to 300 characters; latitude -90 to 90; longitude -180 to 180. */
export type GeoRegionInput = {
  latitude: number;
  longitude: number;
  name: string;
};

/** name is 1 to 100 characters, unique ignoring case. */
export type GpuInput = {
  name: string;
};

/**
 * An icon, uploaded as JSON (this API takes no multipart upload). mime is image/png, image/jpeg, image/webp or image/svg+xml;
 * base64 is the file's bytes in standard base64 with padding, at most 128 KB once decoded, and they must be the format mime
 * declares. Draw an SVG through an <img> only: it can carry script.
 */
export type IconInput = {
  base64: string;
  mime: string;
};

/**
 * A range of whole numbers, both ends included, for a list's filter. Either end may be left out, and a row with no value is outside
 * every range.
 */
export type IntRange = {
  max?: number | null | undefined;
  min?: number | null | undefined;
};

/**
 * How often a priced item is invoiced. The price is the amount of each invoice: EUR 10 invoiced MONTHLY is 10 a month, and
 * ONE_OFF is invoiced once.
 */
export type InvoiceFrequency =
  | 'ANNUAL'
  | 'MONTHLY'
  | 'ONE_OFF'
  | 'QUARTERLY'
  | 'SEMIANNUAL';

/** name is 1 to 100 characters, unique ignoring case. image follows the rules of IconInput; absent or null: no picture. */
export type IsoImageInput = {
  image?: IconInput | null | undefined;
  name: string;
};

/** What updateIsoImage changes. A field that is absent stays as it is; image accepts null to remove the picture. */
export type IsoImageUpdateInput = {
  image?: IconInput | null | undefined;
  name?: string | null | undefined;
};

export type KnockPortInput = {
  port: number;
  protocol?: KnockProtocol;
};

/** The protocol of one port of a knock sequence. */
export type KnockProtocol =
  | 'TCP'
  | 'UDP';

/** Which of a server's two stored knock sequences: the one that opens the port, or the one that closes it. */
export type KnockSequenceKind =
  | 'CLOSE'
  | 'OPEN';

/**
 * A new LAN website. name follows the rules of a domain's (app.example.lan), and no other domain or LAN website may have it. The
 * client, when one is named, must exist and must not be archived; left out or null, the website belongs to none.
 */
export type LanDomainInput = {
  idClient?: string | number | null | undefined;
  name: string;
  notes?: string | null | undefined;
};

/**
 * A patch: a field left out is unchanged, and idClient and notes take null, which clears them. A move to another client is refused
 * when that client is archived.
 */
export type LanDomainUpdateInput = {
  idClient?: string | number | null | undefined;
  name?: string | null | undefined;
  notes?: string | null | undefined;
};

/** Who runs a RAID group: a controller (HARDWARE) or the operating system (SOFTWARE). */
export type RaidKind =
  | 'HARDWARE'
  | 'SOFTWARE';

/** The level of a RAID group. */
export type RaidLevel =
  | 'RAID0'
  | 'RAID1'
  | 'RAID5'
  | 'RAID6'
  | 'RAID10'
  | 'RAID50'
  | 'RAID60';

/**
 * The column filters of registrars. Each field given narrows the list, and all of them apply with the search. A text matches
 * anywhere in the value, ignoring case (% and _ match themselves), and a blank one is as absent as null.
 */
export type RegistrarFilter = {
  createdAt?: DayRange | null | undefined;
  name?: string | null | undefined;
  websiteUrl?: string | null | undefined;
};

export type RegistrarInput = {
  /** Absent or null: no icon. */
  icon?: IconInput | null | undefined;
  /** 1 to 100 characters, unique. */
  name: string;
  /** An absolute http or https address, up to 2048 characters. Blank or null for none. */
  websiteUrl?: string | null | undefined;
};

export type RegistrarSort = {
  direction?: SortDirection;
  field: RegistrarSortField;
};

/** What registrars can be sorted by. Text is compared case-insensitively, and a registrar with no website comes last. */
export type RegistrarSortField =
  | 'CREATED_AT'
  | 'NAME'
  | 'UPDATED_AT'
  | 'WEBSITE_URL';

/** What updateRegistrar changes. A field that is absent stays as it is; websiteUrl and icon accept null to clear the value. */
export type RegistrarUpdateInput = {
  icon?: IconInput | null | undefined;
  name?: string | null | undefined;
  websiteUrl?: string | null | undefined;
};

/**
 * What a stored secret is: the password of a management account or of a user of an application database; an SSH user's password
 * or one-time-code secret; the private key, passphrase or security-key PIN of an SSH key or of a shared SSH identity; the secret
 * of a service credential; the password of a datacenter provider.
 */
export type SecretPurpose =
  | 'APP_DATABASE_USER_PASSWORD'
  | 'DATACENTER_PROVIDER_PASSWORD'
  | 'DB_ACCOUNT_PASSWORD'
  | 'SERVICE_CREDENTIAL_SECRET'
  | 'SSH_IDENTITY_PASSPHRASE'
  | 'SSH_IDENTITY_PIN'
  | 'SSH_IDENTITY_PRIVATE_KEY'
  | 'SSH_KEY_PASSPHRASE'
  | 'SSH_KEY_PIN'
  | 'SSH_KEY_PRIVATE_KEY'
  | 'SSH_USER_OTP'
  | 'SSH_USER_PASSWORD'
  | 'SYSTEM_USER_PASSWORD';

export type ServerDiskInput = {
  model?: string | null | undefined;
  nvmeGen?: number | null | undefined;
  sataSpeedMbps?: number | null | undefined;
  sizeGb: number;
  technology: DiskTechnology;
};

/**
 * The column filters of servers. Each field given narrows the list, and all of them apply with the search and the two ids. A text
 * matches anywhere in the value, ignoring case (% and _ match themselves), and a blank one is as absent as null: name matches the
 * server's name or its notes, datacenterName its datacenter's name, isoImage the name of its ISO image. diskGb is what all of the server's disks hold together.
 */
export type ServerFilter = {
  cpuCount?: IntRange | null | undefined;
  createdAt?: DayRange | null | undefined;
  datacenterName?: string | null | undefined;
  diskGb?: IntRange | null | undefined;
  isoImage?: string | null | undefined;
  name?: string | null | undefined;
  ramGb?: IntRange | null | undefined;
};

export type ServerGpuInput = {
  idGpu: string | number;
  quantity: number;
};

/**
 * A new server. name is 1 to 100 characters, unique within its datacenter ignoring case (else CONFLICT). notes is up to 10000
 * characters, blank or null for none. The datacenter must exist, else NOT_FOUND. publicIpv4, publicIpv6, privateIpv4 and
 * privateIpv6 each take up to 32 addresses of their family, none twice in one list, with no netmask or zone id (else
 * BAD_USER_INPUT), but for an entry of publicIpv6, which may carry a prefix length (2001:db8::/64); floatingIps takes the
 * same, of either family; left out or null for none.
 * cpuCount and ramGb are at least 1, monthlyPriceCents at least 0 and in hundredths of monthlyPriceCurrency (EUR when left
 * out or null), renewalMonths 1, 2, 4, 6, 12, 24, 36 or 48; disks, those in no RAID group, takes up to 64, each of at least
 * 1 GB; idIsoImage names an ISO image (else BAD_USER_INPUT). raidGroups takes
 * up to 16, with up to 64 disks among them, each group with at least the disks of its level: 2 for RAID0 and RAID1, 3 for
 * RAID5, 4 for RAID6 and RAID10, 6 for RAID50, 8 for RAID60; gpus takes up to 16 models, none twice, each with a quantity of
 * 1 to 64 and an idGpu that names a GPU model (else BAD_USER_INPUT). Each is left out or null for none.
 * publicReverseDns takes the reverse DNS names, one per address at most, each address one of publicIpv4 or publicIpv6 of the
 * server and each name a domain name, else BAD_USER_INPUT. A name goes with its address when the address leaves its list.
 * createdOn is the day the server was bought, a YYYY-MM-DD date that exists (else BAD_USER_INPUT): createdAt is on that day,
 * UTC, and keeps its time of day; left out or null for today.
 */
export type ServerInput = {
  cpuCores?: number | null | undefined;
  cpuCount?: number | null | undefined;
  cpuKind?: CpuKind | null | undefined;
  cpuModel?: string | null | undefined;
  cpuThreads?: number | null | undefined;
  createdOn?: string | null | undefined;
  disks?: Array<ServerDiskInput> | null | undefined;
  floatingIps?: Array<string> | null | undefined;
  gpus?: Array<ServerGpuInput> | null | undefined;
  idDatacenter: string | number;
  idIsoImage?: string | number | null | undefined;
  model?: string | null | undefined;
  monthlyPriceCents?: number | null | undefined;
  monthlyPriceCurrency?: Currency | null | undefined;
  name: string;
  networkCards?: Array<ServerNetworkCardInput> | null | undefined;
  notes?: string | null | undefined;
  privateIpv4?: Array<string> | null | undefined;
  privateIpv6?: Array<string> | null | undefined;
  publicIpv4?: Array<string> | null | undefined;
  publicIpv6?: Array<string> | null | undefined;
  publicReverseDns?: Array<ServerReverseDnsInput> | null | undefined;
  raidGroups?: Array<ServerRaidGroupInput> | null | undefined;
  ramGb?: number | null | undefined;
  renewalMonths?: number | null | undefined;
};

export type ServerNetworkCardInput = {
  model?: string | null | undefined;
  ports: number;
  speedMbps: number;
};

export type ServerRaidGroupInput = {
  disks: Array<ServerDiskInput>;
  kind: RaidKind;
  level: RaidLevel;
};

export type ServerReverseDnsInput = {
  address: string;
  name: string;
};

export type ServerSort = {
  direction?: SortDirection;
  field: ServerSortField;
};

/**
 * What servers can be sorted by. Text is compared case-insensitively. ISO_IMAGE is the name of the server's ISO image and DISK_GB
 * what all of its disks hold together; a server with no value for the field comes last.
 */
export type ServerSortField =
  | 'CPU_COUNT'
  | 'CREATED_AT'
  | 'DATACENTER_NAME'
  | 'DISK_GB'
  | 'ISO_IMAGE'
  | 'NAME'
  | 'RAM_GB'
  | 'UPDATED_AT';

/**
 * A patch: a field left out is unchanged; notes takes null (or a blank text), which clears it, and so does null for a field of
 * the hardware, the price or the ISO image; null puts monthlyPriceCurrency back to EUR. An address list, publicReverseDns,
 * disks, raidGroups or gpus, when given, replaces the whole list; null or [] empties it. disks and raidGroups are replaced
 * apart: one leaves the disks of the other as they are. A server does not move to another datacenter.
 * createdOn moves createdAt to that day at the same time of day; null, like a field left out, keeps it.
 */
export type ServerUpdateInput = {
  cpuCores?: number | null | undefined;
  cpuCount?: number | null | undefined;
  cpuKind?: CpuKind | null | undefined;
  cpuModel?: string | null | undefined;
  cpuThreads?: number | null | undefined;
  createdOn?: string | null | undefined;
  disks?: Array<ServerDiskInput> | null | undefined;
  floatingIps?: Array<string> | null | undefined;
  gpus?: Array<ServerGpuInput> | null | undefined;
  idIsoImage?: string | number | null | undefined;
  model?: string | null | undefined;
  monthlyPriceCents?: number | null | undefined;
  monthlyPriceCurrency?: Currency | null | undefined;
  name?: string | null | undefined;
  networkCards?: Array<ServerNetworkCardInput> | null | undefined;
  notes?: string | null | undefined;
  privateIpv4?: Array<string> | null | undefined;
  privateIpv6?: Array<string> | null | undefined;
  publicIpv4?: Array<string> | null | undefined;
  publicIpv6?: Array<string> | null | undefined;
  publicReverseDns?: Array<ServerReverseDnsInput> | null | undefined;
  raidGroups?: Array<ServerRaidGroupInput> | null | undefined;
  ramGb?: number | null | undefined;
  renewalMonths?: number | null | undefined;
};

/**
 * A new credential. label is 1 to 100 characters; url up to 2048, http, https, ftp, ftps or sftp, holding no user name or password
 * (those have their own fields); username up to 128; secret is written, never read, and stored encrypted (1 byte to 64 KB, kept
 * exactly as typed); notes up to 10000.
 */
export type ServiceCredentialInput = {
  kind: ServiceCredentialKind;
  label: string;
  notes?: string | null | undefined;
  secret: string;
  url?: string | null | undefined;
  username?: string | null | undefined;
};

/** What a credential of a service is for. */
export type ServiceCredentialKind =
  | 'API_KEY'
  | 'CONTROL_PANEL'
  | 'FTP'
  | 'OTHER'
  | 'SFTP';

/** A patch: a field left out is unchanged. url, username and notes take null, which clears them; kind, label and secret take none. */
export type ServiceCredentialUpdateInput = {
  kind?: ServiceCredentialKind | null | undefined;
  label?: string | null | undefined;
  notes?: string | null | undefined;
  secret?: string | null | undefined;
  url?: string | null | undefined;
  username?: string | null | undefined;
};

/**
 * A new service. name is 1 to 100 characters, unique within its subdomain (else CONFLICT). port is 1 to 65535. idServer names the
 * server it runs on (else BAD_USER_INPUT). host is localhost, an IPv4 address or an IPv6 address (no brackets, zone or netmask),
 * blank or null for none, and only with a server (else BAD_USER_INPUT). A server, host and port that are all set are unique among
 * all services, localhost counting as 127.0.0.1 (else CONFLICT). The three billing fields come together or not at all: all null
 * (or left out), or priceCents, invoiceFrequency and paymentTermsDays all set. A service of a LAN website takes none
 * (BAD_USER_INPUT). The subdomain must exist, else NOT_FOUND.
 *
 * url is an http or https URL with no user name or password, at most 2048 characters. version is 1 to 100 characters, none a
 * control character. repositoryUrl is an http or https URL with no user name or password (a user name there is as often a
 * token), an ssh URL with no password, or git@host:path, at most 2048 characters. Each of the three is trimmed and takes blank
 * or null for none; any other value is BAD_USER_INPUT.
 */
export type ServiceInput = {
  host?: string | null | undefined;
  idServer?: string | number | null | undefined;
  idSubdomain: string | number;
  invoiceFrequency?: InvoiceFrequency | null | undefined;
  name: string;
  notes?: string | null | undefined;
  paymentTermsDays?: number | null | undefined;
  port?: number | null | undefined;
  priceCents?: number | null | undefined;
  repositoryUrl?: string | null | undefined;
  url?: string | null | undefined;
  version?: string | null | undefined;
};

/**
 * A patch: a field left out is unchanged; port, idServer, host, url, version, repositoryUrl and notes take null, which clears
 * them. The rules of ServiceInput hold for the service as the patch leaves it: removing the server of a service with a host takes
 * host: null too. The billing fields are written as a group: when the input names any of the three, an absent one counts as null,
 * and the three must be all null (the service is no longer invoiced on its own) or all set. A service does not move to another
 * subdomain.
 */
export type ServiceUpdateInput = {
  host?: string | null | undefined;
  idServer?: string | number | null | undefined;
  invoiceFrequency?: InvoiceFrequency | null | undefined;
  name?: string | null | undefined;
  notes?: string | null | undefined;
  paymentTermsDays?: number | null | undefined;
  port?: number | null | undefined;
  priceCents?: number | null | undefined;
  repositoryUrl?: string | null | undefined;
  url?: string | null | undefined;
  version?: string | null | undefined;
};

/**
 * The direction of one entry of a list's `sort` argument. Every list names its own sortable fields (an enum of its own) and takes
 * this one. The entries apply in order, and naming a field twice is BAD_USER_INPUT; null or an empty list is the list's default order.
 * Text is compared case-insensitively, a row with no value comes last in either direction, and the rows still equal after the last
 * entry are ordered by id in its direction.
 */
export type SortDirection =
  | 'ASC'
  | 'DESC';

/**
 * One other address of a server. label is 1 to 100 characters; host is a host name or an address, as an endpoint's; port 1 to
 * 65535.
 */
export type SshAddressInput = {
  host: string;
  label: string;
  port?: number | null | undefined;
};

/**
 * One step of an SSH login, as sshd's AuthenticationMethods names it: PUBLICKEY, PASSWORD, KEYBOARD_INTERACTIVE (the prompt a
 * one-time code or a push approval answers), GSSAPI_WITH_MIC (a Kerberos ticket) or HOSTBASED (the key of the client machine).
 */
export type SshAuthMethod =
  | 'GSSAPI_WITH_MIC'
  | 'HOSTBASED'
  | 'KEYBOARD_INTERACTIVE'
  | 'PASSWORD'
  | 'PUBLICKEY';

/**
 * The whole SSH endpoint of a server: what is left out takes its default. host is a host name or an address, up to 253
 * characters; port 1 to 65535. knockSequence and knockCloseSequence are up to 16 ports each; knockCloseSequence, knockDelayMs
 * (0 to 60000) and knockOpenSeconds (1 to 86400) need a knockSequence. idJumpUser is a user of another server that has an
 * endpoint, and the route it makes must not come back to this server.
 */
export type SshEndpointInput = {
  host: string;
  idJumpUser?: string | number | null | undefined;
  knockCloseSequence?: Array<KnockPortInput> | null | undefined;
  knockDelayMs?: number | null | undefined;
  knockOpenSeconds?: number | null | undefined;
  knockSequence?: Array<KnockPortInput> | null | undefined;
  port?: number | null | undefined;
};

/**
 * A new key of a user, or a new shared identity. publicKey and certificate are one line each ("type base64 comment", up to 16384 characters); certificate is for
 * CERTIFICATE keys only and its type ends in -cert-v01@openssh.com. location is up to 512 characters, with no double quote, not
 * starting with a hyphen. privateKey, passphrase and pin are written, never read, and stored encrypted (1 byte to 64 KB); pin is
 * for SECURITY_KEY keys only. A private key's line ends become LF and it ends with one.
 */
export type SshKeyInput = {
  certificate?: string | null | undefined;
  kind: SshKeyKind;
  label: string;
  location?: string | null | undefined;
  passphrase?: string | null | undefined;
  pin?: string | null | undefined;
  privateKey?: string | null | undefined;
  publicKey?: string | null | undefined;
};

/**
 * KEY is a key file, SECURITY_KEY a key held by a FIDO2 security key or passkey (the sk- key types), CERTIFICATE a key with a
 * certificate signed by the certificate authority the server trusts.
 */
export type SshKeyKind =
  | 'CERTIFICATE'
  | 'KEY'
  | 'SECURITY_KEY';

/**
 * A patch of a key or of a shared identity: a field left out is unchanged; null clears it (label takes none). The kind does not
 * change.
 */
export type SshKeyUpdateInput = {
  certificate?: string | null | undefined;
  label?: string | null | undefined;
  location?: string | null | undefined;
  passphrase?: string | null | undefined;
  pin?: string | null | undefined;
  privateKey?: string | null | undefined;
  publicKey?: string | null | undefined;
};

/**
 * A way to log in of a new user. methods is 1 to 4 steps, each but PUBLICKEY at most once. password and otp are
 * written, never read, and stored encrypted (1 byte to 64 KB, kept exactly as typed). notes is up to 10000 characters.
 */
export type SshLoginInput = {
  methods: Array<SshAuthMethod>;
  notes?: string | null | undefined;
  otp?: string | null | undefined;
  password?: string | null | undefined;
};

/**
 * A way to log in as the user is to have it, with the rules of SshLoginInput. id names a way the user has, which keeps what it
 * stores: password, otp or notes left out is unchanged, and null removes it. A way without an id is a new one.
 */
export type SshLoginUpdateInput = {
  id?: string | number | null | undefined;
  methods: Array<SshAuthMethod>;
  notes?: string | null | undefined;
  otp?: string | null | undefined;
  password?: string | null | undefined;
};

/**
 * A new SSH user. username is 1 to 128 letters, digits and _ . @ \ $ -, starting with a letter, a digit or _. logins is 1 to 8
 * ways, no way twice. keys is up to 16 keys made with the user: all or nothing.
 */
export type SshUserInput = {
  idServer: string | number;
  keys?: Array<SshKeyInput> | null | undefined;
  logins: Array<SshLoginInput>;
  username: string;
};

/**
 * A patch: a field left out is unchanged; username and logins take no null. logins is the whole list, in order, with the rules of
 * SshUserInput: a way of the user it does not name is deleted, secrets included. An id that is not a way of this user, or that
 * is named twice, is BAD_USER_INPUT.
 */
export type SshUserUpdateInput = {
  logins?: Array<SshLoginUpdateInput> | null | undefined;
  username?: string | null | undefined;
};

/**
 * A new subdomain. label is one or more labels joined by dots (staging, api.staging), or @ for the domain itself; an IDN label is
 * accepted and stored as its A-label. The FQDN it makes with the domain's name is at most 253 characters. The domain must exist,
 * else NOT_FOUND. A label already used under the domain is a CONFLICT. A service of a LAN website takes no price (BAD_USER_INPUT).
 *
 * It can be given everything at once, each list up to 50 entries (left out or null for none): services; idAppDatabaseUsers, existing
 * application database users to link (a repeated id counts once); newDatabaseUsers, users to make and link, each with newDatabase
 * making a database of its own.
 */
export type SubdomainInput = {
  environment?: Environment | null | undefined;
  idAppDatabaseUsers?: Array<string | number> | null | undefined;
  idDomain: string | number;
  label: string;
  newDatabaseUsers?: Array<SubdomainNewDatabaseUserInput> | null | undefined;
  notes?: string | null | undefined;
  services?: Array<SubdomainServiceInput> | null | undefined;
};

/** A database made with its first user, with the rules of AppDatabaseInput. */
export type SubdomainNewDatabaseInput = {
  idDbInstance: string | number;
  name: string;
};

/**
 * A new application database user the new subdomain uses. Exactly one of idAppDatabase (a database that exists) and newDatabase (one
 * made for this user) is set. The other fields are those of AppDatabaseUserInput, with the same rules; password is written, never
 * read.
 */
export type SubdomainNewDatabaseUserInput = {
  authDatabase?: string | null | undefined;
  hostPattern?: string | null | undefined;
  idAppDatabase?: string | number | null | undefined;
  newDatabase?: SubdomainNewDatabaseInput | null | undefined;
  notes?: string | null | undefined;
  password?: string | null | undefined;
  roles?: Array<string> | null | undefined;
  username: string;
};

/** A service made with its subdomain: ServiceInput without idSubdomain, with the same rules. */
export type SubdomainServiceInput = {
  host?: string | null | undefined;
  idServer?: string | number | null | undefined;
  invoiceFrequency?: InvoiceFrequency | null | undefined;
  name: string;
  notes?: string | null | undefined;
  paymentTermsDays?: number | null | undefined;
  port?: number | null | undefined;
  priceCents?: number | null | undefined;
  repositoryUrl?: string | null | undefined;
  url?: string | null | undefined;
  version?: string | null | undefined;
};

/**
 * A patch: a field left out is unchanged; environment and notes take null, which clears them. A subdomain does not move to another
 * domain.
 */
export type SubdomainUpdateInput = {
  environment?: Environment | null | undefined;
  label?: string | null | undefined;
  notes?: string | null | undefined;
};

/**
 * A new system user. username is 1 to 128 letters, digits and _ . @ \ $ -, starting with a letter, a digit or _. shell, one line
 * of at most 255 characters, password and notes are optional.
 */
export type SystemUserInput = {
  idServer: string | number;
  notes?: string | null | undefined;
  password?: string | null | undefined;
  shell?: string | null | undefined;
  username: string;
};

/** A patch: a field left out is unchanged; username takes no null, and null removes the shell, password or notes. */
export type SystemUserUpdateInput = {
  notes?: string | null | undefined;
  password?: string | null | undefined;
  shell?: string | null | undefined;
  username?: string | null | undefined;
};

export type AddClientNoteMutationVariables = Exact<{
  idClient: string | number;
  body: string;
}>;


export type AddClientNoteMutation = { addClientNote: { id: string } };

export type AddSshHostKeyMutationVariables = Exact<{
  idServer: string | number;
  publicKey: string;
}>;


export type AddSshHostKeyMutation = { addSshHostKey: { id: string } };

export type AppDatabaseUserConnectionQueryVariables = Exact<{
  id: string | number;
}>;


export type AppDatabaseUserConnectionQuery = { appDatabaseUser: { id: string, username: string, authDatabase: string | null, hostPattern: string | null, roles: Array<string>, secretId: string | null, appDatabase: { name: string, instance: { engine: DbEngine, topology: DbTopology, replicaSetName: string | null, tls: boolean, srvHost: string | null, params: { readonly [key: string]: string | number | boolean }, nodes: Array<{ host: string, port: number, position: number, nodeRole: string | null }> } } } };

export type ArchiveClientMutationVariables = Exact<{
  id: string | number;
}>;


export type ArchiveClientMutation = { archiveClient: { id: string, archivedAt: string | null } };

export type AuditActionsQueryVariables = Exact<{ [key: string]: never; }>;


export type AuditActionsQuery = { auditActions: Array<string> };

export type AuditEventsQueryVariables = Exact<{
  filter?: AuditEventFilter | null | undefined;
  sort?: Array<AuditEventSort> | AuditEventSort | null | undefined;
  limit?: number | null | undefined;
  offset?: number | null | undefined;
}>;


export type AuditEventsQuery = { auditEvents: { total: number, items: Array<{ id: string, occurredAt: string, action: string, entityType: string | null, entityId: string | null, ip: string | null, userAgent: string | null, detail: { readonly [key: string]: string | number | boolean } }> } };

export type ChangePasswordMutationVariables = Exact<{
  currentPassword: string;
  newPassword: string;
}>;


export type ChangePasswordMutation = { changePassword: { endedSessions: number, signedOut: boolean } };

export type ClientQueryVariables = Exact<{
  id: string | number;
}>;


export type ClientQuery = { client: { id: string, legalName: string, tradingName: string | null, vatNumber: string | null, taxCode: string | null, addressLine: string | null, postalCode: string | null, city: string | null, province: string | null, countryCode: string | null, email: string | null, phone: string | null, pec: string | null, sdiCode: string | null, billingEmail: string | null, billingAddressLine: string | null, billingPostalCode: string | null, billingCity: string | null, billingProvince: string | null, billingCountryCode: string | null, iban: string | null, contactName: string | null, contactPhone: string | null, contactEmail: string | null, archivedAt: string | null, createdAt: string, updatedAt: string, notes: Array<{ id: string, body: string, createdAt: string, updatedAt: string }>, domains: Array<{ id: string, kind: DomainKind, name: string, unicodeName: string, expiresOn: string | null, daysToExpiry: number | null }> } };

export type ClientExportQueryVariables = Exact<{
  search?: string | null | undefined;
  filter?: ClientFilter | null | undefined;
  sort?: Array<ClientSort> | ClientSort | null | undefined;
  limit?: number | null | undefined;
  offset?: number | null | undefined;
  includeArchived?: boolean | null | undefined;
}>;


export type ClientExportQuery = { clients: { total: number, items: Array<{ id: string, legalName: string, tradingName: string | null, vatNumber: string | null, taxCode: string | null, addressLine: string | null, postalCode: string | null, city: string | null, province: string | null, countryCode: string | null, email: string | null, phone: string | null, pec: string | null, sdiCode: string | null, billingEmail: string | null, billingAddressLine: string | null, billingPostalCode: string | null, billingCity: string | null, billingProvince: string | null, billingCountryCode: string | null, iban: string | null, contactName: string | null, contactPhone: string | null, contactEmail: string | null, archivedAt: string | null, createdAt: string }> } };

export type ClientHeadingQueryVariables = Exact<{
  id: string | number;
}>;


export type ClientHeadingQuery = { client: { id: string, legalName: string } };

export type ClientOptionsQueryVariables = Exact<{
  includeArchived?: boolean | null | undefined;
  search?: string | null | undefined;
}>;


export type ClientOptionsQuery = { clients: { total: number, items: Array<{ id: string, legalName: string }> } };

export type ClientStatisticsQueryVariables = Exact<{
  id: string | number;
}>;


export type ClientStatisticsQuery = { clientStats: { domains: number, subdomains: number, services: number, notes: number, yearlyCents: number, oneOffCents: number, nextExpiry: { domainId: string, domainName: string, expiresOn: string, daysToExpiry: number } | null, appDatabases: Array<{ engine: DbEngine, environment: Environment | null, databases: number, users: number }> } };

export type ClientsQueryVariables = Exact<{
  search?: string | null | undefined;
  filter?: ClientFilter | null | undefined;
  sort?: Array<ClientSort> | ClientSort | null | undefined;
  limit?: number | null | undefined;
  offset?: number | null | undefined;
  includeArchived?: boolean | null | undefined;
}>;


export type ClientsQuery = { clients: { total: number, items: Array<{ id: string, legalName: string, tradingName: string | null, city: string | null, email: string | null, archivedAt: string | null, createdAt: string }> } };

export type ConfirmPasswordMutationVariables = Exact<{
  password: string;
}>;


export type ConfirmPasswordMutation = { confirmPassword: boolean };

export type CreateAppDatabaseMutationVariables = Exact<{
  input: AppDatabaseInput;
}>;


export type CreateAppDatabaseMutation = { createAppDatabase: { id: string } };

export type CreateAppDatabaseUserMutationVariables = Exact<{
  input: AppDatabaseUserInput;
}>;


export type CreateAppDatabaseUserMutation = { createAppDatabaseUser: { id: string } };

export type CreateClientMutationVariables = Exact<{
  input: ClientInput;
}>;


export type CreateClientMutation = { createClient: { id: string } };

export type CreateDatacenterMutationVariables = Exact<{
  input: DatacenterInput;
}>;


export type CreateDatacenterMutation = { createDatacenter: { id: string } };

export type CreateDatacenterProviderMutationVariables = Exact<{
  input: DatacenterProviderInput;
}>;


export type CreateDatacenterProviderMutation = { createDatacenterProvider: { id: string } };

export type CreateDbAccountMutationVariables = Exact<{
  input: DbAccountInput;
}>;


export type CreateDbAccountMutation = { createDbAccount: { id: string } };

export type CreateDbInstanceMutationVariables = Exact<{
  input: DbInstanceInput;
}>;


export type CreateDbInstanceMutation = { createDbInstance: { id: string } };

export type CreateDomainMutationVariables = Exact<{
  input: DomainInput;
}>;


export type CreateDomainMutation = { createDomain: { id: string } };

export type CreateGpuMutationVariables = Exact<{
  input: GpuInput;
}>;


export type CreateGpuMutation = { createGpu: { id: string } };

export type CreateIsoImageMutationVariables = Exact<{
  input: IsoImageInput;
}>;


export type CreateIsoImageMutation = { createIsoImage: { id: string } };

export type CreateLanDomainMutationVariables = Exact<{
  input: LanDomainInput;
}>;


export type CreateLanDomainMutation = { createLanDomain: { id: string } };

export type CreateRegistrarMutationVariables = Exact<{
  input: RegistrarInput;
}>;


export type CreateRegistrarMutation = { createRegistrar: { id: string } };

export type CreateServerMutationVariables = Exact<{
  input: ServerInput;
}>;


export type CreateServerMutation = { createServer: { id: string } };

export type CreateServiceMutationVariables = Exact<{
  input: ServiceInput;
}>;


export type CreateServiceMutation = { createService: { id: string } };

export type CreateServiceCredentialMutationVariables = Exact<{
  idService: string | number;
  input: ServiceCredentialInput;
}>;


export type CreateServiceCredentialMutation = { createServiceCredential: { id: string } };

export type CreateSshIdentityMutationVariables = Exact<{
  input: SshKeyInput;
}>;


export type CreateSshIdentityMutation = { createSshIdentity: { id: string } };

export type CreateSshKeyMutationVariables = Exact<{
  idSshUser: string | number;
  input: SshKeyInput;
}>;


export type CreateSshKeyMutation = { createSshKey: { id: string } };

export type CreateSshUserMutationVariables = Exact<{
  input: SshUserInput;
}>;


export type CreateSshUserMutation = { createSshUser: { id: string } };

export type CreateSubdomainMutationVariables = Exact<{
  input: SubdomainInput;
}>;


export type CreateSubdomainMutation = { createSubdomain: { id: string } };

export type CreateSystemUserMutationVariables = Exact<{
  input: SystemUserInput;
}>;


export type CreateSystemUserMutation = { createSystemUser: { id: string } };

export type DatacenterQueryVariables = Exact<{
  id: string | number;
}>;


export type DatacenterQuery = { datacenter: { id: string, name: string, idDatacenterProvider: string | null, providerName: string | null, region: string | null, notes: string | null, createdAt: string, updatedAt: string, geoRegion: { name: string, latitude: number, longitude: number } | null, mapView: { latitude: number, longitude: number, zoom: number } | null } };

export type DatacenterMapQueryVariables = Exact<{ [key: string]: never; }>;


export type DatacenterMapQuery = { datacenterMap: { view: { latitude: number, longitude: number, zoom: number } | null, locations: Array<{ id: string, name: string, idDatacenterProvider: string | null, providerName: string | null, providerColor: string | null, servers: Array<string>, geoRegion: { name: string, latitude: number, longitude: number } }> } };

export type DatacenterOptionsQueryVariables = Exact<{ [key: string]: never; }>;


export type DatacenterOptionsQuery = { datacenters: { total: number, items: Array<{ id: string, name: string }> } };

export type DatacenterProviderQueryVariables = Exact<{
  id: string | number;
}>;


export type DatacenterProviderQuery = { datacenterProvider: { id: string, name: string, websiteUrl: string | null, username: string | null, secretId: string | null, logoDataUrl: string | null, color: string | null } };

export type DatacenterProviderLogosQueryVariables = Exact<{ [key: string]: never; }>;


export type DatacenterProviderLogosQuery = { datacenterProviders: { items: Array<{ id: string, logoDataUrl: string | null, color: string | null }> } };

export type DatacenterProviderOptionsQueryVariables = Exact<{ [key: string]: never; }>;


export type DatacenterProviderOptionsQuery = { datacenterProviders: { total: number, items: Array<{ id: string, name: string }> } };

export type DatacenterProvidersQueryVariables = Exact<{
  search?: string | null | undefined;
  filter?: DatacenterProviderFilter | null | undefined;
  sort?: Array<DatacenterProviderSort> | DatacenterProviderSort | null | undefined;
  limit?: number | null | undefined;
  offset?: number | null | undefined;
}>;


export type DatacenterProvidersQuery = { datacenterProviders: { total: number, items: Array<{ id: string, name: string, websiteUrl: string | null, username: string | null, secretId: string | null, logoDataUrl: string | null, createdAt: string }> } };

export type DatacentersQueryVariables = Exact<{
  search?: string | null | undefined;
  filter?: DatacenterFilter | null | undefined;
  sort?: Array<DatacenterSort> | DatacenterSort | null | undefined;
  limit?: number | null | undefined;
  offset?: number | null | undefined;
}>;


export type DatacentersQuery = { datacenters: { total: number, items: Array<{ id: string, name: string, idDatacenterProvider: string | null, providerName: string | null, region: string | null, createdAt: string, geoRegion: { name: string, latitude: number, longitude: number } | null }> } };

export type DbAccountConnectionQueryVariables = Exact<{
  id: string | number;
}>;


export type DbAccountConnectionQuery = { dbAccount: { id: string, username: string, authDatabase: string | null, hostPattern: string | null, roles: Array<string>, secretId: string | null, instance: { engine: DbEngine, topology: DbTopology, replicaSetName: string | null, tls: boolean, srvHost: string | null, params: { readonly [key: string]: string | number | boolean }, nodes: Array<{ host: string, port: number, position: number, nodeRole: string | null }> } } };

export type DbInstanceQueryVariables = Exact<{
  id: string | number;
}>;


export type DbInstanceQuery = { dbInstance: { id: string, engine: DbEngine, name: string, version: string | null, topology: DbTopology, replicaSetName: string | null, environments: Array<Environment>, tls: boolean, srvHost: string | null, params: { readonly [key: string]: string | number | boolean }, notes: string | null, createdAt: string, updatedAt: string, nodes: Array<{ id: string, idDatacenter: string, datacenterName: string, idServer: string | null, serverName: string | null, nodeRole: string | null, addresses: Array<{ host: string, port: number, customHost: string | null, customPort: number | null }> }>, accounts: Array<{ id: string, idDbInstance: string, username: string, authDatabase: string | null, hostPattern: string | null, roles: Array<string>, hasPassword: boolean, secretId: string | null, knownRoles: Array<string>, unknownRoles: Array<string>, notes: string | null, createdAt: string, updatedAt: string }>, appDatabases: Array<{ id: string, idDbInstance: string, name: string, subdomains: Array<{ id: string, idDomain: string, fqdn: string, unicodeFqdn: string }>, users: Array<{ id: string, idAppDatabase: string, username: string, authDatabase: string | null, hostPattern: string | null, roles: Array<string>, hasPassword: boolean, secretId: string | null, knownRoles: Array<string>, unknownRoles: Array<string>, notes: string | null }> }> } };

export type DbInstanceOptionsQueryVariables = Exact<{ [key: string]: never; }>;


export type DbInstanceOptionsQuery = { dbInstances: { total: number, items: Array<{ id: string, name: string, engine: DbEngine }> } };

export type DbInstancesQueryVariables = Exact<{
  search?: string | null | undefined;
  filter?: DbInstanceFilter | null | undefined;
  sort?: Array<DbInstanceSort> | DbInstanceSort | null | undefined;
  limit?: number | null | undefined;
  offset?: number | null | undefined;
  engine?: DbEngine | null | undefined;
  environment?: Environment | null | undefined;
  idDatacenter?: string | number | null | undefined;
  idDatacenterProvider?: string | number | null | undefined;
}>;


export type DbInstancesQuery = { dbInstances: { total: number, items: Array<{ id: string, engine: DbEngine, name: string, version: string | null, topology: DbTopology, environments: Array<Environment>, createdAt: string, nodes: Array<{ id: string, idDatacenter: string, datacenterName: string }> }> } };

export type DeleteAppDatabaseMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteAppDatabaseMutation = { deleteAppDatabase: boolean };

export type DeleteAppDatabaseUserMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteAppDatabaseUserMutation = { deleteAppDatabaseUser: boolean };

export type DeleteClientMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteClientMutation = { deleteClient: boolean };

export type DeleteClientNoteMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteClientNoteMutation = { deleteClientNote: boolean };

export type DeleteDatacenterMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteDatacenterMutation = { deleteDatacenter: boolean };

export type DeleteDatacenterProviderMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteDatacenterProviderMutation = { deleteDatacenterProvider: boolean };

export type DeleteDbAccountMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteDbAccountMutation = { deleteDbAccount: boolean };

export type DeleteDbInstanceMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteDbInstanceMutation = { deleteDbInstance: boolean };

export type DeleteDomainMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteDomainMutation = { deleteDomain: boolean };

export type DeleteGpuMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteGpuMutation = { deleteGpu: boolean };

export type DeleteIsoImageMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteIsoImageMutation = { deleteIsoImage: boolean };

export type DeleteRegistrarMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteRegistrarMutation = { deleteRegistrar: boolean };

export type DeleteServerMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteServerMutation = { deleteServer: boolean };

export type DeleteServiceMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteServiceMutation = { deleteService: boolean };

export type DeleteServiceCredentialMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteServiceCredentialMutation = { deleteServiceCredential: boolean };

export type DeleteSshEndpointMutationVariables = Exact<{
  idServer: string | number;
}>;


export type DeleteSshEndpointMutation = { deleteSshEndpoint: boolean };

export type DeleteSshHostKeyMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteSshHostKeyMutation = { deleteSshHostKey: boolean };

export type DeleteSshIdentityMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteSshIdentityMutation = { deleteSshIdentity: boolean };

export type DeleteSshKeyMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteSshKeyMutation = { deleteSshKey: boolean };

export type DeleteSshUserMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteSshUserMutation = { deleteSshUser: boolean };

export type DeleteSubdomainMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteSubdomainMutation = { deleteSubdomain: boolean };

export type DeleteSystemUserMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteSystemUserMutation = { deleteSystemUser: boolean };

export type DomainQueryVariables = Exact<{
  id: string | number;
}>;


export type DomainQuery = { domain: { id: string, kind: DomainKind, name: string, unicodeName: string, idRegistrar: string | null, registrarName: string | null, idClient: string | null, clientName: string | null, expiresOn: string | null, daysToExpiry: number | null, priceCents: number | null, invoiceFrequency: InvoiceFrequency | null, paymentTermsDays: number | null, autoRenew: boolean, notes: string | null, createdAt: string, updatedAt: string, subdomains: Array<{ id: string, idDomain: string, label: string, fqdn: string, unicodeFqdn: string, environment: Environment | null, notes: string | null, services: Array<{ id: string, idSubdomain: string, name: string, port: number | null, idServer: string | null, host: string | null, url: string | null, version: string | null, repositoryUrl: string | null, priceCents: number | null, invoiceFrequency: InvoiceFrequency | null, paymentTermsDays: number | null, notes: string | null, server: { id: string, name: string, datacenterName: string } | null, credentials: Array<{ id: string, kind: ServiceCredentialKind, label: string, url: string | null, username: string | null, secretId: string, notes: string | null }> }>, databaseUsers: Array<{ id: string, idAppDatabase: string, databaseName: string, idDbInstance: string, instanceName: string, engine: DbEngine, username: string, authDatabase: string | null, hostPattern: string | null, roles: Array<string>, unknownRoles: Array<string>, hasPassword: boolean, secretId: string | null, notes: string | null }> }> } };

export type DomainExportQueryVariables = Exact<{
  search?: string | null | undefined;
  filter?: DomainFilter | null | undefined;
  sort?: Array<DomainSort> | DomainSort | null | undefined;
  limit?: number | null | undefined;
  offset?: number | null | undefined;
  idClient?: string | number | null | undefined;
  idRegistrar?: string | number | null | undefined;
  expiringWithinDays?: number | null | undefined;
}>;


export type DomainExportQuery = { domains: { total: number, items: Array<{ id: string, name: string, unicodeName: string, registrarName: string | null, clientName: string | null, expiresOn: string | null, priceCents: number | null, invoiceFrequency: InvoiceFrequency | null, paymentTermsDays: number | null, autoRenew: boolean, notes: string | null }> } };

export type DomainsQueryVariables = Exact<{
  search?: string | null | undefined;
  filter?: DomainFilter | null | undefined;
  sort?: Array<DomainSort> | DomainSort | null | undefined;
  limit?: number | null | undefined;
  offset?: number | null | undefined;
  idClient?: string | number | null | undefined;
  idRegistrar?: string | number | null | undefined;
  expiringWithinDays?: number | null | undefined;
}>;


export type DomainsQuery = { domains: { total: number, items: Array<{ id: string, name: string, unicodeName: string, idRegistrar: string | null, registrarName: string | null, idClient: string | null, clientName: string | null, expiresOn: string | null, daysToExpiry: number | null, priceCents: number | null, invoiceFrequency: InvoiceFrequency | null }> } };

export type EngineStatsQueryVariables = Exact<{
  engine: DbEngine;
}>;


export type EngineStatsQuery = { engineStats: { instances: number, nodes: number, datacenters: number, accounts: number, clients: number, versions: Array<{ version: string | null, instances: number }>, appDatabases: Array<{ engine: DbEngine, environment: Environment | null, databases: number, users: number }> } };

export type GeoRegionSearchQueryVariables = Exact<{
  query: string;
}>;


export type GeoRegionSearchQuery = { geoRegionSearch: Array<{ name: string, latitude: number, longitude: number }> };

export type GlobalStatsQueryVariables = Exact<{ [key: string]: never; }>;


export type GlobalStatsQuery = { globalStats: { domains: number, subdomains: number, services: number, datacenters: number, clients: { active: number, archived: number }, instances: Array<{ engine: DbEngine, instances: number, nodes: number }>, appDatabases: Array<{ engine: DbEngine, environment: Environment | null, databases: number, users: number }>, expiry: { expired: number, within30Days: number, within60Days: number, within90Days: number }, staleCredentials: { total: number, byPurpose: Array<{ purpose: SecretPurpose, count: number }> }, revenue: { yearlyCents: number, oneOffCents: number, byRegistrar: Array<{ id: string, name: string, domains: number, yearlyCents: number, oneOffCents: number }>, topClients: Array<{ id: string, legalName: string, yearlyCents: number, oneOffCents: number }> } } };

export type GpusQueryVariables = Exact<{ [key: string]: never; }>;


export type GpusQuery = { gpus: { total: number, items: Array<{ id: string, name: string }> } };

export type InstanceDatabasesQueryVariables = Exact<{
  id: string | number;
}>;


export type InstanceDatabasesQuery = { dbInstance: { id: string, name: string, engine: DbEngine, topology: DbTopology, appDatabases: Array<{ id: string, name: string, users: Array<{ id: string, username: string }> }> } };

export type IsoImageOptionsQueryVariables = Exact<{ [key: string]: never; }>;


export type IsoImageOptionsQuery = { isoImages: { total: number, items: Array<{ id: string, name: string }> } };

export type IsoImagesQueryVariables = Exact<{ [key: string]: never; }>;


export type IsoImagesQuery = { isoImages: { total: number, items: Array<{ id: string, name: string, imageDataUrl: string | null }> } };

export type KnockServerMutationVariables = Exact<{
  idServer: string | number;
  sequence: KnockSequenceKind;
}>;


export type KnockServerMutation = { knockServer: boolean };

export type LanDomainsQueryVariables = Exact<{
  filter?: DomainFilter | null | undefined;
  sort?: Array<DomainSort> | DomainSort | null | undefined;
  limit?: number | null | undefined;
  offset?: number | null | undefined;
}>;


export type LanDomainsQuery = { domains: { total: number, items: Array<{ id: string, name: string, unicodeName: string, idClient: string | null, clientName: string | null }> } };

export type LinkSubdomainDatabaseUserMutationVariables = Exact<{
  idSubdomain: string | number;
  idAppDatabaseUser: string | number;
}>;


export type LinkSubdomainDatabaseUserMutation = { linkSubdomainDatabaseUser: boolean };

export type MeQueryVariables = Exact<{ [key: string]: never; }>;


export type MeQuery = { me: { email: string } };

export type NodeServersQueryVariables = Exact<{
  idDatacenter: string | number;
}>;


export type NodeServersQuery = { servers: { total: number, items: Array<{ id: string, name: string, privateIpv4: Array<string>, privateIpv6: Array<string>, publicIpv4: Array<string>, publicIpv6: Array<string>, floatingIps: Array<string> }> } };

export type PageNoteQueryVariables = Exact<{
  page: string;
}>;


export type PageNoteQuery = { pageNote: { page: string, body: string } | null };

export type ProviderServersQueryVariables = Exact<{
  idDatacenterProvider: string | number;
  filter?: ServerFilter | null | undefined;
  sort?: Array<ServerSort> | ServerSort | null | undefined;
  limit?: number | null | undefined;
  offset?: number | null | undefined;
}>;


export type ProviderServersQuery = { servers: { total: number, items: Array<{ id: string, name: string, notes: string | null, idDatacenter: string, datacenterName: string, publicIpv4: Array<string>, publicIpv6: Array<string>, privateIpv4: Array<string>, privateIpv6: Array<string>, floatingIps: Array<string>, cpuCount: number | null, ramGb: number | null, createdAt: string, disks: Array<{ sizeGb: number, technology: DiskTechnology }>, raidGroups: Array<{ kind: RaidKind, level: RaidLevel, disks: Array<{ sizeGb: number, technology: DiskTechnology }> }>, isoImage: { id: string, name: string, imageDataUrl: string | null } | null }> } };

export type RegistrarQueryVariables = Exact<{
  id: string | number;
}>;


export type RegistrarQuery = { registrar: { id: string, name: string, websiteUrl: string | null, iconDataUrl: string | null } };

export type RegistrarIconsQueryVariables = Exact<{ [key: string]: never; }>;


export type RegistrarIconsQuery = { registrars: { items: Array<{ id: string, iconDataUrl: string | null }> } };

export type RegistrarOptionsQueryVariables = Exact<{
  search?: string | null | undefined;
}>;


export type RegistrarOptionsQuery = { registrars: { total: number, items: Array<{ id: string, name: string }> } };

export type RegistrarsQueryVariables = Exact<{
  search?: string | null | undefined;
  filter?: RegistrarFilter | null | undefined;
  sort?: Array<RegistrarSort> | RegistrarSort | null | undefined;
  limit?: number | null | undefined;
  offset?: number | null | undefined;
}>;


export type RegistrarsQuery = { registrars: { total: number, items: Array<{ id: string, name: string, websiteUrl: string | null, iconDataUrl: string | null, createdAt: string }> } };

export type RequestEmailChangeMutationVariables = Exact<{
  newEmail: string;
  currentPassword: string;
}>;


export type RequestEmailChangeMutation = { requestEmailChange: boolean };

export type RevealSecretMutationVariables = Exact<{
  id: string | number;
}>;


export type RevealSecretMutation = { revealSecret: string };

export type SaveDatacenterDetailMapViewMutationVariables = Exact<{
  id: string | number;
  view: DatacenterMapViewInput;
}>;


export type SaveDatacenterDetailMapViewMutation = { saveDatacenterDetailMapView: boolean };

export type SaveDatacenterMapViewMutationVariables = Exact<{
  view: DatacenterMapViewInput;
}>;


export type SaveDatacenterMapViewMutation = { saveDatacenterMapView: boolean };

export type SavePageNoteMutationVariables = Exact<{
  page: string;
  body: string;
}>;


export type SavePageNoteMutation = { savePageNote: { page: string, body: string } | null };

export type ServerHardwareQueryVariables = Exact<{
  id: string | number;
}>;


export type ServerHardwareQuery = { server: { id: string, createdAt: string, model: string | null, cpuKind: CpuKind | null, cpuModel: string | null, cpuCount: number | null, cpuCores: number | null, cpuThreads: number | null, ramGb: number | null, monthlyPriceCents: number | null, monthlyPriceCurrency: Currency, renewalMonths: number | null, publicReverseDns: Array<{ address: string, name: string }>, disks: Array<{ sizeGb: number, technology: DiskTechnology, model: string | null, nvmeGen: number | null, sataSpeedMbps: number | null }>, raidGroups: Array<{ kind: RaidKind, level: RaidLevel, disks: Array<{ sizeGb: number, technology: DiskTechnology, model: string | null, nvmeGen: number | null, sataSpeedMbps: number | null }> }>, networkCards: Array<{ ports: number, speedMbps: number, model: string | null }>, gpus: Array<{ idGpu: string, name: string, quantity: number }>, isoImage: { id: string, name: string } | null } };

export type ServerOptionsQueryVariables = Exact<{ [key: string]: never; }>;


export type ServerOptionsQuery = { servers: { total: number, items: Array<{ id: string, name: string, datacenterName: string }> } };

export type ServersQueryVariables = Exact<{
  idDatacenter: string | number;
  filter?: ServerFilter | null | undefined;
  sort?: Array<ServerSort> | ServerSort | null | undefined;
  limit?: number | null | undefined;
  offset?: number | null | undefined;
}>;


export type ServersQuery = { servers: { total: number, items: Array<{ id: string, name: string, notes: string | null, idDatacenter: string, datacenterName: string, publicIpv4: Array<string>, publicIpv6: Array<string>, privateIpv4: Array<string>, privateIpv6: Array<string>, floatingIps: Array<string>, cpuCount: number | null, ramGb: number | null, createdAt: string, disks: Array<{ sizeGb: number, technology: DiskTechnology }>, raidGroups: Array<{ kind: RaidKind, level: RaidLevel, disks: Array<{ sizeGb: number, technology: DiskTechnology }> }>, isoImage: { id: string, name: string, imageDataUrl: string | null } | null }> } };

export type SessionQueryVariables = Exact<{ [key: string]: never; }>;


export type SessionQuery = { session: { expiresAt: string } };

export type SetSshAddressesMutationVariables = Exact<{
  idServer: string | number;
  addresses: Array<SshAddressInput> | SshAddressInput;
}>;


export type SetSshAddressesMutation = { setSshAddresses: Array<{ id: string }> };

export type SetSshEndpointMutationVariables = Exact<{
  idServer: string | number;
  input: SshEndpointInput;
}>;


export type SetSshEndpointMutation = { setSshEndpoint: { idServer: string } };

export type SetSshUserIdentitiesMutationVariables = Exact<{
  idSshUser: string | number;
  idIdentities: Array<string | number> | string | number;
}>;


export type SetSshUserIdentitiesMutation = { setSshUserIdentities: { id: string } };

export type SshIdentitiesQueryVariables = Exact<{
  search?: string | null | undefined;
  limit?: number | null | undefined;
  offset?: number | null | undefined;
}>;


export type SshIdentitiesQuery = { sshIdentities: { total: number, items: Array<{ id: string, kind: SshKeyKind, label: string, publicKey: string | null, certificate: string | null, location: string | null, privateKeySecretId: string | null, passphraseSecretId: string | null, pinSecretId: string | null, userCount: number }> } };

export type SshIdentityOptionsQueryVariables = Exact<{
  search?: string | null | undefined;
}>;


export type SshIdentityOptionsQuery = { sshIdentities: { total: number, items: Array<{ id: string, label: string }> } };

export type SshJumpUsersQueryVariables = Exact<{
  idServer: string | number;
}>;


export type SshJumpUsersQuery = { sshJumpUsers: Array<{ idUser: string, username: string, serverName: string, datacenterName: string }> };

export type SshServerQueryVariables = Exact<{
  id: string | number;
}>;


export type SshServerQuery = { server: { id: string, idDatacenter: string, datacenterName: string, name: string, notes: string | null, publicIpv4: Array<string>, publicIpv6: Array<string>, privateIpv4: Array<string>, privateIpv6: Array<string>, floatingIps: Array<string>, model: string | null, cpuKind: CpuKind | null, cpuModel: string | null, cpuCount: number | null, cpuCores: number | null, cpuThreads: number | null, ramGb: number | null, monthlyPriceCents: number | null, monthlyPriceCurrency: Currency, renewalMonths: number | null, nextRenewalOn: string | null, publicReverseDns: Array<{ address: string, name: string }>, disks: Array<{ sizeGb: number, technology: DiskTechnology, model: string | null, nvmeGen: number | null, sataSpeedMbps: number | null }>, raidGroups: Array<{ kind: RaidKind, level: RaidLevel, disks: Array<{ sizeGb: number, technology: DiskTechnology, model: string | null, nvmeGen: number | null, sataSpeedMbps: number | null }> }>, networkCards: Array<{ ports: number, speedMbps: number, model: string | null }>, gpus: Array<{ idGpu: string, name: string, quantity: number }>, isoImage: { id: string, name: string, imageDataUrl: string | null } | null, sshEndpoint: { host: string, port: number, knockDelayMs: number | null, knockOpenSeconds: number | null, idJumpUser: string | null, knockSequence: Array<{ port: number, protocol: KnockProtocol }>, knockCloseSequence: Array<{ port: number, protocol: KnockProtocol }>, jumps: Array<{ idServer: string, serverName: string, idUser: string, username: string, host: string, port: number, keyLocations: Array<string>, knockDelayMs: number | null, knockSequence: Array<{ port: number, protocol: KnockProtocol }>, knockCloseSequence: Array<{ port: number, protocol: KnockProtocol }> }> } | null, sshAddresses: Array<{ id: string, label: string, host: string, port: number }>, sshHostKeys: Array<{ id: string, publicKey: string, keyType: string, fingerprint: string }>, systemUsers: Array<{ id: string, username: string, shell: string | null, notes: string | null, passwordSecretId: string | null }>, sshUsers: Array<{ id: string, username: string, logins: Array<{ id: string, methods: Array<SshAuthMethod>, passwordSecretId: string | null, otpSecretId: string | null, notes: string | null }>, keys: Array<{ id: string, kind: SshKeyKind, label: string, publicKey: string | null, certificate: string | null, location: string | null, privateKeySecretId: string | null, passphraseSecretId: string | null, pinSecretId: string | null }>, identities: Array<{ id: string, kind: SshKeyKind, label: string, location: string | null }> }> } };

export type UnarchiveClientMutationVariables = Exact<{
  id: string | number;
}>;


export type UnarchiveClientMutation = { unarchiveClient: { id: string, archivedAt: string | null } };

export type UnlinkSubdomainDatabaseUserMutationVariables = Exact<{
  idSubdomain: string | number;
  idAppDatabaseUser: string | number;
}>;


export type UnlinkSubdomainDatabaseUserMutation = { unlinkSubdomainDatabaseUser: boolean };

export type UpdateAppDatabaseMutationVariables = Exact<{
  id: string | number;
  input: AppDatabaseUpdateInput;
}>;


export type UpdateAppDatabaseMutation = { updateAppDatabase: { id: string } };

export type UpdateAppDatabaseUserMutationVariables = Exact<{
  id: string | number;
  input: AppDatabaseUserUpdateInput;
}>;


export type UpdateAppDatabaseUserMutation = { updateAppDatabaseUser: { id: string } };

export type UpdateClientMutationVariables = Exact<{
  id: string | number;
  input: ClientUpdateInput;
}>;


export type UpdateClientMutation = { updateClient: { id: string } };

export type UpdateClientNoteMutationVariables = Exact<{
  id: string | number;
  body: string;
}>;


export type UpdateClientNoteMutation = { updateClientNote: { id: string } };

export type UpdateDatacenterMutationVariables = Exact<{
  id: string | number;
  input: DatacenterUpdateInput;
}>;


export type UpdateDatacenterMutation = { updateDatacenter: { id: string } };

export type UpdateDatacenterProviderMutationVariables = Exact<{
  id: string | number;
  input: DatacenterProviderUpdateInput;
}>;


export type UpdateDatacenterProviderMutation = { updateDatacenterProvider: { id: string } };

export type UpdateDbAccountMutationVariables = Exact<{
  id: string | number;
  input: DbAccountUpdateInput;
}>;


export type UpdateDbAccountMutation = { updateDbAccount: { id: string } };

export type UpdateDbInstanceMutationVariables = Exact<{
  id: string | number;
  input: DbInstanceUpdateInput;
}>;


export type UpdateDbInstanceMutation = { updateDbInstance: { id: string } };

export type UpdateDomainMutationVariables = Exact<{
  id: string | number;
  input: DomainUpdateInput;
}>;


export type UpdateDomainMutation = { updateDomain: { id: string } };

export type UpdateGpuMutationVariables = Exact<{
  id: string | number;
  input: GpuInput;
}>;


export type UpdateGpuMutation = { updateGpu: { id: string } };

export type UpdateIsoImageMutationVariables = Exact<{
  id: string | number;
  input: IsoImageUpdateInput;
}>;


export type UpdateIsoImageMutation = { updateIsoImage: { id: string } };

export type UpdateLanDomainMutationVariables = Exact<{
  id: string | number;
  input: LanDomainUpdateInput;
}>;


export type UpdateLanDomainMutation = { updateLanDomain: { id: string } };

export type UpdateRegistrarMutationVariables = Exact<{
  id: string | number;
  input: RegistrarUpdateInput;
}>;


export type UpdateRegistrarMutation = { updateRegistrar: { id: string } };

export type UpdateServerMutationVariables = Exact<{
  id: string | number;
  input: ServerUpdateInput;
}>;


export type UpdateServerMutation = { updateServer: { id: string } };

export type UpdateServiceMutationVariables = Exact<{
  id: string | number;
  input: ServiceUpdateInput;
}>;


export type UpdateServiceMutation = { updateService: { id: string } };

export type UpdateServiceCredentialMutationVariables = Exact<{
  id: string | number;
  input: ServiceCredentialUpdateInput;
}>;


export type UpdateServiceCredentialMutation = { updateServiceCredential: { id: string } };

export type UpdateSshIdentityMutationVariables = Exact<{
  id: string | number;
  input: SshKeyUpdateInput;
}>;


export type UpdateSshIdentityMutation = { updateSshIdentity: { id: string } };

export type UpdateSshKeyMutationVariables = Exact<{
  id: string | number;
  input: SshKeyUpdateInput;
}>;


export type UpdateSshKeyMutation = { updateSshKey: { id: string } };

export type UpdateSshUserMutationVariables = Exact<{
  id: string | number;
  input: SshUserUpdateInput;
}>;


export type UpdateSshUserMutation = { updateSshUser: { id: string } };

export type UpdateSubdomainMutationVariables = Exact<{
  id: string | number;
  input: SubdomainUpdateInput;
}>;


export type UpdateSubdomainMutation = { updateSubdomain: { id: string } };

export type UpdateSystemUserMutationVariables = Exact<{
  id: string | number;
  input: SystemUserUpdateInput;
}>;


export type UpdateSystemUserMutation = { updateSystemUser: { id: string } };


export const AddClientNoteDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"AddClientNote"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idClient"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"body"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"addClientNote"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"idClient"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idClient"}}},{"kind":"Argument","name":{"kind":"Name","value":"body"},"value":{"kind":"Variable","name":{"kind":"Name","value":"body"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<AddClientNoteMutation, AddClientNoteMutationVariables>;
export const AddSshHostKeyDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"AddSshHostKey"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idServer"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"publicKey"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"addSshHostKey"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"idServer"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idServer"}}},{"kind":"Argument","name":{"kind":"Name","value":"publicKey"},"value":{"kind":"Variable","name":{"kind":"Name","value":"publicKey"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<AddSshHostKeyMutation, AddSshHostKeyMutationVariables>;
export const AppDatabaseUserConnectionDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"AppDatabaseUserConnection"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"appDatabaseUser"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"username"}},{"kind":"Field","name":{"kind":"Name","value":"authDatabase"}},{"kind":"Field","name":{"kind":"Name","value":"hostPattern"}},{"kind":"Field","name":{"kind":"Name","value":"roles"}},{"kind":"Field","name":{"kind":"Name","value":"secretId"}},{"kind":"Field","name":{"kind":"Name","value":"appDatabase"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"instance"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"engine"}},{"kind":"Field","name":{"kind":"Name","value":"topology"}},{"kind":"Field","name":{"kind":"Name","value":"replicaSetName"}},{"kind":"Field","name":{"kind":"Name","value":"tls"}},{"kind":"Field","name":{"kind":"Name","value":"srvHost"}},{"kind":"Field","name":{"kind":"Name","value":"params"}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"host"}},{"kind":"Field","name":{"kind":"Name","value":"port"}},{"kind":"Field","name":{"kind":"Name","value":"position"}},{"kind":"Field","name":{"kind":"Name","value":"nodeRole"}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<AppDatabaseUserConnectionQuery, AppDatabaseUserConnectionQueryVariables>;
export const ArchiveClientDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"ArchiveClient"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"archiveClient"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"archivedAt"}}]}}]}}]} as unknown as DocumentNode<ArchiveClientMutation, ArchiveClientMutationVariables>;
export const AuditActionsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"AuditActions"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"auditActions"}}]}}]} as unknown as DocumentNode<AuditActionsQuery, AuditActionsQueryVariables>;
export const AuditEventsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"AuditEvents"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"filter"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"AuditEventFilter"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"sort"}},"type":{"kind":"ListType","type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"AuditEventSort"}}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"limit"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"offset"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"auditEvents"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"filter"},"value":{"kind":"Variable","name":{"kind":"Name","value":"filter"}}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"Variable","name":{"kind":"Name","value":"sort"}}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"Variable","name":{"kind":"Name","value":"limit"}}},{"kind":"Argument","name":{"kind":"Name","value":"offset"},"value":{"kind":"Variable","name":{"kind":"Name","value":"offset"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"occurredAt"}},{"kind":"Field","name":{"kind":"Name","value":"action"}},{"kind":"Field","name":{"kind":"Name","value":"entityType"}},{"kind":"Field","name":{"kind":"Name","value":"entityId"}},{"kind":"Field","name":{"kind":"Name","value":"ip"}},{"kind":"Field","name":{"kind":"Name","value":"userAgent"}},{"kind":"Field","name":{"kind":"Name","value":"detail"}}]}}]}}]}}]} as unknown as DocumentNode<AuditEventsQuery, AuditEventsQueryVariables>;
export const ChangePasswordDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"ChangePassword"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"currentPassword"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"newPassword"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"changePassword"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"currentPassword"},"value":{"kind":"Variable","name":{"kind":"Name","value":"currentPassword"}}},{"kind":"Argument","name":{"kind":"Name","value":"newPassword"},"value":{"kind":"Variable","name":{"kind":"Name","value":"newPassword"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"endedSessions"}},{"kind":"Field","name":{"kind":"Name","value":"signedOut"}}]}}]}}]} as unknown as DocumentNode<ChangePasswordMutation, ChangePasswordMutationVariables>;
export const ClientDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Client"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"client"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"legalName"}},{"kind":"Field","name":{"kind":"Name","value":"tradingName"}},{"kind":"Field","name":{"kind":"Name","value":"vatNumber"}},{"kind":"Field","name":{"kind":"Name","value":"taxCode"}},{"kind":"Field","name":{"kind":"Name","value":"addressLine"}},{"kind":"Field","name":{"kind":"Name","value":"postalCode"}},{"kind":"Field","name":{"kind":"Name","value":"city"}},{"kind":"Field","name":{"kind":"Name","value":"province"}},{"kind":"Field","name":{"kind":"Name","value":"countryCode"}},{"kind":"Field","name":{"kind":"Name","value":"email"}},{"kind":"Field","name":{"kind":"Name","value":"phone"}},{"kind":"Field","name":{"kind":"Name","value":"pec"}},{"kind":"Field","name":{"kind":"Name","value":"sdiCode"}},{"kind":"Field","name":{"kind":"Name","value":"billingEmail"}},{"kind":"Field","name":{"kind":"Name","value":"billingAddressLine"}},{"kind":"Field","name":{"kind":"Name","value":"billingPostalCode"}},{"kind":"Field","name":{"kind":"Name","value":"billingCity"}},{"kind":"Field","name":{"kind":"Name","value":"billingProvince"}},{"kind":"Field","name":{"kind":"Name","value":"billingCountryCode"}},{"kind":"Field","name":{"kind":"Name","value":"iban"}},{"kind":"Field","name":{"kind":"Name","value":"contactName"}},{"kind":"Field","name":{"kind":"Name","value":"contactPhone"}},{"kind":"Field","name":{"kind":"Name","value":"contactEmail"}},{"kind":"Field","name":{"kind":"Name","value":"archivedAt"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"updatedAt"}},{"kind":"Field","name":{"kind":"Name","value":"notes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"body"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"updatedAt"}}]}},{"kind":"Field","name":{"kind":"Name","value":"domains"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"unicodeName"}},{"kind":"Field","name":{"kind":"Name","value":"expiresOn"}},{"kind":"Field","name":{"kind":"Name","value":"daysToExpiry"}}]}}]}}]}}]} as unknown as DocumentNode<ClientQuery, ClientQueryVariables>;
export const ClientExportDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"ClientExport"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"search"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"filter"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"ClientFilter"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"sort"}},"type":{"kind":"ListType","type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ClientSort"}}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"limit"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"offset"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"includeArchived"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Boolean"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"clients"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"search"},"value":{"kind":"Variable","name":{"kind":"Name","value":"search"}}},{"kind":"Argument","name":{"kind":"Name","value":"filter"},"value":{"kind":"Variable","name":{"kind":"Name","value":"filter"}}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"Variable","name":{"kind":"Name","value":"sort"}}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"Variable","name":{"kind":"Name","value":"limit"}}},{"kind":"Argument","name":{"kind":"Name","value":"offset"},"value":{"kind":"Variable","name":{"kind":"Name","value":"offset"}}},{"kind":"Argument","name":{"kind":"Name","value":"includeArchived"},"value":{"kind":"Variable","name":{"kind":"Name","value":"includeArchived"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"legalName"}},{"kind":"Field","name":{"kind":"Name","value":"tradingName"}},{"kind":"Field","name":{"kind":"Name","value":"vatNumber"}},{"kind":"Field","name":{"kind":"Name","value":"taxCode"}},{"kind":"Field","name":{"kind":"Name","value":"addressLine"}},{"kind":"Field","name":{"kind":"Name","value":"postalCode"}},{"kind":"Field","name":{"kind":"Name","value":"city"}},{"kind":"Field","name":{"kind":"Name","value":"province"}},{"kind":"Field","name":{"kind":"Name","value":"countryCode"}},{"kind":"Field","name":{"kind":"Name","value":"email"}},{"kind":"Field","name":{"kind":"Name","value":"phone"}},{"kind":"Field","name":{"kind":"Name","value":"pec"}},{"kind":"Field","name":{"kind":"Name","value":"sdiCode"}},{"kind":"Field","name":{"kind":"Name","value":"billingEmail"}},{"kind":"Field","name":{"kind":"Name","value":"billingAddressLine"}},{"kind":"Field","name":{"kind":"Name","value":"billingPostalCode"}},{"kind":"Field","name":{"kind":"Name","value":"billingCity"}},{"kind":"Field","name":{"kind":"Name","value":"billingProvince"}},{"kind":"Field","name":{"kind":"Name","value":"billingCountryCode"}},{"kind":"Field","name":{"kind":"Name","value":"iban"}},{"kind":"Field","name":{"kind":"Name","value":"contactName"}},{"kind":"Field","name":{"kind":"Name","value":"contactPhone"}},{"kind":"Field","name":{"kind":"Name","value":"contactEmail"}},{"kind":"Field","name":{"kind":"Name","value":"archivedAt"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}}]}}]}}]}}]} as unknown as DocumentNode<ClientExportQuery, ClientExportQueryVariables>;
export const ClientHeadingDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"ClientHeading"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"client"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"legalName"}}]}}]}}]} as unknown as DocumentNode<ClientHeadingQuery, ClientHeadingQueryVariables>;
export const ClientOptionsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"ClientOptions"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"includeArchived"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Boolean"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"search"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"clients"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"IntValue","value":"100"}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"ListValue","values":[{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"field"},"value":{"kind":"EnumValue","value":"LEGAL_NAME"}},{"kind":"ObjectField","name":{"kind":"Name","value":"direction"},"value":{"kind":"EnumValue","value":"ASC"}}]}]}},{"kind":"Argument","name":{"kind":"Name","value":"includeArchived"},"value":{"kind":"Variable","name":{"kind":"Name","value":"includeArchived"}}},{"kind":"Argument","name":{"kind":"Name","value":"search"},"value":{"kind":"Variable","name":{"kind":"Name","value":"search"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"legalName"}}]}}]}}]}}]} as unknown as DocumentNode<ClientOptionsQuery, ClientOptionsQueryVariables>;
export const ClientStatisticsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"ClientStatistics"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"clientStats"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"domains"}},{"kind":"Field","name":{"kind":"Name","value":"subdomains"}},{"kind":"Field","name":{"kind":"Name","value":"services"}},{"kind":"Field","name":{"kind":"Name","value":"notes"}},{"kind":"Field","name":{"kind":"Name","value":"yearlyCents"}},{"kind":"Field","name":{"kind":"Name","value":"oneOffCents"}},{"kind":"Field","name":{"kind":"Name","value":"nextExpiry"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"domainId"}},{"kind":"Field","name":{"kind":"Name","value":"domainName"}},{"kind":"Field","name":{"kind":"Name","value":"expiresOn"}},{"kind":"Field","name":{"kind":"Name","value":"daysToExpiry"}}]}},{"kind":"Field","name":{"kind":"Name","value":"appDatabases"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"engine"}},{"kind":"Field","name":{"kind":"Name","value":"environment"}},{"kind":"Field","name":{"kind":"Name","value":"databases"}},{"kind":"Field","name":{"kind":"Name","value":"users"}}]}}]}}]}}]} as unknown as DocumentNode<ClientStatisticsQuery, ClientStatisticsQueryVariables>;
export const ClientsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Clients"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"search"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"filter"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"ClientFilter"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"sort"}},"type":{"kind":"ListType","type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ClientSort"}}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"limit"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"offset"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"includeArchived"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Boolean"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"clients"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"search"},"value":{"kind":"Variable","name":{"kind":"Name","value":"search"}}},{"kind":"Argument","name":{"kind":"Name","value":"filter"},"value":{"kind":"Variable","name":{"kind":"Name","value":"filter"}}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"Variable","name":{"kind":"Name","value":"sort"}}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"Variable","name":{"kind":"Name","value":"limit"}}},{"kind":"Argument","name":{"kind":"Name","value":"offset"},"value":{"kind":"Variable","name":{"kind":"Name","value":"offset"}}},{"kind":"Argument","name":{"kind":"Name","value":"includeArchived"},"value":{"kind":"Variable","name":{"kind":"Name","value":"includeArchived"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"legalName"}},{"kind":"Field","name":{"kind":"Name","value":"tradingName"}},{"kind":"Field","name":{"kind":"Name","value":"city"}},{"kind":"Field","name":{"kind":"Name","value":"email"}},{"kind":"Field","name":{"kind":"Name","value":"archivedAt"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}}]}}]}}]}}]} as unknown as DocumentNode<ClientsQuery, ClientsQueryVariables>;
export const ConfirmPasswordDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"ConfirmPassword"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"password"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"confirmPassword"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"password"},"value":{"kind":"Variable","name":{"kind":"Name","value":"password"}}}]}]}}]} as unknown as DocumentNode<ConfirmPasswordMutation, ConfirmPasswordMutationVariables>;
export const CreateAppDatabaseDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateAppDatabase"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"AppDatabaseInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createAppDatabase"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateAppDatabaseMutation, CreateAppDatabaseMutationVariables>;
export const CreateAppDatabaseUserDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateAppDatabaseUser"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"AppDatabaseUserInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createAppDatabaseUser"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateAppDatabaseUserMutation, CreateAppDatabaseUserMutationVariables>;
export const CreateClientDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateClient"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ClientInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createClient"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateClientMutation, CreateClientMutationVariables>;
export const CreateDatacenterDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateDatacenter"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DatacenterInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createDatacenter"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateDatacenterMutation, CreateDatacenterMutationVariables>;
export const CreateDatacenterProviderDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateDatacenterProvider"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DatacenterProviderInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createDatacenterProvider"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateDatacenterProviderMutation, CreateDatacenterProviderMutationVariables>;
export const CreateDbAccountDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateDbAccount"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DbAccountInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createDbAccount"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateDbAccountMutation, CreateDbAccountMutationVariables>;
export const CreateDbInstanceDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateDbInstance"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DbInstanceInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createDbInstance"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateDbInstanceMutation, CreateDbInstanceMutationVariables>;
export const CreateDomainDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateDomain"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DomainInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createDomain"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateDomainMutation, CreateDomainMutationVariables>;
export const CreateGpuDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateGpu"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"GpuInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createGpu"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateGpuMutation, CreateGpuMutationVariables>;
export const CreateIsoImageDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateIsoImage"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"IsoImageInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createIsoImage"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateIsoImageMutation, CreateIsoImageMutationVariables>;
export const CreateLanDomainDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateLanDomain"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"LanDomainInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createLanDomain"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateLanDomainMutation, CreateLanDomainMutationVariables>;
export const CreateRegistrarDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateRegistrar"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"RegistrarInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createRegistrar"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateRegistrarMutation, CreateRegistrarMutationVariables>;
export const CreateServerDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateServer"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ServerInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createServer"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateServerMutation, CreateServerMutationVariables>;
export const CreateServiceDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateService"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ServiceInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createService"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateServiceMutation, CreateServiceMutationVariables>;
export const CreateServiceCredentialDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateServiceCredential"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idService"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ServiceCredentialInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createServiceCredential"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"idService"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idService"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateServiceCredentialMutation, CreateServiceCredentialMutationVariables>;
export const CreateSshIdentityDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateSshIdentity"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SshKeyInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createSshIdentity"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateSshIdentityMutation, CreateSshIdentityMutationVariables>;
export const CreateSshKeyDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateSshKey"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idSshUser"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SshKeyInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createSshKey"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"idSshUser"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idSshUser"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateSshKeyMutation, CreateSshKeyMutationVariables>;
export const CreateSshUserDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateSshUser"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SshUserInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createSshUser"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateSshUserMutation, CreateSshUserMutationVariables>;
export const CreateSubdomainDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateSubdomain"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SubdomainInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createSubdomain"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateSubdomainMutation, CreateSubdomainMutationVariables>;
export const CreateSystemUserDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateSystemUser"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SystemUserInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createSystemUser"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<CreateSystemUserMutation, CreateSystemUserMutationVariables>;
export const DatacenterDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Datacenter"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"datacenter"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"idDatacenterProvider"}},{"kind":"Field","name":{"kind":"Name","value":"providerName"}},{"kind":"Field","name":{"kind":"Name","value":"region"}},{"kind":"Field","name":{"kind":"Name","value":"geoRegion"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"latitude"}},{"kind":"Field","name":{"kind":"Name","value":"longitude"}}]}},{"kind":"Field","name":{"kind":"Name","value":"notes"}},{"kind":"Field","name":{"kind":"Name","value":"mapView"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"latitude"}},{"kind":"Field","name":{"kind":"Name","value":"longitude"}},{"kind":"Field","name":{"kind":"Name","value":"zoom"}}]}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"updatedAt"}}]}}]}}]} as unknown as DocumentNode<DatacenterQuery, DatacenterQueryVariables>;
export const DatacenterMapDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"DatacenterMap"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"datacenterMap"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"view"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"latitude"}},{"kind":"Field","name":{"kind":"Name","value":"longitude"}},{"kind":"Field","name":{"kind":"Name","value":"zoom"}}]}},{"kind":"Field","name":{"kind":"Name","value":"locations"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"idDatacenterProvider"}},{"kind":"Field","name":{"kind":"Name","value":"providerName"}},{"kind":"Field","name":{"kind":"Name","value":"providerColor"}},{"kind":"Field","name":{"kind":"Name","value":"geoRegion"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"latitude"}},{"kind":"Field","name":{"kind":"Name","value":"longitude"}}]}},{"kind":"Field","name":{"kind":"Name","value":"servers"}}]}}]}}]}}]} as unknown as DocumentNode<DatacenterMapQuery, DatacenterMapQueryVariables>;
export const DatacenterOptionsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"DatacenterOptions"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"datacenters"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"IntValue","value":"100"}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"ListValue","values":[{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"field"},"value":{"kind":"EnumValue","value":"NAME"}},{"kind":"ObjectField","name":{"kind":"Name","value":"direction"},"value":{"kind":"EnumValue","value":"ASC"}}]}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}}]}}]}}]}}]} as unknown as DocumentNode<DatacenterOptionsQuery, DatacenterOptionsQueryVariables>;
export const DatacenterProviderDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"DatacenterProvider"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"datacenterProvider"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"websiteUrl"}},{"kind":"Field","name":{"kind":"Name","value":"username"}},{"kind":"Field","name":{"kind":"Name","value":"secretId"}},{"kind":"Field","name":{"kind":"Name","value":"logoDataUrl"}},{"kind":"Field","name":{"kind":"Name","value":"color"}}]}}]}}]} as unknown as DocumentNode<DatacenterProviderQuery, DatacenterProviderQueryVariables>;
export const DatacenterProviderLogosDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"DatacenterProviderLogos"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"datacenterProviders"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"IntValue","value":"100"}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"ListValue","values":[{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"field"},"value":{"kind":"EnumValue","value":"NAME"}},{"kind":"ObjectField","name":{"kind":"Name","value":"direction"},"value":{"kind":"EnumValue","value":"ASC"}}]}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"logoDataUrl"}},{"kind":"Field","name":{"kind":"Name","value":"color"}}]}}]}}]}}]} as unknown as DocumentNode<DatacenterProviderLogosQuery, DatacenterProviderLogosQueryVariables>;
export const DatacenterProviderOptionsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"DatacenterProviderOptions"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"datacenterProviders"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"IntValue","value":"100"}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"ListValue","values":[{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"field"},"value":{"kind":"EnumValue","value":"NAME"}},{"kind":"ObjectField","name":{"kind":"Name","value":"direction"},"value":{"kind":"EnumValue","value":"ASC"}}]}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}}]}}]}}]}}]} as unknown as DocumentNode<DatacenterProviderOptionsQuery, DatacenterProviderOptionsQueryVariables>;
export const DatacenterProvidersDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"DatacenterProviders"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"search"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"filter"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"DatacenterProviderFilter"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"sort"}},"type":{"kind":"ListType","type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DatacenterProviderSort"}}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"limit"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"offset"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"datacenterProviders"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"search"},"value":{"kind":"Variable","name":{"kind":"Name","value":"search"}}},{"kind":"Argument","name":{"kind":"Name","value":"filter"},"value":{"kind":"Variable","name":{"kind":"Name","value":"filter"}}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"Variable","name":{"kind":"Name","value":"sort"}}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"Variable","name":{"kind":"Name","value":"limit"}}},{"kind":"Argument","name":{"kind":"Name","value":"offset"},"value":{"kind":"Variable","name":{"kind":"Name","value":"offset"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"websiteUrl"}},{"kind":"Field","name":{"kind":"Name","value":"username"}},{"kind":"Field","name":{"kind":"Name","value":"secretId"}},{"kind":"Field","name":{"kind":"Name","value":"logoDataUrl"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}}]}}]}}]}}]} as unknown as DocumentNode<DatacenterProvidersQuery, DatacenterProvidersQueryVariables>;
export const DatacentersDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Datacenters"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"search"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"filter"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"DatacenterFilter"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"sort"}},"type":{"kind":"ListType","type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DatacenterSort"}}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"limit"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"offset"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"datacenters"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"search"},"value":{"kind":"Variable","name":{"kind":"Name","value":"search"}}},{"kind":"Argument","name":{"kind":"Name","value":"filter"},"value":{"kind":"Variable","name":{"kind":"Name","value":"filter"}}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"Variable","name":{"kind":"Name","value":"sort"}}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"Variable","name":{"kind":"Name","value":"limit"}}},{"kind":"Argument","name":{"kind":"Name","value":"offset"},"value":{"kind":"Variable","name":{"kind":"Name","value":"offset"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"idDatacenterProvider"}},{"kind":"Field","name":{"kind":"Name","value":"providerName"}},{"kind":"Field","name":{"kind":"Name","value":"region"}},{"kind":"Field","name":{"kind":"Name","value":"geoRegion"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"latitude"}},{"kind":"Field","name":{"kind":"Name","value":"longitude"}}]}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}}]}}]}}]}}]} as unknown as DocumentNode<DatacentersQuery, DatacentersQueryVariables>;
export const DbAccountConnectionDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"DbAccountConnection"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"dbAccount"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"username"}},{"kind":"Field","name":{"kind":"Name","value":"authDatabase"}},{"kind":"Field","name":{"kind":"Name","value":"hostPattern"}},{"kind":"Field","name":{"kind":"Name","value":"roles"}},{"kind":"Field","name":{"kind":"Name","value":"secretId"}},{"kind":"Field","name":{"kind":"Name","value":"instance"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"engine"}},{"kind":"Field","name":{"kind":"Name","value":"topology"}},{"kind":"Field","name":{"kind":"Name","value":"replicaSetName"}},{"kind":"Field","name":{"kind":"Name","value":"tls"}},{"kind":"Field","name":{"kind":"Name","value":"srvHost"}},{"kind":"Field","name":{"kind":"Name","value":"params"}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"host"}},{"kind":"Field","name":{"kind":"Name","value":"port"}},{"kind":"Field","name":{"kind":"Name","value":"position"}},{"kind":"Field","name":{"kind":"Name","value":"nodeRole"}}]}}]}}]}}]}}]} as unknown as DocumentNode<DbAccountConnectionQuery, DbAccountConnectionQueryVariables>;
export const DbInstanceDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"DbInstance"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"dbInstance"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"engine"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"topology"}},{"kind":"Field","name":{"kind":"Name","value":"replicaSetName"}},{"kind":"Field","name":{"kind":"Name","value":"environments"}},{"kind":"Field","name":{"kind":"Name","value":"tls"}},{"kind":"Field","name":{"kind":"Name","value":"srvHost"}},{"kind":"Field","name":{"kind":"Name","value":"params"}},{"kind":"Field","name":{"kind":"Name","value":"notes"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"updatedAt"}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"idDatacenter"}},{"kind":"Field","name":{"kind":"Name","value":"datacenterName"}},{"kind":"Field","name":{"kind":"Name","value":"idServer"}},{"kind":"Field","name":{"kind":"Name","value":"serverName"}},{"kind":"Field","name":{"kind":"Name","value":"addresses"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"host"}},{"kind":"Field","name":{"kind":"Name","value":"port"}},{"kind":"Field","name":{"kind":"Name","value":"customHost"}},{"kind":"Field","name":{"kind":"Name","value":"customPort"}}]}},{"kind":"Field","name":{"kind":"Name","value":"nodeRole"}}]}},{"kind":"Field","name":{"kind":"Name","value":"accounts"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"idDbInstance"}},{"kind":"Field","name":{"kind":"Name","value":"username"}},{"kind":"Field","name":{"kind":"Name","value":"authDatabase"}},{"kind":"Field","name":{"kind":"Name","value":"hostPattern"}},{"kind":"Field","name":{"kind":"Name","value":"roles"}},{"kind":"Field","name":{"kind":"Name","value":"hasPassword"}},{"kind":"Field","name":{"kind":"Name","value":"secretId"}},{"kind":"Field","name":{"kind":"Name","value":"knownRoles"}},{"kind":"Field","name":{"kind":"Name","value":"unknownRoles"}},{"kind":"Field","name":{"kind":"Name","value":"notes"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"updatedAt"}}]}},{"kind":"Field","name":{"kind":"Name","value":"appDatabases"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"idDbInstance"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"subdomains"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"idDomain"}},{"kind":"Field","name":{"kind":"Name","value":"fqdn"}},{"kind":"Field","name":{"kind":"Name","value":"unicodeFqdn"}}]}},{"kind":"Field","name":{"kind":"Name","value":"users"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"idAppDatabase"}},{"kind":"Field","name":{"kind":"Name","value":"username"}},{"kind":"Field","name":{"kind":"Name","value":"authDatabase"}},{"kind":"Field","name":{"kind":"Name","value":"hostPattern"}},{"kind":"Field","name":{"kind":"Name","value":"roles"}},{"kind":"Field","name":{"kind":"Name","value":"hasPassword"}},{"kind":"Field","name":{"kind":"Name","value":"secretId"}},{"kind":"Field","name":{"kind":"Name","value":"knownRoles"}},{"kind":"Field","name":{"kind":"Name","value":"unknownRoles"}},{"kind":"Field","name":{"kind":"Name","value":"notes"}}]}}]}}]}}]}}]} as unknown as DocumentNode<DbInstanceQuery, DbInstanceQueryVariables>;
export const DbInstanceOptionsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"DbInstanceOptions"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"dbInstances"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"IntValue","value":"100"}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"ListValue","values":[{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"field"},"value":{"kind":"EnumValue","value":"NAME"}},{"kind":"ObjectField","name":{"kind":"Name","value":"direction"},"value":{"kind":"EnumValue","value":"ASC"}}]}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"engine"}}]}}]}}]}}]} as unknown as DocumentNode<DbInstanceOptionsQuery, DbInstanceOptionsQueryVariables>;
export const DbInstancesDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"DbInstances"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"search"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"filter"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"DbInstanceFilter"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"sort"}},"type":{"kind":"ListType","type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DbInstanceSort"}}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"limit"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"offset"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"engine"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"DbEngine"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"environment"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Environment"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idDatacenter"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idDatacenterProvider"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"dbInstances"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"search"},"value":{"kind":"Variable","name":{"kind":"Name","value":"search"}}},{"kind":"Argument","name":{"kind":"Name","value":"filter"},"value":{"kind":"Variable","name":{"kind":"Name","value":"filter"}}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"Variable","name":{"kind":"Name","value":"sort"}}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"Variable","name":{"kind":"Name","value":"limit"}}},{"kind":"Argument","name":{"kind":"Name","value":"offset"},"value":{"kind":"Variable","name":{"kind":"Name","value":"offset"}}},{"kind":"Argument","name":{"kind":"Name","value":"engine"},"value":{"kind":"Variable","name":{"kind":"Name","value":"engine"}}},{"kind":"Argument","name":{"kind":"Name","value":"environment"},"value":{"kind":"Variable","name":{"kind":"Name","value":"environment"}}},{"kind":"Argument","name":{"kind":"Name","value":"idDatacenter"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idDatacenter"}}},{"kind":"Argument","name":{"kind":"Name","value":"idDatacenterProvider"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idDatacenterProvider"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"engine"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"topology"}},{"kind":"Field","name":{"kind":"Name","value":"environments"}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"idDatacenter"}},{"kind":"Field","name":{"kind":"Name","value":"datacenterName"}}]}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}}]}}]}}]}}]} as unknown as DocumentNode<DbInstancesQuery, DbInstancesQueryVariables>;
export const DeleteAppDatabaseDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteAppDatabase"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteAppDatabase"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteAppDatabaseMutation, DeleteAppDatabaseMutationVariables>;
export const DeleteAppDatabaseUserDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteAppDatabaseUser"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteAppDatabaseUser"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteAppDatabaseUserMutation, DeleteAppDatabaseUserMutationVariables>;
export const DeleteClientDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteClient"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteClient"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteClientMutation, DeleteClientMutationVariables>;
export const DeleteClientNoteDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteClientNote"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteClientNote"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteClientNoteMutation, DeleteClientNoteMutationVariables>;
export const DeleteDatacenterDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteDatacenter"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteDatacenter"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteDatacenterMutation, DeleteDatacenterMutationVariables>;
export const DeleteDatacenterProviderDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteDatacenterProvider"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteDatacenterProvider"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteDatacenterProviderMutation, DeleteDatacenterProviderMutationVariables>;
export const DeleteDbAccountDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteDbAccount"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteDbAccount"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteDbAccountMutation, DeleteDbAccountMutationVariables>;
export const DeleteDbInstanceDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteDbInstance"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteDbInstance"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteDbInstanceMutation, DeleteDbInstanceMutationVariables>;
export const DeleteDomainDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteDomain"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteDomain"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteDomainMutation, DeleteDomainMutationVariables>;
export const DeleteGpuDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteGpu"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteGpu"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteGpuMutation, DeleteGpuMutationVariables>;
export const DeleteIsoImageDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteIsoImage"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteIsoImage"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteIsoImageMutation, DeleteIsoImageMutationVariables>;
export const DeleteRegistrarDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteRegistrar"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteRegistrar"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteRegistrarMutation, DeleteRegistrarMutationVariables>;
export const DeleteServerDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteServer"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteServer"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteServerMutation, DeleteServerMutationVariables>;
export const DeleteServiceDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteService"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteService"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteServiceMutation, DeleteServiceMutationVariables>;
export const DeleteServiceCredentialDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteServiceCredential"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteServiceCredential"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteServiceCredentialMutation, DeleteServiceCredentialMutationVariables>;
export const DeleteSshEndpointDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteSshEndpoint"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idServer"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteSshEndpoint"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"idServer"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idServer"}}}]}]}}]} as unknown as DocumentNode<DeleteSshEndpointMutation, DeleteSshEndpointMutationVariables>;
export const DeleteSshHostKeyDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteSshHostKey"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteSshHostKey"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteSshHostKeyMutation, DeleteSshHostKeyMutationVariables>;
export const DeleteSshIdentityDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteSshIdentity"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteSshIdentity"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteSshIdentityMutation, DeleteSshIdentityMutationVariables>;
export const DeleteSshKeyDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteSshKey"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteSshKey"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteSshKeyMutation, DeleteSshKeyMutationVariables>;
export const DeleteSshUserDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteSshUser"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteSshUser"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteSshUserMutation, DeleteSshUserMutationVariables>;
export const DeleteSubdomainDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteSubdomain"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteSubdomain"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteSubdomainMutation, DeleteSubdomainMutationVariables>;
export const DeleteSystemUserDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteSystemUser"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteSystemUser"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<DeleteSystemUserMutation, DeleteSystemUserMutationVariables>;
export const DomainDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Domain"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"domain"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"unicodeName"}},{"kind":"Field","name":{"kind":"Name","value":"idRegistrar"}},{"kind":"Field","name":{"kind":"Name","value":"registrarName"}},{"kind":"Field","name":{"kind":"Name","value":"idClient"}},{"kind":"Field","name":{"kind":"Name","value":"clientName"}},{"kind":"Field","name":{"kind":"Name","value":"expiresOn"}},{"kind":"Field","name":{"kind":"Name","value":"daysToExpiry"}},{"kind":"Field","name":{"kind":"Name","value":"priceCents"}},{"kind":"Field","name":{"kind":"Name","value":"invoiceFrequency"}},{"kind":"Field","name":{"kind":"Name","value":"paymentTermsDays"}},{"kind":"Field","name":{"kind":"Name","value":"autoRenew"}},{"kind":"Field","name":{"kind":"Name","value":"notes"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"updatedAt"}},{"kind":"Field","name":{"kind":"Name","value":"subdomains"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"idDomain"}},{"kind":"Field","name":{"kind":"Name","value":"label"}},{"kind":"Field","name":{"kind":"Name","value":"fqdn"}},{"kind":"Field","name":{"kind":"Name","value":"unicodeFqdn"}},{"kind":"Field","name":{"kind":"Name","value":"environment"}},{"kind":"Field","name":{"kind":"Name","value":"notes"}},{"kind":"Field","name":{"kind":"Name","value":"services"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"idSubdomain"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"port"}},{"kind":"Field","name":{"kind":"Name","value":"idServer"}},{"kind":"Field","name":{"kind":"Name","value":"server"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"datacenterName"}}]}},{"kind":"Field","name":{"kind":"Name","value":"host"}},{"kind":"Field","name":{"kind":"Name","value":"url"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"repositoryUrl"}},{"kind":"Field","name":{"kind":"Name","value":"priceCents"}},{"kind":"Field","name":{"kind":"Name","value":"invoiceFrequency"}},{"kind":"Field","name":{"kind":"Name","value":"paymentTermsDays"}},{"kind":"Field","name":{"kind":"Name","value":"notes"}},{"kind":"Field","name":{"kind":"Name","value":"credentials"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"label"}},{"kind":"Field","name":{"kind":"Name","value":"url"}},{"kind":"Field","name":{"kind":"Name","value":"username"}},{"kind":"Field","name":{"kind":"Name","value":"secretId"}},{"kind":"Field","name":{"kind":"Name","value":"notes"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"databaseUsers"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"idAppDatabase"}},{"kind":"Field","name":{"kind":"Name","value":"databaseName"}},{"kind":"Field","name":{"kind":"Name","value":"idDbInstance"}},{"kind":"Field","name":{"kind":"Name","value":"instanceName"}},{"kind":"Field","name":{"kind":"Name","value":"engine"}},{"kind":"Field","name":{"kind":"Name","value":"username"}},{"kind":"Field","name":{"kind":"Name","value":"authDatabase"}},{"kind":"Field","name":{"kind":"Name","value":"hostPattern"}},{"kind":"Field","name":{"kind":"Name","value":"roles"}},{"kind":"Field","name":{"kind":"Name","value":"unknownRoles"}},{"kind":"Field","name":{"kind":"Name","value":"hasPassword"}},{"kind":"Field","name":{"kind":"Name","value":"secretId"}},{"kind":"Field","name":{"kind":"Name","value":"notes"}}]}}]}}]}}]}}]} as unknown as DocumentNode<DomainQuery, DomainQueryVariables>;
export const DomainExportDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"DomainExport"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"search"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"filter"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"DomainFilter"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"sort"}},"type":{"kind":"ListType","type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DomainSort"}}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"limit"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"offset"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idClient"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idRegistrar"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"expiringWithinDays"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"domains"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"search"},"value":{"kind":"Variable","name":{"kind":"Name","value":"search"}}},{"kind":"Argument","name":{"kind":"Name","value":"filter"},"value":{"kind":"Variable","name":{"kind":"Name","value":"filter"}}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"Variable","name":{"kind":"Name","value":"sort"}}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"Variable","name":{"kind":"Name","value":"limit"}}},{"kind":"Argument","name":{"kind":"Name","value":"offset"},"value":{"kind":"Variable","name":{"kind":"Name","value":"offset"}}},{"kind":"Argument","name":{"kind":"Name","value":"idClient"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idClient"}}},{"kind":"Argument","name":{"kind":"Name","value":"idRegistrar"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idRegistrar"}}},{"kind":"Argument","name":{"kind":"Name","value":"expiringWithinDays"},"value":{"kind":"Variable","name":{"kind":"Name","value":"expiringWithinDays"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"unicodeName"}},{"kind":"Field","name":{"kind":"Name","value":"registrarName"}},{"kind":"Field","name":{"kind":"Name","value":"clientName"}},{"kind":"Field","name":{"kind":"Name","value":"expiresOn"}},{"kind":"Field","name":{"kind":"Name","value":"priceCents"}},{"kind":"Field","name":{"kind":"Name","value":"invoiceFrequency"}},{"kind":"Field","name":{"kind":"Name","value":"paymentTermsDays"}},{"kind":"Field","name":{"kind":"Name","value":"autoRenew"}},{"kind":"Field","name":{"kind":"Name","value":"notes"}}]}}]}}]}}]} as unknown as DocumentNode<DomainExportQuery, DomainExportQueryVariables>;
export const DomainsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Domains"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"search"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"filter"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"DomainFilter"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"sort"}},"type":{"kind":"ListType","type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DomainSort"}}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"limit"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"offset"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idClient"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idRegistrar"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"expiringWithinDays"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"domains"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"search"},"value":{"kind":"Variable","name":{"kind":"Name","value":"search"}}},{"kind":"Argument","name":{"kind":"Name","value":"filter"},"value":{"kind":"Variable","name":{"kind":"Name","value":"filter"}}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"Variable","name":{"kind":"Name","value":"sort"}}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"Variable","name":{"kind":"Name","value":"limit"}}},{"kind":"Argument","name":{"kind":"Name","value":"offset"},"value":{"kind":"Variable","name":{"kind":"Name","value":"offset"}}},{"kind":"Argument","name":{"kind":"Name","value":"idClient"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idClient"}}},{"kind":"Argument","name":{"kind":"Name","value":"idRegistrar"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idRegistrar"}}},{"kind":"Argument","name":{"kind":"Name","value":"expiringWithinDays"},"value":{"kind":"Variable","name":{"kind":"Name","value":"expiringWithinDays"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"unicodeName"}},{"kind":"Field","name":{"kind":"Name","value":"idRegistrar"}},{"kind":"Field","name":{"kind":"Name","value":"registrarName"}},{"kind":"Field","name":{"kind":"Name","value":"idClient"}},{"kind":"Field","name":{"kind":"Name","value":"clientName"}},{"kind":"Field","name":{"kind":"Name","value":"expiresOn"}},{"kind":"Field","name":{"kind":"Name","value":"daysToExpiry"}},{"kind":"Field","name":{"kind":"Name","value":"priceCents"}},{"kind":"Field","name":{"kind":"Name","value":"invoiceFrequency"}}]}}]}}]}}]} as unknown as DocumentNode<DomainsQuery, DomainsQueryVariables>;
export const EngineStatsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"EngineStats"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"engine"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DbEngine"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"engineStats"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"engine"},"value":{"kind":"Variable","name":{"kind":"Name","value":"engine"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"instances"}},{"kind":"Field","name":{"kind":"Name","value":"nodes"}},{"kind":"Field","name":{"kind":"Name","value":"datacenters"}},{"kind":"Field","name":{"kind":"Name","value":"accounts"}},{"kind":"Field","name":{"kind":"Name","value":"clients"}},{"kind":"Field","name":{"kind":"Name","value":"versions"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"instances"}}]}},{"kind":"Field","name":{"kind":"Name","value":"appDatabases"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"engine"}},{"kind":"Field","name":{"kind":"Name","value":"environment"}},{"kind":"Field","name":{"kind":"Name","value":"databases"}},{"kind":"Field","name":{"kind":"Name","value":"users"}}]}}]}}]}}]} as unknown as DocumentNode<EngineStatsQuery, EngineStatsQueryVariables>;
export const GeoRegionSearchDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"GeoRegionSearch"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"query"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"geoRegionSearch"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"query"},"value":{"kind":"Variable","name":{"kind":"Name","value":"query"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"latitude"}},{"kind":"Field","name":{"kind":"Name","value":"longitude"}}]}}]}}]} as unknown as DocumentNode<GeoRegionSearchQuery, GeoRegionSearchQueryVariables>;
export const GlobalStatsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"GlobalStats"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"globalStats"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"clients"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"active"}},{"kind":"Field","name":{"kind":"Name","value":"archived"}}]}},{"kind":"Field","name":{"kind":"Name","value":"domains"}},{"kind":"Field","name":{"kind":"Name","value":"subdomains"}},{"kind":"Field","name":{"kind":"Name","value":"services"}},{"kind":"Field","name":{"kind":"Name","value":"datacenters"}},{"kind":"Field","name":{"kind":"Name","value":"instances"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"engine"}},{"kind":"Field","name":{"kind":"Name","value":"instances"}},{"kind":"Field","name":{"kind":"Name","value":"nodes"}}]}},{"kind":"Field","name":{"kind":"Name","value":"appDatabases"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"engine"}},{"kind":"Field","name":{"kind":"Name","value":"environment"}},{"kind":"Field","name":{"kind":"Name","value":"databases"}},{"kind":"Field","name":{"kind":"Name","value":"users"}}]}},{"kind":"Field","name":{"kind":"Name","value":"expiry"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"expired"}},{"kind":"Field","name":{"kind":"Name","value":"within30Days"}},{"kind":"Field","name":{"kind":"Name","value":"within60Days"}},{"kind":"Field","name":{"kind":"Name","value":"within90Days"}}]}},{"kind":"Field","name":{"kind":"Name","value":"staleCredentials"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"byPurpose"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"purpose"}},{"kind":"Field","name":{"kind":"Name","value":"count"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"revenue"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"yearlyCents"}},{"kind":"Field","name":{"kind":"Name","value":"oneOffCents"}},{"kind":"Field","name":{"kind":"Name","value":"byRegistrar"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"domains"}},{"kind":"Field","name":{"kind":"Name","value":"yearlyCents"}},{"kind":"Field","name":{"kind":"Name","value":"oneOffCents"}}]}},{"kind":"Field","name":{"kind":"Name","value":"topClients"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"legalName"}},{"kind":"Field","name":{"kind":"Name","value":"yearlyCents"}},{"kind":"Field","name":{"kind":"Name","value":"oneOffCents"}}]}}]}}]}}]}}]} as unknown as DocumentNode<GlobalStatsQuery, GlobalStatsQueryVariables>;
export const GpusDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Gpus"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"gpus"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"IntValue","value":"100"}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"ListValue","values":[{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"field"},"value":{"kind":"EnumValue","value":"NAME"}},{"kind":"ObjectField","name":{"kind":"Name","value":"direction"},"value":{"kind":"EnumValue","value":"ASC"}}]}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}}]}}]}}]}}]} as unknown as DocumentNode<GpusQuery, GpusQueryVariables>;
export const InstanceDatabasesDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"InstanceDatabases"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"dbInstance"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"engine"}},{"kind":"Field","name":{"kind":"Name","value":"topology"}},{"kind":"Field","name":{"kind":"Name","value":"appDatabases"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"users"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"username"}}]}}]}}]}}]}}]} as unknown as DocumentNode<InstanceDatabasesQuery, InstanceDatabasesQueryVariables>;
export const IsoImageOptionsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"IsoImageOptions"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"isoImages"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"IntValue","value":"100"}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"ListValue","values":[{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"field"},"value":{"kind":"EnumValue","value":"NAME"}},{"kind":"ObjectField","name":{"kind":"Name","value":"direction"},"value":{"kind":"EnumValue","value":"ASC"}}]}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}}]}}]}}]}}]} as unknown as DocumentNode<IsoImageOptionsQuery, IsoImageOptionsQueryVariables>;
export const IsoImagesDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"IsoImages"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"isoImages"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"IntValue","value":"100"}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"ListValue","values":[{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"field"},"value":{"kind":"EnumValue","value":"NAME"}},{"kind":"ObjectField","name":{"kind":"Name","value":"direction"},"value":{"kind":"EnumValue","value":"ASC"}}]}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"imageDataUrl"}}]}}]}}]}}]} as unknown as DocumentNode<IsoImagesQuery, IsoImagesQueryVariables>;
export const KnockServerDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"KnockServer"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idServer"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"sequence"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"KnockSequenceKind"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"knockServer"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"idServer"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idServer"}}},{"kind":"Argument","name":{"kind":"Name","value":"sequence"},"value":{"kind":"Variable","name":{"kind":"Name","value":"sequence"}}}]}]}}]} as unknown as DocumentNode<KnockServerMutation, KnockServerMutationVariables>;
export const LanDomainsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"LanDomains"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"filter"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"DomainFilter"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"sort"}},"type":{"kind":"ListType","type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DomainSort"}}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"limit"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"offset"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"domains"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"kind"},"value":{"kind":"EnumValue","value":"LAN"}},{"kind":"Argument","name":{"kind":"Name","value":"filter"},"value":{"kind":"Variable","name":{"kind":"Name","value":"filter"}}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"Variable","name":{"kind":"Name","value":"sort"}}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"Variable","name":{"kind":"Name","value":"limit"}}},{"kind":"Argument","name":{"kind":"Name","value":"offset"},"value":{"kind":"Variable","name":{"kind":"Name","value":"offset"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"unicodeName"}},{"kind":"Field","name":{"kind":"Name","value":"idClient"}},{"kind":"Field","name":{"kind":"Name","value":"clientName"}}]}}]}}]}}]} as unknown as DocumentNode<LanDomainsQuery, LanDomainsQueryVariables>;
export const LinkSubdomainDatabaseUserDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"LinkSubdomainDatabaseUser"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idSubdomain"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idAppDatabaseUser"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"linkSubdomainDatabaseUser"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"idSubdomain"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idSubdomain"}}},{"kind":"Argument","name":{"kind":"Name","value":"idAppDatabaseUser"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idAppDatabaseUser"}}}]}]}}]} as unknown as DocumentNode<LinkSubdomainDatabaseUserMutation, LinkSubdomainDatabaseUserMutationVariables>;
export const MeDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Me"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"me"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"email"}}]}}]}}]} as unknown as DocumentNode<MeQuery, MeQueryVariables>;
export const NodeServersDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"NodeServers"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idDatacenter"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"servers"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"idDatacenter"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idDatacenter"}}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"ListValue","values":[{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"field"},"value":{"kind":"EnumValue","value":"NAME"}}]}]}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"IntValue","value":"100"}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"privateIpv4"}},{"kind":"Field","name":{"kind":"Name","value":"privateIpv6"}},{"kind":"Field","name":{"kind":"Name","value":"publicIpv4"}},{"kind":"Field","name":{"kind":"Name","value":"publicIpv6"}},{"kind":"Field","name":{"kind":"Name","value":"floatingIps"}}]}},{"kind":"Field","name":{"kind":"Name","value":"total"}}]}}]}}]} as unknown as DocumentNode<NodeServersQuery, NodeServersQueryVariables>;
export const PageNoteDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"PageNote"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"pageNote"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"page"}},{"kind":"Field","name":{"kind":"Name","value":"body"}}]}}]}}]} as unknown as DocumentNode<PageNoteQuery, PageNoteQueryVariables>;
export const ProviderServersDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"ProviderServers"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idDatacenterProvider"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"filter"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"ServerFilter"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"sort"}},"type":{"kind":"ListType","type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ServerSort"}}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"limit"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"offset"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"servers"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"idDatacenterProvider"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idDatacenterProvider"}}},{"kind":"Argument","name":{"kind":"Name","value":"filter"},"value":{"kind":"Variable","name":{"kind":"Name","value":"filter"}}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"Variable","name":{"kind":"Name","value":"sort"}}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"Variable","name":{"kind":"Name","value":"limit"}}},{"kind":"Argument","name":{"kind":"Name","value":"offset"},"value":{"kind":"Variable","name":{"kind":"Name","value":"offset"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"notes"}},{"kind":"Field","name":{"kind":"Name","value":"idDatacenter"}},{"kind":"Field","name":{"kind":"Name","value":"datacenterName"}},{"kind":"Field","name":{"kind":"Name","value":"publicIpv4"}},{"kind":"Field","name":{"kind":"Name","value":"publicIpv6"}},{"kind":"Field","name":{"kind":"Name","value":"privateIpv4"}},{"kind":"Field","name":{"kind":"Name","value":"privateIpv6"}},{"kind":"Field","name":{"kind":"Name","value":"floatingIps"}},{"kind":"Field","name":{"kind":"Name","value":"cpuCount"}},{"kind":"Field","name":{"kind":"Name","value":"ramGb"}},{"kind":"Field","name":{"kind":"Name","value":"disks"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"sizeGb"}},{"kind":"Field","name":{"kind":"Name","value":"technology"}}]}},{"kind":"Field","name":{"kind":"Name","value":"raidGroups"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"level"}},{"kind":"Field","name":{"kind":"Name","value":"disks"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"sizeGb"}},{"kind":"Field","name":{"kind":"Name","value":"technology"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"isoImage"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"imageDataUrl"}}]}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}}]}},{"kind":"Field","name":{"kind":"Name","value":"total"}}]}}]}}]} as unknown as DocumentNode<ProviderServersQuery, ProviderServersQueryVariables>;
export const RegistrarDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Registrar"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"registrar"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"websiteUrl"}},{"kind":"Field","name":{"kind":"Name","value":"iconDataUrl"}}]}}]}}]} as unknown as DocumentNode<RegistrarQuery, RegistrarQueryVariables>;
export const RegistrarIconsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"RegistrarIcons"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"registrars"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"IntValue","value":"100"}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"ListValue","values":[{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"field"},"value":{"kind":"EnumValue","value":"NAME"}},{"kind":"ObjectField","name":{"kind":"Name","value":"direction"},"value":{"kind":"EnumValue","value":"ASC"}}]}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"iconDataUrl"}}]}}]}}]}}]} as unknown as DocumentNode<RegistrarIconsQuery, RegistrarIconsQueryVariables>;
export const RegistrarOptionsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"RegistrarOptions"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"search"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"registrars"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"IntValue","value":"100"}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"ListValue","values":[{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"field"},"value":{"kind":"EnumValue","value":"NAME"}},{"kind":"ObjectField","name":{"kind":"Name","value":"direction"},"value":{"kind":"EnumValue","value":"ASC"}}]}]}},{"kind":"Argument","name":{"kind":"Name","value":"search"},"value":{"kind":"Variable","name":{"kind":"Name","value":"search"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}}]}}]}}]}}]} as unknown as DocumentNode<RegistrarOptionsQuery, RegistrarOptionsQueryVariables>;
export const RegistrarsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Registrars"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"search"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"filter"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"RegistrarFilter"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"sort"}},"type":{"kind":"ListType","type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"RegistrarSort"}}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"limit"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"offset"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"registrars"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"search"},"value":{"kind":"Variable","name":{"kind":"Name","value":"search"}}},{"kind":"Argument","name":{"kind":"Name","value":"filter"},"value":{"kind":"Variable","name":{"kind":"Name","value":"filter"}}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"Variable","name":{"kind":"Name","value":"sort"}}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"Variable","name":{"kind":"Name","value":"limit"}}},{"kind":"Argument","name":{"kind":"Name","value":"offset"},"value":{"kind":"Variable","name":{"kind":"Name","value":"offset"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"websiteUrl"}},{"kind":"Field","name":{"kind":"Name","value":"iconDataUrl"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}}]}}]}}]}}]} as unknown as DocumentNode<RegistrarsQuery, RegistrarsQueryVariables>;
export const RequestEmailChangeDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"RequestEmailChange"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"newEmail"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"currentPassword"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"requestEmailChange"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"newEmail"},"value":{"kind":"Variable","name":{"kind":"Name","value":"newEmail"}}},{"kind":"Argument","name":{"kind":"Name","value":"currentPassword"},"value":{"kind":"Variable","name":{"kind":"Name","value":"currentPassword"}}}]}]}}]} as unknown as DocumentNode<RequestEmailChangeMutation, RequestEmailChangeMutationVariables>;
export const RevealSecretDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"RevealSecret"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"revealSecret"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}]}]}}]} as unknown as DocumentNode<RevealSecretMutation, RevealSecretMutationVariables>;
export const SaveDatacenterDetailMapViewDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SaveDatacenterDetailMapView"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"view"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DatacenterMapViewInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"saveDatacenterDetailMapView"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"view"},"value":{"kind":"Variable","name":{"kind":"Name","value":"view"}}}]}]}}]} as unknown as DocumentNode<SaveDatacenterDetailMapViewMutation, SaveDatacenterDetailMapViewMutationVariables>;
export const SaveDatacenterMapViewDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SaveDatacenterMapView"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"view"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DatacenterMapViewInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"saveDatacenterMapView"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"view"},"value":{"kind":"Variable","name":{"kind":"Name","value":"view"}}}]}]}}]} as unknown as DocumentNode<SaveDatacenterMapViewMutation, SaveDatacenterMapViewMutationVariables>;
export const SavePageNoteDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SavePageNote"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"body"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"savePageNote"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}},{"kind":"Argument","name":{"kind":"Name","value":"body"},"value":{"kind":"Variable","name":{"kind":"Name","value":"body"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"page"}},{"kind":"Field","name":{"kind":"Name","value":"body"}}]}}]}}]} as unknown as DocumentNode<SavePageNoteMutation, SavePageNoteMutationVariables>;
export const ServerHardwareDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"ServerHardware"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"server"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"publicReverseDns"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"address"}},{"kind":"Field","name":{"kind":"Name","value":"name"}}]}},{"kind":"Field","name":{"kind":"Name","value":"model"}},{"kind":"Field","name":{"kind":"Name","value":"cpuKind"}},{"kind":"Field","name":{"kind":"Name","value":"cpuModel"}},{"kind":"Field","name":{"kind":"Name","value":"cpuCount"}},{"kind":"Field","name":{"kind":"Name","value":"cpuCores"}},{"kind":"Field","name":{"kind":"Name","value":"cpuThreads"}},{"kind":"Field","name":{"kind":"Name","value":"ramGb"}},{"kind":"Field","name":{"kind":"Name","value":"disks"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"sizeGb"}},{"kind":"Field","name":{"kind":"Name","value":"technology"}},{"kind":"Field","name":{"kind":"Name","value":"model"}},{"kind":"Field","name":{"kind":"Name","value":"nvmeGen"}},{"kind":"Field","name":{"kind":"Name","value":"sataSpeedMbps"}}]}},{"kind":"Field","name":{"kind":"Name","value":"raidGroups"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"level"}},{"kind":"Field","name":{"kind":"Name","value":"disks"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"sizeGb"}},{"kind":"Field","name":{"kind":"Name","value":"technology"}},{"kind":"Field","name":{"kind":"Name","value":"model"}},{"kind":"Field","name":{"kind":"Name","value":"nvmeGen"}},{"kind":"Field","name":{"kind":"Name","value":"sataSpeedMbps"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"networkCards"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"ports"}},{"kind":"Field","name":{"kind":"Name","value":"speedMbps"}},{"kind":"Field","name":{"kind":"Name","value":"model"}}]}},{"kind":"Field","name":{"kind":"Name","value":"gpus"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"idGpu"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"quantity"}}]}},{"kind":"Field","name":{"kind":"Name","value":"monthlyPriceCents"}},{"kind":"Field","name":{"kind":"Name","value":"monthlyPriceCurrency"}},{"kind":"Field","name":{"kind":"Name","value":"renewalMonths"}},{"kind":"Field","name":{"kind":"Name","value":"isoImage"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}}]}}]}}]}}]} as unknown as DocumentNode<ServerHardwareQuery, ServerHardwareQueryVariables>;
export const ServerOptionsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"ServerOptions"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"servers"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"ListValue","values":[{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"field"},"value":{"kind":"EnumValue","value":"DATACENTER_NAME"}}]},{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"field"},"value":{"kind":"EnumValue","value":"NAME"}}]}]}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"IntValue","value":"100"}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"datacenterName"}}]}},{"kind":"Field","name":{"kind":"Name","value":"total"}}]}}]}}]} as unknown as DocumentNode<ServerOptionsQuery, ServerOptionsQueryVariables>;
export const ServersDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Servers"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idDatacenter"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"filter"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"ServerFilter"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"sort"}},"type":{"kind":"ListType","type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ServerSort"}}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"limit"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"offset"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"servers"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"idDatacenter"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idDatacenter"}}},{"kind":"Argument","name":{"kind":"Name","value":"filter"},"value":{"kind":"Variable","name":{"kind":"Name","value":"filter"}}},{"kind":"Argument","name":{"kind":"Name","value":"sort"},"value":{"kind":"Variable","name":{"kind":"Name","value":"sort"}}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"Variable","name":{"kind":"Name","value":"limit"}}},{"kind":"Argument","name":{"kind":"Name","value":"offset"},"value":{"kind":"Variable","name":{"kind":"Name","value":"offset"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"notes"}},{"kind":"Field","name":{"kind":"Name","value":"idDatacenter"}},{"kind":"Field","name":{"kind":"Name","value":"datacenterName"}},{"kind":"Field","name":{"kind":"Name","value":"publicIpv4"}},{"kind":"Field","name":{"kind":"Name","value":"publicIpv6"}},{"kind":"Field","name":{"kind":"Name","value":"privateIpv4"}},{"kind":"Field","name":{"kind":"Name","value":"privateIpv6"}},{"kind":"Field","name":{"kind":"Name","value":"floatingIps"}},{"kind":"Field","name":{"kind":"Name","value":"cpuCount"}},{"kind":"Field","name":{"kind":"Name","value":"ramGb"}},{"kind":"Field","name":{"kind":"Name","value":"disks"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"sizeGb"}},{"kind":"Field","name":{"kind":"Name","value":"technology"}}]}},{"kind":"Field","name":{"kind":"Name","value":"raidGroups"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"level"}},{"kind":"Field","name":{"kind":"Name","value":"disks"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"sizeGb"}},{"kind":"Field","name":{"kind":"Name","value":"technology"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"isoImage"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"imageDataUrl"}}]}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}}]}},{"kind":"Field","name":{"kind":"Name","value":"total"}}]}}]}}]} as unknown as DocumentNode<ServersQuery, ServersQueryVariables>;
export const SessionDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Session"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"session"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"expiresAt"}}]}}]}}]} as unknown as DocumentNode<SessionQuery, SessionQueryVariables>;
export const SetSshAddressesDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SetSshAddresses"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idServer"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"addresses"}},"type":{"kind":"NonNullType","type":{"kind":"ListType","type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SshAddressInput"}}}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"setSshAddresses"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"idServer"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idServer"}}},{"kind":"Argument","name":{"kind":"Name","value":"addresses"},"value":{"kind":"Variable","name":{"kind":"Name","value":"addresses"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<SetSshAddressesMutation, SetSshAddressesMutationVariables>;
export const SetSshEndpointDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SetSshEndpoint"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idServer"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SshEndpointInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"setSshEndpoint"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"idServer"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idServer"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"idServer"}}]}}]}}]} as unknown as DocumentNode<SetSshEndpointMutation, SetSshEndpointMutationVariables>;
export const SetSshUserIdentitiesDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SetSshUserIdentities"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idSshUser"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idIdentities"}},"type":{"kind":"NonNullType","type":{"kind":"ListType","type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"setSshUserIdentities"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"idSshUser"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idSshUser"}}},{"kind":"Argument","name":{"kind":"Name","value":"idIdentities"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idIdentities"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<SetSshUserIdentitiesMutation, SetSshUserIdentitiesMutationVariables>;
export const SshIdentitiesDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"SshIdentities"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"search"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"limit"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"offset"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"sshIdentities"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"search"},"value":{"kind":"Variable","name":{"kind":"Name","value":"search"}}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"Variable","name":{"kind":"Name","value":"limit"}}},{"kind":"Argument","name":{"kind":"Name","value":"offset"},"value":{"kind":"Variable","name":{"kind":"Name","value":"offset"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"label"}},{"kind":"Field","name":{"kind":"Name","value":"publicKey"}},{"kind":"Field","name":{"kind":"Name","value":"certificate"}},{"kind":"Field","name":{"kind":"Name","value":"location"}},{"kind":"Field","name":{"kind":"Name","value":"privateKeySecretId"}},{"kind":"Field","name":{"kind":"Name","value":"passphraseSecretId"}},{"kind":"Field","name":{"kind":"Name","value":"pinSecretId"}},{"kind":"Field","name":{"kind":"Name","value":"userCount"}}]}}]}}]}}]} as unknown as DocumentNode<SshIdentitiesQuery, SshIdentitiesQueryVariables>;
export const SshIdentityOptionsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"SshIdentityOptions"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"search"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"sshIdentities"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"search"},"value":{"kind":"Variable","name":{"kind":"Name","value":"search"}}},{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"IntValue","value":"100"}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"label"}}]}}]}}]}}]} as unknown as DocumentNode<SshIdentityOptionsQuery, SshIdentityOptionsQueryVariables>;
export const SshJumpUsersDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"SshJumpUsers"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idServer"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"sshJumpUsers"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"idServer"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idServer"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"idUser"}},{"kind":"Field","name":{"kind":"Name","value":"username"}},{"kind":"Field","name":{"kind":"Name","value":"serverName"}},{"kind":"Field","name":{"kind":"Name","value":"datacenterName"}}]}}]}}]} as unknown as DocumentNode<SshJumpUsersQuery, SshJumpUsersQueryVariables>;
export const SshServerDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"SshServer"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"server"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"idDatacenter"}},{"kind":"Field","name":{"kind":"Name","value":"datacenterName"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"notes"}},{"kind":"Field","name":{"kind":"Name","value":"publicIpv4"}},{"kind":"Field","name":{"kind":"Name","value":"publicIpv6"}},{"kind":"Field","name":{"kind":"Name","value":"publicReverseDns"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"address"}},{"kind":"Field","name":{"kind":"Name","value":"name"}}]}},{"kind":"Field","name":{"kind":"Name","value":"privateIpv4"}},{"kind":"Field","name":{"kind":"Name","value":"privateIpv6"}},{"kind":"Field","name":{"kind":"Name","value":"floatingIps"}},{"kind":"Field","name":{"kind":"Name","value":"model"}},{"kind":"Field","name":{"kind":"Name","value":"cpuKind"}},{"kind":"Field","name":{"kind":"Name","value":"cpuModel"}},{"kind":"Field","name":{"kind":"Name","value":"cpuCount"}},{"kind":"Field","name":{"kind":"Name","value":"cpuCores"}},{"kind":"Field","name":{"kind":"Name","value":"cpuThreads"}},{"kind":"Field","name":{"kind":"Name","value":"ramGb"}},{"kind":"Field","name":{"kind":"Name","value":"disks"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"sizeGb"}},{"kind":"Field","name":{"kind":"Name","value":"technology"}},{"kind":"Field","name":{"kind":"Name","value":"model"}},{"kind":"Field","name":{"kind":"Name","value":"nvmeGen"}},{"kind":"Field","name":{"kind":"Name","value":"sataSpeedMbps"}}]}},{"kind":"Field","name":{"kind":"Name","value":"raidGroups"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"level"}},{"kind":"Field","name":{"kind":"Name","value":"disks"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"sizeGb"}},{"kind":"Field","name":{"kind":"Name","value":"technology"}},{"kind":"Field","name":{"kind":"Name","value":"model"}},{"kind":"Field","name":{"kind":"Name","value":"nvmeGen"}},{"kind":"Field","name":{"kind":"Name","value":"sataSpeedMbps"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"networkCards"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"ports"}},{"kind":"Field","name":{"kind":"Name","value":"speedMbps"}},{"kind":"Field","name":{"kind":"Name","value":"model"}}]}},{"kind":"Field","name":{"kind":"Name","value":"gpus"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"idGpu"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"quantity"}}]}},{"kind":"Field","name":{"kind":"Name","value":"monthlyPriceCents"}},{"kind":"Field","name":{"kind":"Name","value":"monthlyPriceCurrency"}},{"kind":"Field","name":{"kind":"Name","value":"renewalMonths"}},{"kind":"Field","name":{"kind":"Name","value":"nextRenewalOn"}},{"kind":"Field","name":{"kind":"Name","value":"isoImage"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"imageDataUrl"}}]}},{"kind":"Field","name":{"kind":"Name","value":"sshEndpoint"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"host"}},{"kind":"Field","name":{"kind":"Name","value":"port"}},{"kind":"Field","name":{"kind":"Name","value":"knockSequence"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"port"}},{"kind":"Field","name":{"kind":"Name","value":"protocol"}}]}},{"kind":"Field","name":{"kind":"Name","value":"knockCloseSequence"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"port"}},{"kind":"Field","name":{"kind":"Name","value":"protocol"}}]}},{"kind":"Field","name":{"kind":"Name","value":"knockDelayMs"}},{"kind":"Field","name":{"kind":"Name","value":"knockOpenSeconds"}},{"kind":"Field","name":{"kind":"Name","value":"idJumpUser"}},{"kind":"Field","name":{"kind":"Name","value":"jumps"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"idServer"}},{"kind":"Field","name":{"kind":"Name","value":"serverName"}},{"kind":"Field","name":{"kind":"Name","value":"idUser"}},{"kind":"Field","name":{"kind":"Name","value":"username"}},{"kind":"Field","name":{"kind":"Name","value":"host"}},{"kind":"Field","name":{"kind":"Name","value":"port"}},{"kind":"Field","name":{"kind":"Name","value":"keyLocations"}},{"kind":"Field","name":{"kind":"Name","value":"knockSequence"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"port"}},{"kind":"Field","name":{"kind":"Name","value":"protocol"}}]}},{"kind":"Field","name":{"kind":"Name","value":"knockCloseSequence"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"port"}},{"kind":"Field","name":{"kind":"Name","value":"protocol"}}]}},{"kind":"Field","name":{"kind":"Name","value":"knockDelayMs"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"sshAddresses"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"label"}},{"kind":"Field","name":{"kind":"Name","value":"host"}},{"kind":"Field","name":{"kind":"Name","value":"port"}}]}},{"kind":"Field","name":{"kind":"Name","value":"sshHostKeys"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"publicKey"}},{"kind":"Field","name":{"kind":"Name","value":"keyType"}},{"kind":"Field","name":{"kind":"Name","value":"fingerprint"}}]}},{"kind":"Field","name":{"kind":"Name","value":"systemUsers"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"username"}},{"kind":"Field","name":{"kind":"Name","value":"shell"}},{"kind":"Field","name":{"kind":"Name","value":"notes"}},{"kind":"Field","name":{"kind":"Name","value":"passwordSecretId"}}]}},{"kind":"Field","name":{"kind":"Name","value":"sshUsers"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"username"}},{"kind":"Field","name":{"kind":"Name","value":"logins"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"methods"}},{"kind":"Field","name":{"kind":"Name","value":"passwordSecretId"}},{"kind":"Field","name":{"kind":"Name","value":"otpSecretId"}},{"kind":"Field","name":{"kind":"Name","value":"notes"}}]}},{"kind":"Field","name":{"kind":"Name","value":"keys"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"label"}},{"kind":"Field","name":{"kind":"Name","value":"publicKey"}},{"kind":"Field","name":{"kind":"Name","value":"certificate"}},{"kind":"Field","name":{"kind":"Name","value":"location"}},{"kind":"Field","name":{"kind":"Name","value":"privateKeySecretId"}},{"kind":"Field","name":{"kind":"Name","value":"passphraseSecretId"}},{"kind":"Field","name":{"kind":"Name","value":"pinSecretId"}}]}},{"kind":"Field","name":{"kind":"Name","value":"identities"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"label"}},{"kind":"Field","name":{"kind":"Name","value":"location"}}]}}]}}]}}]}}]} as unknown as DocumentNode<SshServerQuery, SshServerQueryVariables>;
export const UnarchiveClientDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UnarchiveClient"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"unarchiveClient"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"archivedAt"}}]}}]}}]} as unknown as DocumentNode<UnarchiveClientMutation, UnarchiveClientMutationVariables>;
export const UnlinkSubdomainDatabaseUserDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UnlinkSubdomainDatabaseUser"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idSubdomain"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"idAppDatabaseUser"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"unlinkSubdomainDatabaseUser"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"idSubdomain"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idSubdomain"}}},{"kind":"Argument","name":{"kind":"Name","value":"idAppDatabaseUser"},"value":{"kind":"Variable","name":{"kind":"Name","value":"idAppDatabaseUser"}}}]}]}}]} as unknown as DocumentNode<UnlinkSubdomainDatabaseUserMutation, UnlinkSubdomainDatabaseUserMutationVariables>;
export const UpdateAppDatabaseDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateAppDatabase"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"AppDatabaseUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateAppDatabase"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateAppDatabaseMutation, UpdateAppDatabaseMutationVariables>;
export const UpdateAppDatabaseUserDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateAppDatabaseUser"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"AppDatabaseUserUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateAppDatabaseUser"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateAppDatabaseUserMutation, UpdateAppDatabaseUserMutationVariables>;
export const UpdateClientDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateClient"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ClientUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateClient"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateClientMutation, UpdateClientMutationVariables>;
export const UpdateClientNoteDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateClientNote"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"body"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateClientNote"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"body"},"value":{"kind":"Variable","name":{"kind":"Name","value":"body"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateClientNoteMutation, UpdateClientNoteMutationVariables>;
export const UpdateDatacenterDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateDatacenter"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DatacenterUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateDatacenter"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateDatacenterMutation, UpdateDatacenterMutationVariables>;
export const UpdateDatacenterProviderDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateDatacenterProvider"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DatacenterProviderUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateDatacenterProvider"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateDatacenterProviderMutation, UpdateDatacenterProviderMutationVariables>;
export const UpdateDbAccountDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateDbAccount"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DbAccountUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateDbAccount"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateDbAccountMutation, UpdateDbAccountMutationVariables>;
export const UpdateDbInstanceDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateDbInstance"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DbInstanceUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateDbInstance"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateDbInstanceMutation, UpdateDbInstanceMutationVariables>;
export const UpdateDomainDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateDomain"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DomainUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateDomain"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateDomainMutation, UpdateDomainMutationVariables>;
export const UpdateGpuDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateGpu"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"GpuInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateGpu"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateGpuMutation, UpdateGpuMutationVariables>;
export const UpdateIsoImageDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateIsoImage"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"IsoImageUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateIsoImage"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateIsoImageMutation, UpdateIsoImageMutationVariables>;
export const UpdateLanDomainDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateLanDomain"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"LanDomainUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateLanDomain"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateLanDomainMutation, UpdateLanDomainMutationVariables>;
export const UpdateRegistrarDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateRegistrar"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"RegistrarUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateRegistrar"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateRegistrarMutation, UpdateRegistrarMutationVariables>;
export const UpdateServerDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateServer"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ServerUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateServer"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateServerMutation, UpdateServerMutationVariables>;
export const UpdateServiceDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateService"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ServiceUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateService"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateServiceMutation, UpdateServiceMutationVariables>;
export const UpdateServiceCredentialDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateServiceCredential"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ServiceCredentialUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateServiceCredential"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateServiceCredentialMutation, UpdateServiceCredentialMutationVariables>;
export const UpdateSshIdentityDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateSshIdentity"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SshKeyUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateSshIdentity"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateSshIdentityMutation, UpdateSshIdentityMutationVariables>;
export const UpdateSshKeyDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateSshKey"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SshKeyUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateSshKey"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateSshKeyMutation, UpdateSshKeyMutationVariables>;
export const UpdateSshUserDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateSshUser"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SshUserUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateSshUser"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateSshUserMutation, UpdateSshUserMutationVariables>;
export const UpdateSubdomainDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateSubdomain"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SubdomainUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateSubdomain"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateSubdomainMutation, UpdateSubdomainMutationVariables>;
export const UpdateSystemUserDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateSystemUser"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SystemUserUpdateInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateSystemUser"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}},{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]} as unknown as DocumentNode<UpdateSystemUserMutation, UpdateSystemUserMutationVariables>;