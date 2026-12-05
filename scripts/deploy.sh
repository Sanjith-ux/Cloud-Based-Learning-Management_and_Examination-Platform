#!/usr/bin/env bash
# Usage: deploy.sh user@host RELEASE_ID TESTED_MANIFEST.json
set -euo pipefail
ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
export SSH_KEY=${SSH_KEY:-$HOME/.ssh/educloud_azure}
export KNOWN_HOSTS=${KNOWN_HOSTS:-$ROOT/terraform/.terraform/educloud_known_hosts}
exec python3 "$ROOT/scripts/deploy.py" deploy "${1:?Supply user@host}" "${2:?Supply unique release ID}" "${3:?Supply tested image manifest}"
