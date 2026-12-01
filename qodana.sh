#!/usr/bin/env bash
# Run the full Qodana Ultimate scan set for qpanel-admin, with QODANA_TOKEN taken
# from the process env or, failing that, from this repo's env file (the Qodana CLI
# reads process env, never the file). The token is exported into the process env and
# is never printed.
#
# Scans enabled (configured in qodana.yaml):
#   - code inspections + SAST / taint dataflow   (qodana.recommended profile)
#   - vulnerable-dependency check (SCA)           (Ultimate, automatic)
#   - third-party license audit                   (Ultimate Plus, raiseLicenseProblems)
#   - test coverage                               (vitest lcov -> --coverage-dir)
#
# Extra args pass through to `qodana scan`, e.g. ./qodana.sh --baseline qodana.sarif.json
# Env:
#   SKIP_TESTS=1   reuse the existing coverage/lcov.info instead of re-running vitest
set -euo pipefail

cd "$(dirname "$0")"

# The token lives in this repo's env file (see env.example) or in Infisical (ADR-041). An already-exported token is
# accepted first, which is also what makes the script usable where the token arrives as a masked variable and no file exists.
if [[ -z "${QODANA_TOKEN:-}" ]]; then
	# This tree's env file; a linked worktree without one reads the main working tree's (ADR-029).
	# shellcheck source=.githooks/env-file.sh
	. .githooks/env-file.sh
	ENV_FILE="$(qpanel_env_file .env "$PWD")"

	# Read QODANA_TOKEN only. Take everything after the first '=', strip one optional
	# layer of surrounding single/double quotes. Never echo the value.
	token=''
	if [[ -f $ENV_FILE ]]; then
		token="$(grep -E '^[[:space:]]*QODANA_TOKEN[[:space:]]*=' "$ENV_FILE" | tail -n1 | cut -d= -f2- | sed -e 's/^[[:space:]]*//' -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'\$//" || true)"
	fi
	[[ -z $token ]] || QODANA_TOKEN="$token"
fi
if [[ -z "${QODANA_TOKEN:-}" && -z "${QPANEL_GATE_ENV:-}" ]]; then
	# Once: this script again, with what gate-env fetched in its environment.
	QPANEL_GATE_ENV=1 exec node .githooks/gate-env.mjs QODANA_TOKEN -- ./qodana.sh "$@"
fi
if [[ -z "${QODANA_TOKEN:-}" ]]; then
	cat >&2 << 'EOF'
qodana.sh: no QODANA_TOKEN in the environment, in this repo's env file or in Infisical.

Qodana 2023.2+ refuses to start without a project token, and the token is what
unlocks the Ultimate tier this scan set depends on (SAST, SCA, license audit).

Create the project on https://qodana.cloud (it is per-repository — the other
repos' tokens belong to their own projects and filing this repo's reports
under one of them would corrupt that project's baseline), then either put it in
Infisical, folder /qpanel-admin (README, "Infisical"), or:

    echo 'QODANA_TOKEN=<token>' >> .env
EOF
	exit 1
fi
export QODANA_TOKEN

# Regenerate coverage so the coverage scan reflects the current code.
# vitest writes lcov to coverage/lcov.info (reporter configured in vitest.config.ts).
# `|| true`: a <100% threshold miss must not abort the scan here — Qodana enforces the
# 100% gate itself (qodana.yaml testCoverageThresholds) and reports the shortfall.
# vitest still writes coverage/lcov.info before it fails on the threshold.
#
# Unlike the services, nothing here needs live infrastructure: the suite runs in jsdom
# with fetch stubbed, so a red run is a real gap and never an unreachable datastore.
# What it does need is TZ=UTC, which the test:cov script sets — run the script, not
# `vitest run --coverage` directly, or date-formatting assertions fail on a non-UTC box.
if [[ "${SKIP_TESTS:-0}" != "1" ]]; then
	yarn test:cov || true
elif [[ ! -f coverage/lcov.info ]]; then
	echo "qodana.sh: SKIP_TESTS=1 but coverage/lcov.info is missing — run once without SKIP_TESTS first" >&2
	exit 1
fi

# A scan killed mid-flight (Ctrl-C, a truncated pipe, a crashed terminal) leaves its
# container behind, and the CLI derives the container name from the project path — so every
# later run dies with "container name ... is already in use" and never scans anything.
# Remove only *stopped* qodana containers: a running one belongs to a concurrent scan.
stale="$(docker ps -aq --filter 'name=^qodana-cli-' --filter 'status=exited' --filter 'status=created' --filter 'status=dead' 2> /dev/null || true)"
if [[ -n "$stale" ]]; then
	echo "qodana.sh: removing $(wc -w <<< "$stale") stale qodana container(s) from an interrupted run"
	docker rm -f $stale > /dev/null || true
fi

# Qodana's IntelliJ JS language service runs as `node --max_old_space_size=1024` inside the scan
# container and aborts (SIGABRT) when it hits that hardcoded 1 GB cap. Where the kernel writes the
# dump is decided by the *host's* /proc/sys/kernel/core_pattern: a bare relative pattern like "core"
# (plus core_uses_pid=1 -> "core.<pid>") puts it in the crashing process's cwd, which is the
# bind-mounted project root. On this workstation that reached 12 files and 15.2 GB in one
# repo before anyone noticed, and `prettier --check` then died on them with "Invalid
# string length" — prettier reads a file before deciding it cannot format it.
#
# The host has since been given an absolute core_pattern, which is the real fix, but it is one
# machine-wide setting that no repo controls: a reboot without a persisted sysctl, another
# workstation, or CI brings the exposure straight back. `ulimit -c 0` here would not help either —
# the container inherits RLIMIT_CORE from the docker *daemon*, not from this client shell. So sweep
# after the scan, which is the part this repo does control.
#
# Only `core.<digits>` and a bare `core` that really is an ELF core dump are removed, so a future
# source file or directory named `core` survives untouched.
sweep_core_dumps() {
	local f found=0 total=0
	for f in core core.[0-9]*; do
		[[ -f "$f" ]] || continue
		[[ "$(LC_ALL=C od -An -tx1 -N4 "$f" 2>/dev/null | tr -d ' ')" == "7f454c46" ]] || continue
		total=$((total + $(wc -c < "$f")))
		rm -f "$f"
		found=$((found + 1))
	done
	if ((found > 0)); then
		echo "qodana.sh: removed $found core dump(s) ($((total / 1024 / 1024)) MB) left by a crashed process inside the scan container" >&2
	fi
}
trap sweep_core_dumps EXIT

# --run-promo true forces the promo (Ultimate) inspections on alongside the profile.
# Not `exec`: the EXIT trap above has to survive the scan, including a Ctrl-C or a crash.
qodana scan --run-promo true --coverage-dir coverage "$@"
