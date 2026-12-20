#!/usr/bin/env sh
# Scans what a push sends that its remote doesn't have yet: the commits, and
# the text a tag carries outside them.
# Usage: gitleaks-pre-push.sh <remote>, with the ref lines git gives a pre-push
# hook on stdin. The refs matter: a commit pushed by its hash is on no branch.
set -eu

# A replace ref makes git read one object in place of another, while the push
# sends the original. gitleaks.sh turns it off for git in the container too.
export GIT_NO_REPLACE_OBJECTS=1

scripts=$(dirname "$0")
remote=${1:-}
tags=""
trap '[ -z "$tags" ] || rm -rf "$tags"' EXIT

# A tag's message, or a file or tree it points at, is in no patch `git log`
# shows, so each is copied out to be scanned as a file. The copies sit in the
# git directory, which gitleaks.sh mounts.
scan_dir() {
	if [ -z "$tags" ]; then
		tags=$(mktemp -d "$(cd "$(git rev-parse --git-common-dir)" && pwd -P)/gitleaks-tags.XXXXXX")
	fi
}
copy() {
	scan_dir
	# The blank line stops gitleaks skipping a file whose first bytes name a
	# binary format.
	{
		echo
		git cat-file "$1" "$2"
	} >"$tags/$2"
}

shas=""
lines=0
while read -r _ sha _; do
	lines=1
	# All zeros is a deletion, which sends nothing.
	case "$sha" in *[!0]*) ;; *) continue ;; esac
	type=$(git cat-file -t "$sha")
	while [ "$type" = tag ]; do
		copy tag "$sha"
		sha=$(git cat-file tag "$sha" | sed -n '1s/^object //p')
		type=$(git cat-file -t "$sha")
	done
	case "$type" in
	commit) shas="$shas $sha" ;;
	blob) copy blob "$sha" ;;
	tree)
		entries=$(git ls-tree -r -t "$sha")
		# The names are content too.
		scan_dir
		printf '%s\n' "$entries" >"$tags/$sha"
		# A submodule's entry is a commit of another repository.
		for blob in $(printf '%s\n' "$entries" | awk '$2 == "blob" { print $3 }'); do
			copy blob "$blob"
		done
		;;
	esac
done

if [ -n "$tags" ]; then
	config="$(git rev-parse --show-toplevel)/.gitleaks.toml"
	set -- dir --redact --verbose --no-banner
	if [ -f "$config" ]; then
		set -- "$@" --config "$config"
	fi
	"$scripts/gitleaks.sh" "$@" "$tags"
fi

if [ -z "$shas" ]; then
	[ "$lines" -eq 0 ] || exit 0
	shas=HEAD # run by hand, with no refs to read
fi

remotes=--remotes
if [ -n "$remote" ]; then
	remotes=--remotes=$remote
fi
# exec skips the trap, so the copies go first.
[ -z "$tags" ] || rm -rf "$tags"
exec "$scripts/gitleaks.sh" git --redact --verbose --no-banner \
	--log-opts="${shas# } --not $remotes --diff-merges=remerge --root --no-color --text --no-textconv" .
