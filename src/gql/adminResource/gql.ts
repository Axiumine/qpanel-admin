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
    "\n  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {\n    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {\n      endedSessions\n      signedOut\n    }\n  }\n": typeof types.ChangePasswordDocument,
    "\n  mutation CreateRegistrar($input: RegistrarInput!) {\n    createRegistrar(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateRegistrarDocument,
    "\n  mutation DeleteRegistrar($id: ID!) {\n    deleteRegistrar(id: $id)\n  }\n": typeof types.DeleteRegistrarDocument,
    "\n  query Me {\n    me {\n      email\n    }\n  }\n": typeof types.MeDocument,
    "\n  query Registrar($id: ID!) {\n    registrar(id: $id) {\n      id\n      name\n      websiteUrl\n      iconDataUrl\n    }\n  }\n": typeof types.RegistrarDocument,
    "\n  query Registrars($search: String, $sort: RegistrarSort, $limit: Int, $offset: Int) {\n    registrars(search: $search, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        websiteUrl\n        iconDataUrl\n        createdAt\n      }\n    }\n  }\n": typeof types.RegistrarsDocument,
    "\n  mutation RequestEmailChange($newEmail: String!, $currentPassword: String!) {\n    requestEmailChange(newEmail: $newEmail, currentPassword: $currentPassword)\n  }\n": typeof types.RequestEmailChangeDocument,
    "\n  query Session {\n    session {\n      expiresAt\n    }\n  }\n": typeof types.SessionDocument,
    "\n  mutation UpdateRegistrar($id: ID!, $input: RegistrarUpdateInput!) {\n    updateRegistrar(id: $id, input: $input) {\n      id\n    }\n  }\n": typeof types.UpdateRegistrarDocument,
};
const documents: Documents = {
    "\n  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {\n    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {\n      endedSessions\n      signedOut\n    }\n  }\n": types.ChangePasswordDocument,
    "\n  mutation CreateRegistrar($input: RegistrarInput!) {\n    createRegistrar(input: $input) {\n      id\n    }\n  }\n": types.CreateRegistrarDocument,
    "\n  mutation DeleteRegistrar($id: ID!) {\n    deleteRegistrar(id: $id)\n  }\n": types.DeleteRegistrarDocument,
    "\n  query Me {\n    me {\n      email\n    }\n  }\n": types.MeDocument,
    "\n  query Registrar($id: ID!) {\n    registrar(id: $id) {\n      id\n      name\n      websiteUrl\n      iconDataUrl\n    }\n  }\n": types.RegistrarDocument,
    "\n  query Registrars($search: String, $sort: RegistrarSort, $limit: Int, $offset: Int) {\n    registrars(search: $search, sort: $sort, limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        websiteUrl\n        iconDataUrl\n        createdAt\n      }\n    }\n  }\n": types.RegistrarsDocument,
    "\n  mutation RequestEmailChange($newEmail: String!, $currentPassword: String!) {\n    requestEmailChange(newEmail: $newEmail, currentPassword: $currentPassword)\n  }\n": types.RequestEmailChangeDocument,
    "\n  query Session {\n    session {\n      expiresAt\n    }\n  }\n": types.SessionDocument,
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
export function graphql(source: "\n  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {\n    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {\n      endedSessions\n      signedOut\n    }\n  }\n"): (typeof documents)["\n  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {\n    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {\n      endedSessions\n      signedOut\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateRegistrar($input: RegistrarInput!) {\n    createRegistrar(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateRegistrar($input: RegistrarInput!) {\n    createRegistrar(input: $input) {\n      id\n    }\n  }\n"];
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
export function graphql(source: "\n  mutation UpdateRegistrar($id: ID!, $input: RegistrarUpdateInput!) {\n    updateRegistrar(id: $id, input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateRegistrar($id: ID!, $input: RegistrarUpdateInput!) {\n    updateRegistrar(id: $id, input: $input) {\n      id\n    }\n  }\n"];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;