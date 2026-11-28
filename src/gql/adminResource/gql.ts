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
    "\n  mutation ArchiveClient($id: ID!) {\n    archiveClient(id: $id) {\n      id\n      archivedAt\n    }\n  }\n": typeof types.ArchiveClientDocument,
    "\n  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {\n    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {\n      endedSessions\n      signedOut\n    }\n  }\n": typeof types.ChangePasswordDocument,
    "\n  query Client($id: ID!) {\n    client(id: $id) {\n      id\n      legalName\n      tradingName\n      vatNumber\n      taxCode\n      addressLine\n      postalCode\n      city\n      province\n      countryCode\n      email\n      phone\n      pec\n      sdiCode\n      billingEmail\n      billingAddressLine\n      billingPostalCode\n      billingCity\n      billingProvince\n      billingCountryCode\n      iban\n      contactName\n      contactPhone\n      contactEmail\n      archivedAt\n      createdAt\n      updatedAt\n      notes {\n        id\n        body\n        createdAt\n        updatedAt\n      }\n    }\n  }\n": typeof types.ClientDocument,
    "\n  query Clients($search: String, $sort: ClientSort, $limit: Int, $offset: Int, $includeArchived: Boolean) {\n    clients(search: $search, sort: $sort, limit: $limit, offset: $offset, includeArchived: $includeArchived) {\n      total\n      items {\n        id\n        legalName\n        tradingName\n        city\n        email\n        archivedAt\n        createdAt\n      }\n    }\n  }\n": typeof types.ClientsDocument,
    "\n  mutation CreateClient($input: ClientInput!) {\n    createClient(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateClientDocument,
    "\n  mutation CreateRegistrar($input: RegistrarInput!) {\n    createRegistrar(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateRegistrarDocument,
    "\n  mutation DeleteClient($id: ID!) {\n    deleteClient(id: $id)\n  }\n": typeof types.DeleteClientDocument,
    "\n  mutation DeleteClientNote($id: ID!) {\n    deleteClientNote(id: $id)\n  }\n": typeof types.DeleteClientNoteDocument,
    "\n  mutation DeleteRegistrar($id: ID!) {\n    deleteRegistrar(id: $id)\n  }\n": typeof types.DeleteRegistrarDocument,
    "\n  query Me {\n    me {\n      email\n    }\n  }\n": typeof types.MeDocument,
    "\n  query Registrar($id: ID!) {\n    registrar(id: $id) {\n      id\n      name\n      websiteUrl\n      iconDataUrl\n    }\n  }\n": typeof types.RegistrarDocument,
    "\n  query Registrars($search: String, $sort: RegistrarSort, $limit: Int, $offset: Int) {\n    registrars(search: $search, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        websiteUrl\n        iconDataUrl\n        createdAt\n      }\n    }\n  }\n": typeof types.RegistrarsDocument,
    "\n  mutation RequestEmailChange($newEmail: String!, $currentPassword: String!) {\n    requestEmailChange(newEmail: $newEmail, currentPassword: $currentPassword)\n  }\n": typeof types.RequestEmailChangeDocument,
    "\n  query Session {\n    session {\n      expiresAt\n    }\n  }\n": typeof types.SessionDocument,
    "\n  mutation UnarchiveClient($id: ID!) {\n    unarchiveClient(id: $id) {\n      id\n      archivedAt\n    }\n  }\n": typeof types.UnarchiveClientDocument,
    "\n  mutation UpdateClient($id: ID!, $input: ClientUpdateInput!) {\n    updateClient(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateClientDocument,
    "\n  mutation UpdateClientNote($id: ID!, $body: String!) {\n    updateClientNote(id: $id, body: $body) {\n      id\n    }\n  }\n": typeof types.UpdateClientNoteDocument,
    "\n  mutation UpdateRegistrar($id: ID!, $input: RegistrarUpdateInput!) {\n    updateRegistrar(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateRegistrarDocument,
};
const documents: Documents = {
    "\n  mutation AddClientNote($idClient: ID!, $body: String!) {\n    addClientNote(idClient: $idClient, body: $body) {\n      id\n    }\n  }\n": types.AddClientNoteDocument,
    "\n  mutation ArchiveClient($id: ID!) {\n    archiveClient(id: $id) {\n      id\n      archivedAt\n    }\n  }\n": types.ArchiveClientDocument,
    "\n  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {\n    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {\n      endedSessions\n      signedOut\n    }\n  }\n": types.ChangePasswordDocument,
    "\n  query Client($id: ID!) {\n    client(id: $id) {\n      id\n      legalName\n      tradingName\n      vatNumber\n      taxCode\n      addressLine\n      postalCode\n      city\n      province\n      countryCode\n      email\n      phone\n      pec\n      sdiCode\n      billingEmail\n      billingAddressLine\n      billingPostalCode\n      billingCity\n      billingProvince\n      billingCountryCode\n      iban\n      contactName\n      contactPhone\n      contactEmail\n      archivedAt\n      createdAt\n      updatedAt\n      notes {\n        id\n        body\n        createdAt\n        updatedAt\n      }\n    }\n  }\n": types.ClientDocument,
    "\n  query Clients($search: String, $sort: ClientSort, $limit: Int, $offset: Int, $includeArchived: Boolean) {\n    clients(search: $search, sort: $sort, limit: $limit, offset: $offset, includeArchived: $includeArchived) {\n      total\n      items {\n        id\n        legalName\n        tradingName\n        city\n        email\n        archivedAt\n        createdAt\n      }\n    }\n  }\n": types.ClientsDocument,
    "\n  mutation CreateClient($input: ClientInput!) {\n    createClient(input: $input) {\n      id\n    }\n  }\n": types.CreateClientDocument,
    "\n  mutation CreateRegistrar($input: RegistrarInput!) {\n    createRegistrar(input: $input) {\n      id\n    }\n  }\n": types.CreateRegistrarDocument,
    "\n  mutation DeleteClient($id: ID!) {\n    deleteClient(id: $id)\n  }\n": types.DeleteClientDocument,
    "\n  mutation DeleteClientNote($id: ID!) {\n    deleteClientNote(id: $id)\n  }\n": types.DeleteClientNoteDocument,
    "\n  mutation DeleteRegistrar($id: ID!) {\n    deleteRegistrar(id: $id)\n  }\n": types.DeleteRegistrarDocument,
    "\n  query Me {\n    me {\n      email\n    }\n  }\n": types.MeDocument,
    "\n  query Registrar($id: ID!) {\n    registrar(id: $id) {\n      id\n      name\n      websiteUrl\n      iconDataUrl\n    }\n  }\n": types.RegistrarDocument,
    "\n  query Registrars($search: String, $sort: RegistrarSort, $limit: Int, $offset: Int) {\n    registrars(search: $search, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        websiteUrl\n        iconDataUrl\n        createdAt\n      }\n    }\n  }\n": types.RegistrarsDocument,
    "\n  mutation RequestEmailChange($newEmail: String!, $currentPassword: String!) {\n    requestEmailChange(newEmail: $newEmail, currentPassword: $currentPassword)\n  }\n": types.RequestEmailChangeDocument,
    "\n  query Session {\n    session {\n      expiresAt\n    }\n  }\n": types.SessionDocument,
    "\n  mutation UnarchiveClient($id: ID!) {\n    unarchiveClient(id: $id) {\n      id\n      archivedAt\n    }\n  }\n": types.UnarchiveClientDocument,
    "\n  mutation UpdateClient($id: ID!, $input: ClientUpdateInput!) {\n    updateClient(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateClientDocument,
    "\n  mutation UpdateClientNote($id: ID!, $body: String!) {\n    updateClientNote(id: $id, body: $body) {\n      id\n    }\n  }\n": types.UpdateClientNoteDocument,
    "\n  mutation UpdateRegistrar($id: ID!, $input: RegistrarUpdateInput!) {\n    updateRegistrar(id: $id, input: $input) {\n      id\n    }\n  }\n": types.UpdateRegistrarDocument,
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
export function graphql(source: "\n  mutation ArchiveClient($id: ID!) {\n    archiveClient(id: $id) {\n      id\n      archivedAt\n    }\n  }\n"): (typeof documents)["\n  mutation ArchiveClient($id: ID!) {\n    archiveClient(id: $id) {\n      id\n      archivedAt\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {\n    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {\n      endedSessions\n      signedOut\n    }\n  }\n"): (typeof documents)["\n  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {\n    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {\n      endedSessions\n      signedOut\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Client($id: ID!) {\n    client(id: $id) {\n      id\n      legalName\n      tradingName\n      vatNumber\n      taxCode\n      addressLine\n      postalCode\n      city\n      province\n      countryCode\n      email\n      phone\n      pec\n      sdiCode\n      billingEmail\n      billingAddressLine\n      billingPostalCode\n      billingCity\n      billingProvince\n      billingCountryCode\n      iban\n      contactName\n      contactPhone\n      contactEmail\n      archivedAt\n      createdAt\n      updatedAt\n      notes {\n        id\n        body\n        createdAt\n        updatedAt\n      }\n    }\n  }\n"): (typeof documents)["\n  query Client($id: ID!) {\n    client(id: $id) {\n      id\n      legalName\n      tradingName\n      vatNumber\n      taxCode\n      addressLine\n      postalCode\n      city\n      province\n      countryCode\n      email\n      phone\n      pec\n      sdiCode\n      billingEmail\n      billingAddressLine\n      billingPostalCode\n      billingCity\n      billingProvince\n      billingCountryCode\n      iban\n      contactName\n      contactPhone\n      contactEmail\n      archivedAt\n      createdAt\n      updatedAt\n      notes {\n        id\n        body\n        createdAt\n        updatedAt\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Clients($search: String, $sort: ClientSort, $limit: Int, $offset: Int, $includeArchived: Boolean) {\n    clients(search: $search, sort: $sort, limit: $limit, offset: $offset, includeArchived: $includeArchived) {\n      total\n      items {\n        id\n        legalName\n        tradingName\n        city\n        email\n        archivedAt\n        createdAt\n      }\n    }\n  }\n"): (typeof documents)["\n  query Clients($search: String, $sort: ClientSort, $limit: Int, $offset: Int, $includeArchived: Boolean) {\n    clients(search: $search, sort: $sort, limit: $limit, offset: $offset, includeArchived: $includeArchived) {\n      total\n      items {\n        id\n        legalName\n        tradingName\n        city\n        email\n        archivedAt\n        createdAt\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateClient($input: ClientInput!) {\n    createClient(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateClient($input: ClientInput!) {\n    createClient(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateRegistrar($input: RegistrarInput!) {\n    createRegistrar(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateRegistrar($input: RegistrarInput!) {\n    createRegistrar(input: $input) {\n      id\n    }\n  }\n"];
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
export function graphql(source: "\n  mutation DeleteRegistrar($id: ID!) {\n    deleteRegistrar(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteRegistrar($id: ID!) {\n    deleteRegistrar(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Me {\n    me {\n      email\n    }\n  }\n"): (typeof documents)["\n  query Me {\n    me {\n      email\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Registrar($id: ID!) {\n    registrar(id: $id) {\n      id\n      name\n      websiteUrl\n      iconDataUrl\n    }\n  }\n"): (typeof documents)["\n  query Registrar($id: ID!) {\n    registrar(id: $id) {\n      id\n      name\n      websiteUrl\n      iconDataUrl\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Registrars($search: String, $sort: RegistrarSort, $limit: Int, $offset: Int) {\n    registrars(search: $search, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        websiteUrl\n        iconDataUrl\n        createdAt\n      }\n    }\n  }\n"): (typeof documents)["\n  query Registrars($search: String, $sort: RegistrarSort, $limit: Int, $offset: Int) {\n    registrars(search: $search, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        websiteUrl\n        iconDataUrl\n        createdAt\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation RequestEmailChange($newEmail: String!, $currentPassword: String!) {\n    requestEmailChange(newEmail: $newEmail, currentPassword: $currentPassword)\n  }\n"): (typeof documents)["\n  mutation RequestEmailChange($newEmail: String!, $currentPassword: String!) {\n    requestEmailChange(newEmail: $newEmail, currentPassword: $currentPassword)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Session {\n    session {\n      expiresAt\n    }\n  }\n"): (typeof documents)["\n  query Session {\n    session {\n      expiresAt\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UnarchiveClient($id: ID!) {\n    unarchiveClient(id: $id) {\n      id\n      archivedAt\n    }\n  }\n"): (typeof documents)["\n  mutation UnarchiveClient($id: ID!) {\n    unarchiveClient(id: $id) {\n      id\n      archivedAt\n    }\n  }\n"];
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
export function graphql(source: "\n  mutation UpdateRegistrar($id: ID!, $input: RegistrarUpdateInput!) {\n    updateRegistrar(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateRegistrar($id: ID!, $input: RegistrarUpdateInput!) {\n    updateRegistrar(id: $id, input: $input) {\n      id\n    }\n  }\n"];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;