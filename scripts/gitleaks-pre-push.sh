#!/usr/bin/env sh
# Scans the commits a push sends that its remote doesn't have yet.
# Usage: gitleaks-pre-push.sh <remote>, with the ref lines git gives a pre-push
# hook on stdin. The refs matter: a commit pushed by its hash is on no branch.
set -eu

shas=""
lines=0
while read -r _ sha _; do
	lines=1
	# All zeros is a deletion, which sends nothing.
	case "$sha" in *[!0]*) shas="$shas $sha" ;; esac
done
if [ -z "$shas" ]; then
	[ "$lines" -eq 0 ] || exit 0
	shas=HEAD # run by hand, with no refs to read
fi

remotes=--remotes
if [ -n "${1:-}" ]; then
	remotes=--remotes=$1
fi
exec "$(dirname "$0")/gitleaks.sh" git --redact --verbose --no-banner \
	--log-opts="${shas# } --not $remotes --diff-merges=remerge" .
