import js from '@eslint/js'
import tsPlugin from '@typescript-eslint/eslint-plugin'
import tsParser from '@typescript-eslint/parser'
import prettierConfig from 'eslint-config-prettier'
import reactHooks from 'eslint-plugin-react-hooks'
import simpleImportSort from 'eslint-plugin-simple-import-sort'
import globals from 'globals'

/**
 * Standalone flat config, not `@axiumine/eslint-config-be`.
 *
 * The shared backend config assumes Node globals, `.mts` sources and no JSX; every one of those is wrong here. The
 * rules that matter across the workspace are reproduced explicitly instead: two-space indentation, and prettier last
 * so formatting is decided in exactly one place (.prettierrc).
 */

/**
 * Everything this repo actually owns: the two source trees and the root-level configs.
 *
 * Every block below is scoped to a glob from this list, and that is deliberate. A flat-config entry with no `files`
 * key applies to **every file eslint walks into**, so `js.configs.recommended` without one would lint any stray `.js`
 * under the repo root: the Qodana HTML report `--results-dir` writes is minified browser code nobody here wrote.
 * Ignoring the directory patches that one case; scoping is what makes the next one impossible, because a path that
 * matches no `files` glob is never linted whether or not anyone thought to ignore it.
 */
const SOURCES = ['src/**/*.{ts,tsx}', 'test/**/*.{ts,tsx}']
const CONFIG_ROOT = ['*.{ts,js,mjs}', 'scripts/*.mjs']

/**
 * qpanel-common is a Node library, and only three of its folders are written for a browser (ADR-010): `auth/*`, `catalogues/*` and
 * `connection/*`. Every other subpath imports Node code (`pg`, `kysely`, `node:crypto`) that must never reach the bundle, and the
 * bare package name has no export at all, so `paths` names it. The patterns are gitignore-style: the lines that start with `!` take
 * the browser-safe folders back out, and everything under them with them (a pattern for a folder's files could not, because a file
 * cannot be re-included once its folder is excluded; and the bare package name cannot be a pattern, because it would exclude
 * everything below it).
 *
 * `no-restricted-imports` does not read a dynamic `import()`, so the same rule is a selector of `no-restricted-syntax` below.
 */
const QPANEL_COMMON = '@thedoctorweb_agency/qpanel-common'

const QPANEL_COMMON_MESSAGE =
  'The SPA may import only the browser-safe parts of qpanel-common: auth/*, catalogues/* and connection/* (ADR-010). Every other subpath is for the services.'

const BROWSER_SAFE_IMPORTS_ONLY = {
  paths: [{ name: QPANEL_COMMON, message: QPANEL_COMMON_MESSAGE }],
  patterns: [
    {
      group: [`${QPANEL_COMMON}/*`, `!${QPANEL_COMMON}/auth`, `!${QPANEL_COMMON}/catalogues`, `!${QPANEL_COMMON}/connection`],
      message: QPANEL_COMMON_MESSAGE
    }
  ]
}

const CERTIFICATE_MESSAGE =
  'Certificate verification stays on. Trust a private CA from outside the process, with NODE_EXTRA_CA_CERTS=/path/to/ca.pem.'

/** The selectors every file of the repo obeys. Each one is proved by `test/restrictedSyntax.test.ts`. */
const EVERYWHERE = [
  { selector: "AssignmentExpression[left.property.name='rejectUnauthorized']", message: CERTIFICATE_MESSAGE },
  { selector: "Property[key.name='rejectUnauthorized']", message: CERTIFICATE_MESSAGE },
  { selector: "Property[key.value='rejectUnauthorized']", message: CERTIFICATE_MESSAGE },
  { selector: "MemberExpression[property.name='NODE_TLS_REJECT_UNAUTHORIZED']", message: CERTIFICATE_MESSAGE },
  { selector: "Literal[value='NODE_TLS_REJECT_UNAUTHORIZED']", message: CERTIFICATE_MESSAGE },
  {
    selector: `ImportExpression[source.value=/^${QPANEL_COMMON.replaceAll('/', '\\/')}(?!\\/(auth|catalogues|connection)\\/)/]`,
    message: QPANEL_COMMON_MESSAGE
  },
  {
    selector: "MemberExpression[object.name='Math'][property.name='random']",
    message: 'Never use Math.random: random values come from the Web Crypto API (crypto.getRandomValues, crypto.randomUUID).'
  }
]

/**
 * The shipped code only. The access token lives in memory (`src/api/tokenStore.ts`) and nothing else of the app's may
 * be written where JavaScript can read it back after the tab is gone: a stored value outlives the session that wrote
 * it and is the first thing any successful XSS reads. A per-viewer convenience that is not a secret (a remembered
 * table filter, say) goes through a module that says so, with an inline disable and the reason; the rule is here so
 * that it never happens by accident.
 */
const WEB_STORAGE_MESSAGE =
  'No web storage in the shipped code: nothing the app holds may outlive the tab (see src/api/tokenStore.ts and the workspace docs/security.md).'

const SHIPPED_ONLY = [
  { selector: 'MemberExpression[object.name=/^(localStorage|sessionStorage)$/]', message: WEB_STORAGE_MESSAGE },
  { selector: 'MemberExpression[property.name=/^(localStorage|sessionStorage)$/]', message: WEB_STORAGE_MESSAGE }
]

const PASSWORD_INPUT_MESSAGE =
  'Every password input has a button that shows what was typed: use PasswordField (src/components/ui/PasswordField.tsx).'

/** The one component that may make a password input, which no other file of the shipped code may. */
const PASSWORD_FIELD = 'src/components/ui/PasswordField.tsx'

const PASSWORD_INPUTS = [
  { selector: "JSXAttribute[name.name='type'] Literal[value='password']", message: PASSWORD_INPUT_MESSAGE },
  { selector: "JSXAttribute[name.name='type'] TemplateElement[value.raw='password']", message: PASSWORD_INPUT_MESSAGE },
  { selector: "Property[key.name='type'] > Literal[value='password']", message: PASSWORD_INPUT_MESSAGE }
]

export default [
  {
    // Tool output. With every block scoped these are already outside the linted set, except `src/gql/**`, which the
    // source glob does match and which must stay here. The rest are kept for two reasons that survive the scoping:
    // eslint skips the directory instead of walking it, and the other repos list the same paths, so the configs stay
    // comparable.
    //
    // `.agents/**` and `.claude/**` are the skills installer's, vendored bytes included. They match none of the scoped
    // blocks below, but eslint still visits a `.js` file no block names, applies its default (empty) config, reports
    // every inline directive that names a rule it does not know, and `--fix` then rewrites the vendored file.
    ignores: ['dist/**', 'coverage/**', '.stryker-tmp/**', 'reports/**', '.qodana/**', 'src/gql/**', '.agents/**', '.claude/**']
  },
  { ...js.configs.recommended, files: [...SOURCES, ...CONFIG_ROOT] },
  {
    files: [...SOURCES, '*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser }
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
      'react-hooks': reactHooks,
      'simple-import-sort': simpleImportSort
    },
    rules: {
      ...tsPlugin.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,

      // Two spaces, workspace-wide. Enforced identically in every other repo here.
      indent: ['error', 2, { SwitchCase: 1 }],

      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',

      // `_`-prefixed args are the documented way to keep a signature that a caller depends on while not using one of
      // its parameters: a React event handler that ignores its event, for example.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],

      // The codebase talks to GraphQL services whose error `extensions` are typed `unknown` by the spec. `any` there
      // is a lie that spreads; narrow at the boundary instead (see src/api/errors.ts).
      '@typescript-eslint/no-explicit-any': 'error',

      // A stray console.log in a browser bundle ships to production, and a logged value is a leaked value.
      'no-console': ['error', { allow: ['warn', 'error'] }],

      // `no-undef` cannot see TypeScript's type-only globals: it flags `ImportMetaEnv`, `JSX` and every other ambient
      // type as an undefined variable. The check it performs is one tsc already does properly, so it is redundant as
      // well as wrong here. This is the same call typescript-eslint makes in its own recommended TS configs.
      'no-undef': 'off'
    }
  },
  {
    files: ['test/**/*.{ts,tsx}'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node }
    },
    rules: {
      // Tests assert on shapes that only exist at runtime (mock urql operations, partial GraphQL payloads). Forcing a
      // full type there produces fixtures larger than the tests.
      '@typescript-eslint/no-explicit-any': 'off'
    }
  },
  {
    files: [...CONFIG_ROOT],
    languageOptions: {
      globals: { ...globals.node }
    }
  },
  // The restricted syntax. Three blocks, because a later block replaces an earlier one's options for the same rule: the
  // shipped code gets every list, `PasswordField` all but the password one, everything else the first.
  //
  // Scoped like every other block in this file rather than bare, because a flat-config entry with no `files` key lints
  // every file eslint walks into. `test/restrictedSyntax.test.ts` is what makes the scoping safe to rely on: a rule
  // listed under the wrong glob is inert and reads exactly like a rule that holds.
  {
    files: [...SOURCES, ...CONFIG_ROOT],
    rules: { 'no-restricted-syntax': ['error', ...EVERYWHERE] }
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: { 'no-restricted-syntax': ['error', ...EVERYWHERE, ...SHIPPED_ONLY, ...PASSWORD_INPUTS] }
  },
  {
    files: [PASSWORD_FIELD],
    rules: { 'no-restricted-syntax': ['error', ...EVERYWHERE, ...SHIPPED_ONLY] }
  },
  // Proved by `test/restrictedImports.test.ts`, like the blocks above, and scoped like them.
  {
    files: SOURCES,
    rules: { 'no-restricted-imports': ['error', BROWSER_SAFE_IMPORTS_ONLY] }
  },
  // Last: turns off every rule prettier owns, so `yarn lint` and `yarn lint:check` can never disagree with
  // `prettier --write` about formatting. Scoped like the rest.
  { ...prettierConfig, files: [...SOURCES, ...CONFIG_ROOT] }
]
