#!/usr/bin/env sh
# Runs gitleaks on the repository in the working directory, from the image
# docker/gitleaks/Dockerfile pins. The hooks and CI both come through here.
# Usage: gitleaks.sh git [args…] .
set -eu

scripts=$(cd "$(dirname "$0")" && pwd)
image=$(sed -n 's/^FROM //p' "$scripts/../docker/gitleaks/Dockerfile")

# A linked worktree keeps its git data outside the tree, and a commit hook names
# its own index, so both go in at the paths they have here. The mounts stay
# writable: --diff-merges=remerge writes temporary git objects.
top=$(git rev-parse --show-toplevel)
common=$(cd "$(git rev-parse --git-common-dir)" && pwd -P)
set -- "$image" "$@"
# A push sends the objects themselves, never what a replace ref puts in their place.
set -- -e GIT_NO_REPLACE_OBJECTS=1 "$@"

# git names these by the path it was reached through, which may run through a
# symlink or sit outside both mounts. git in the container would then read an
# empty index and pass, so resolve them, and refuse one that isn't there.
if [ -n "${GIT_DIR:-}" ]; then
	set -- -e "GIT_DIR=$(cd "$GIT_DIR" && pwd -P)" "$@"
fi
if [ -n "${GIT_INDEX_FILE:-}" ]; then
	if [ ! -f "$GIT_INDEX_FILE" ] || [ -L "$GIT_INDEX_FILE" ]; then
		echo "gitleaks.sh: no index file at $GIT_INDEX_FILE" >&2
		exit 1
	fi
	dir=$(cd "$(dirname "$GIT_INDEX_FILE")" && pwd -P)
	set -- -e "GIT_INDEX_FILE=$dir/$(basename "$GIT_INDEX_FILE")" "$@"
	case "$dir/" in
	"$top"/* | "$common"/*) ;;
	*) set -- -v "$dir:$dir" "$@" ;;
	esac
fi

# gitleaks exits 0 when git fails under it, so fail-on-git-error.sh reads its log.
exec "$scripts/fail-on-git-error.sh" docker run --rm --network=none \
	--user "$(id -u):$(id -g)" -v "$top:$top" -v "$common:$common" -w "$(pwd -P)" "$@"
