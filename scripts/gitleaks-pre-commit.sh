#!/usr/bin/env sh
# Scans what's staged: the diff, then each staged file whole. git prints no
# content for a file marked -diff or holding a NUL byte, and converted text for
# one with a textconv driver, and gitleaks takes no diff options here.
set -eu

scripts=$(dirname "$0")
"$scripts/gitleaks.sh" git --pre-commit --staged --redact --verbose --no-banner .

copies=$(mktemp -d "$(cd "$(git rev-parse --git-common-dir)" && pwd -P)/gitleaks-staged.XXXXXX")
trap 'rm -rf "$copies"' EXIT

# Lines of ":<mode> <mode> <sha> <sha> <status><tab><path>", deletions left out.
staged=$(git diff --cached --raw --no-abbrev --no-renames --diff-filter=d)
printf '%s\n' "$staged" | while read -r _ mode _ sha _ path; do
	# A submodule's entry is a commit of another repository.
	case "$mode" in "" | 160000) continue ;; esac
	mkdir -p "$copies/$(dirname "$path")"
	# The blank line stops gitleaks skipping a file whose first bytes name a
	# binary format.
	{
		echo
		git cat-file blob "$sha"
	} >"$copies/$path"
done

"$scripts/gitleaks-dir.sh" "$copies"
