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
for var in GIT_DIR GIT_INDEX_FILE; do
	if printenv "$var" >/dev/null; then
		set -- -e "$var" "$@"
	fi
done

# gitleaks exits 0 when git fails under it, so fail-on-git-error.sh reads its log.
exec "$scripts/fail-on-git-error.sh" docker run --rm --network=none \
	--user "$(id -u):$(id -g)" -v "$top:$top" -v "$common:$common" -w "$(pwd -P)" "$@"
