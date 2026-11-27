# Semgrep: qpanel-admin

Static analysis (SAST) for the SPA. It runs the **native** `semgrep` binary (no Docker), with **all rules vendored
locally**: no network fetch at scan time, fully reproducible.

## Run

```bash
yarn semgrep        # human-readable report
yarn semgrep:ci     # nonzero exit on findings + SARIF (semgrep.sarif, gitignored)
```

The hooks and `.github/workflows/gates.yml` run `yarn semgrep:ci` with `SEMGREP_SEND_METRICS=off` and
`SEMGREP_ENABLE_VERSION_CHECK=0`. Last checked against semgrep 1.172.0.

## Layout

| Path | What |
|---|---|
| `custom.yml` | qPanel's own rules: no credential in a log or an error, no web storage, `preferGetMethod` stays false, no secret in a `VITE_` variable, urql contexts are module constants, no `Math.random` |
| `vendor/typescript.yml` | Vendored registry pack `p/typescript` |
| `vendor/secrets.yml` | Vendored registry pack `p/secrets` |
| `vendor/refresh.sh` | Re-download the vendored packs (manual snapshot update) |

The yarn scripts pass `--config semgrep/`, which loads every rule file in this directory in one shot. The scan covers
`src/` only (`.ts` and `.tsx`, both of which semgrep reads natively), so a finding is a finding in shipped code.

## Provenance

The vendored packs are a frozen snapshot, copied byte for byte from the qPanel services, which took them from the
blueprint, which vendored them from `https://semgrep.dev/c/p/<pack>` on 2026-08-01. The registry can change
server-side, so scans use these files, not the live registry. To update deliberately: `./vendor/refresh.sh`, then
review `git diff` and commit.

`vendor/secrets.yml` carries one deliberate edit from the registry copy, re-applied by `refresh.sh` on every fetch: the
`detected-slack-webhook` rule ships the canonical Slack documentation webhook as a literal `pattern-not:`, and GitHub
push protection cannot tell that placeholder from a live credential. It is rewritten as the equivalent
`pattern-not-regex`.

## False positives

A genuine false positive gets an inline `// nosemgrep: <rule-id>` with the reason written on the line above it. Never a
bare `// nosemgrep`, which silences every rule on that line, and never an edit to `vendor/`.
