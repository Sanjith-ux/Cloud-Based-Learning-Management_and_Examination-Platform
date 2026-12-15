#!/usr/bin/env bash
# Usage: deploy.sh [--registry] user@host RELEASE_ID MANIFEST.json
set -euo pipefail
ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
export SSH_KEY=${SSH_KEY:-$HOME/.ssh/educloud_azure}
export KNOWN_HOSTS=${KNOWN_HOSTS:-$ROOT/terraform/.terraform/educloud_known_hosts}
MODE=deploy
if [[ ${1:-} == --registry ]]; then MODE=deploy-registry; shift; fi
exec python3 "$ROOT/scripts/deploy.py" "$MODE" "${1:?Supply user@host}" "${2:?Supply unique release ID}" "${3:?Supply tested image manifest}"
