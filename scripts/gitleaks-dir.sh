#!/usr/bin/env sh
# Scans files copied out of the object store, under the repository's own rules.
# Usage: gitleaks-dir.sh <directory>, a directory gitleaks.sh mounts.
set -eu

config="$(git rev-parse --show-toplevel)/.gitleaks.toml"
dir=$1
set -- dir --redact --verbose --no-banner
if [ -f "$config" ]; then
	set -- "$@" --config "$config"
fi
exec "$(dirname "$0")/gitleaks.sh" "$@" "$dir"
