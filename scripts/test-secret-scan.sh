#!/bin/sh
# On pull_request the checkout is a detached merge commit: no branch or tag
# reaches it, so gitleaks.yml's --log-opts has to name HEAD or the pull
# request's own commits go unread.
set -eu

# A hook exports GIT_DIR, which would point every git call below at this repo.
# shellcheck disable=SC2046 # one variable name per word
unset $(git rev-parse --local-env-vars)
export GIT_CONFIG_GLOBAL=/dev/null GIT_AUTHOR_NAME=test GIT_COMMITTER_NAME=test
export GIT_AUTHOR_EMAIL=test@example.invalid GIT_COMMITTER_EMAIL=test@example.invalid

opts=$(sed -n 's/.*--log-opts="\([^"]*\)".*/\1/p' "$(dirname "$0")/../.github/workflows/gitleaks.yml")
repo=$(mktemp -d)
trap 'rm -rf "$repo"' EXIT
git -C "$repo" init -q -b main
git -C "$repo" commit -q --allow-empty -m base
git -C "$repo" checkout -q --detach
git -C "$repo" commit -q --allow-empty -m 'from the pull request'
git -C "$repo" branch -q -D main

# shellcheck disable=SC2086 # the options are several words
if [ -z "$opts" ] || ! git -C "$repo" log --format=%s $opts | grep -qx 'from the pull request'; then
	echo "gitleaks.yml: --log-opts=\"$opts\" skips a commit only HEAD reaches" >&2
	exit 1
fi
echo "ok: the secret scan reads a commit only HEAD reaches"

# git shows no patch for a merge unless it's asked to, so a line typed while
# resolving one would go unread.
commit_line() {
	echo "$1" >"$repo/f"
	git -C "$repo" add f
	git -C "$repo" commit -q -m "$1"
}
commit_line base
git -C "$repo" branch -q other
commit_line ours
ours=$(git -C "$repo" rev-parse HEAD)
git -C "$repo" checkout -q other
commit_line theirs
git -C "$repo" checkout -q --detach "$ours"
git -C "$repo" merge -q other >/dev/null 2>&1 || :
commit_line 'typed while resolving'
# Without a second parent there was no conflict to resolve and nothing is proved.
git -C "$repo" rev-parse -q --verify 'HEAD^2' >/dev/null

# shellcheck disable=SC2086 # the options are several words
if ! git -C "$repo" log -p -U0 --format= $opts | grep -qx '+typed while resolving'; then
	echo "gitleaks.yml: --log-opts=\"$opts\" skips what a merge resolution adds" >&2
	exit 1
fi
echo "ok: the secret scan reads what a merge resolution adds"

# gitleaks exits 0 when git fails under it, so a guard reads its log.
guard="$(dirname "$0")/fail-on-git-error.sh"
status=0
sh "$guard" sh -c 'echo "ERR [git] fatal: no objects" >&2' >/dev/null 2>&1 || status=$?
if [ "$status" -ne 1 ]; then
	echo "fail-on-git-error.sh: a scan git failed in passed" >&2
	exit 1
fi
sh "$guard" true
status=0
sh "$guard" sh -c 'exit 3' >/dev/null 2>&1 || status=$?
if [ "$status" -ne 3 ]; then
	echo "fail-on-git-error.sh: the scan's own exit code was lost" >&2
	exit 1
fi
if ! grep -q 'fail-on-git-error.sh" docker run' "$(dirname "$0")/gitleaks.sh" ||
	! grep -q './scripts/gitleaks.sh git ' "$(dirname "$0")/../.github/workflows/gitleaks.yml"; then
	echo "the secret scan doesn't run through gitleaks.sh and fail-on-git-error.sh" >&2
	exit 1
fi
echo "ok: the secret scan fails when git does"

# The hooks' own commands, taken from lefthook.yml and run by git, against a
# secret made here so none is committed.
root=$(cd "$(dirname "$0")/.." && pwd -P)
hook_run() {
	sed -n "s|^ *run: \./\(scripts/$1.*\)|$root/\1|p" "$root/lefthook.yml"
}
pre_commit=$(hook_run gitleaks-pre-commit.sh)
pre_push=$(hook_run gitleaks-pre-push.sh | sed 's/{1} {files}/origin/')
if [ -z "$pre_commit" ] || [ -z "$pre_push" ]; then
	echo "lefthook.yml: a gitleaks job is missing" >&2
	exit 1
fi
secret() {
	printf 'token = "%s%s"\n' ghp_ Z3kP9qLmX2vB7nR4tY8wC1dF6gH0jS5aUeIo
}
# The command must fail, and for the finding: redacted, not for a broken scan.
refused() {
	what=$1
	shift
	if out=$("$@" 2>&1); then
		echo "$what passed" >&2
		exit 1
	fi
	if ! echo "$out" | grep -q REDACTED || echo "$out" | grep -q Z3kP9qLm; then
		echo "$what: the finding isn't redacted, or the scan failed for another reason:" >&2
		echo "$out" >&2
		exit 1
	fi
	echo "ok: $what fails, redacted"
}

hooked=$repo/hooked
git init -q -b main "$hooked"
echo clean >"$hooked/tracked"
git -C "$hooked" add tracked
git -C "$hooked" commit -q -m base
printf '#!/bin/sh\n%s\n' "$pre_commit" >"$hooked/.git/hooks/pre-commit"
chmod +x "$hooked/.git/hooks/pre-commit"
git -C "$hooked" worktree add -q "$repo/linked"
ln -s "$hooked" "$repo/link"

echo more >>"$repo/linked/tracked"
git -C "$repo/linked" commit -q -a -m "a clean commit passes" >/dev/null 2>&1
secret >"$repo/linked/new"
git -C "$repo/linked" add new
refused "a staged secret in a linked worktree" git -C "$repo/linked" commit -q -m x

# git hands a partial commit its own index, named by the path it was reached by.
secret >>"$hooked/tracked"
# shellcheck disable=SC2016 # the inner shell expands $1
refused "a partial commit through a symlink" sh -c 'cd "$1" && git commit -q -m x tracked' _ "$repo/link"

cp "$hooked/.git/index" "$repo/index"
GIT_INDEX_FILE=$repo/index git -C "$hooked" add tracked
refused "a secret staged in an index outside the tree" \
	env GIT_INDEX_FILE="$repo/index" git -C "$hooked" commit -q -m x
if (cd "$hooked" && GIT_INDEX_FILE=$repo/no-index "$root/scripts/gitleaks.sh" git --pre-commit --staged . >/dev/null 2>&1); then
	echo "a scan of an index that isn't there passed" >&2
	exit 1
fi
echo "ok: a scan of a missing index fails"

# A commit pushed by its hash is on no branch, tag or HEAD, and one another
# remote already has is still new to this one.
git -C "$hooked" reset -q --hard
secret >"$hooked/new"
git -C "$hooked" add new
git -C "$hooked" commit -q --no-verify -m secret
sha=$(git -C "$hooked" rev-parse HEAD)
git -C "$hooked" reset -q --hard HEAD^
git -C "$hooked" update-ref refs/remotes/private/main "$sha"
push() {
	(cd "$hooked" && echo "x $1 refs/heads/x 0000000000000000000000000000000000000000" | sh -c "$pre_push")
}
refused "pushing a commit with a secret" push "$sha"
push "$(git -C "$hooked" rev-parse HEAD)" >/dev/null 2>&1
push 0000000000000000000000000000000000000000 >/dev/null 2>&1
echo "ok: a clean push and a deletion pass"

# A tag carries text no commit holds: its own message, and a file or a tree it
# points at directly.
tagged() {
	git -C "$hooked" -c advice.nestedTag=false tag -f "$@" >/dev/null
}
push_tag() {
	push "$(git -C "$hooked" rev-parse "refs/tags/$1")"
}
blob=$(secret | git -C "$hooked" hash-object -w --stdin)
tree=$(printf '100644 blob %s\tleak\n' "$blob" | git -C "$hooked" mktree)
tagged -a -m "$(secret)" message
refused "pushing a tag with a secret in its message" push_tag message
tagged -a -m "clean" nested message
refused "pushing a tag of that tag" push_tag nested
tagged blob-tag "$blob"
refused "pushing a tag on a file with a secret" push_tag blob-tag
tagged -a -m clean tree-tag "$tree"
refused "pushing a tag on a tree with a secret" push_tag tree-tag
# gitleaks skips a file whose first bytes name a binary format.
tagged pdf-tag "$({ echo %PDF-1.4; secret; } | git -C "$hooked" hash-object -w --stdin)"
refused "pushing a tag on a file that starts like a PDF" push_tag pdf-tag
clean_blob=$(echo clean | git -C "$hooked" hash-object -w --stdin)
dir=$(printf '100644 blob %s\tinside\n' "$clean_blob" | git -C "$hooked" mktree)
tagged name-tag "$(printf '040000 tree %s\t%s\n' "$dir" "$(secret)" | git -C "$hooked" mktree)"
refused "pushing a tag on a tree with a secret for a name" push_tag name-tag
tagged -a -m "clean" clean
push_tag clean >/dev/null 2>&1
tagged -a -m clean clean-blob "$(echo clean | git -C "$hooked" hash-object -w --stdin)"
push_tag clean-blob >/dev/null 2>&1
if [ -n "$(find "$hooked/.git" -maxdepth 1 -name 'gitleaks-tags.*')" ]; then
	echo "the tag scan left its copies behind" >&2
	exit 1
fi
echo "ok: a clean tag passes"

# A replace ref makes git read one object in place of another, while a push
# still sends the original.
git -C "$hooked" reset -q --hard
base=$(git -C "$hooked" rev-parse HEAD)
secret >"$hooked/new"
git -C "$hooked" add new
git -C "$hooked" commit -q --no-verify -m secret
hidden=$(git -C "$hooked" rev-parse HEAD)
git -C "$hooked" reset -q --hard "$base"
git -C "$hooked" commit -q --allow-empty --no-verify -m clean
git -C "$hooked" replace "$hidden" HEAD
git -C "$hooked" reset -q --hard "$base"
refused "pushing a commit a replace ref hides" push "$hidden"
git -C "$hooked" replace -d "$hidden" >/dev/null
tagged -a -m "$(secret)" hidden-tag
tagged -a -m "clean" shown-tag
git -C "$hooked" replace "$(git -C "$hooked" rev-parse hidden-tag)" "$(git -C "$hooked" rev-parse shown-tag)"
refused "pushing a tag a replace ref hides" push_tag hidden-tag

# git prints no content for a file marked -diff or holding a NUL byte, and
# converted text for one with a textconv driver.
git -C "$hooked" reset -q --hard "$base"
git -C "$hooked" config diff.hide.textconv true
ci_scan() {
	(cd "$hooked" && "$root/scripts/gitleaks.sh" git --redact --verbose --no-banner --log-opts="$opts" .)
}
for how in '-diff' nul 'diff=hide'; do
	case "$how" in
	nul) { printf '\0\n' && secret; } >"$hooked/hidden" ;;
	*)
		secret >"$hooked/hidden"
		echo "hidden $how" >"$hooked/.git/info/attributes"
		;;
	esac
	git -C "$hooked" add hidden
	refused "committing a secret git won't diff ($how)" git -C "$hooked" commit -q -m x
	git -C "$hooked" commit -q --no-verify -m secret
	refused "pushing a secret git won't diff ($how)" push "$(git -C "$hooked" rev-parse HEAD)"
	refused "CI's scan of a secret git won't diff ($how)" ci_scan
	git -C "$hooked" reset -q --hard "$base"
	rm -f "$hooked/.git/info/attributes"
done
# A file's name can't steer the scan: two that differ by a trailing space, and
# one in a directory named " ..".
echo 'hidden -diff' >"$hooked/.git/info/attributes"
secret >"$hooked/hidden"
echo clean >"$hooked/hidden "
git -C "$hooked" add hidden "hidden "
refused "committing a secret beside a name that differs by a space" git -C "$hooked" commit -q -m x
git -C "$hooked" reset -q --hard "$base"
rm -f "$hooked/.git/info/attributes"
cp "$hooked/.git/config" "$repo/config.before"
mkdir "$hooked/ .."
echo clean >"$hooked/ ../config"
git -C "$hooked" add " .."
git -C "$hooked" commit -q -m "odd name" >/dev/null 2>&1
if ! cmp -s "$repo/config.before" "$hooked/.git/config"; then
	echo "a staged file's name overwrote .git/config" >&2
	exit 1
fi
git -C "$hooked" reset -q --hard "$base"
echo "ok: a staged file's name can't steer the scan"

# A replace ref can't swap a clean blob in for the staged one.
echo 'hidden -diff' >"$hooked/.git/info/attributes"
secret >"$hooked/hidden"
git -C "$hooked" add hidden
clean=$(echo clean | git -C "$hooked" hash-object -w --stdin)
git -C "$hooked" replace "$(git -C "$hooked" rev-parse :hidden)" "$clean"
refused "committing a blob a replace ref hides" git -C "$hooked" commit -q -m x
git -C "$hooked" replace -d "$(git -C "$hooked" rev-parse :hidden)" >/dev/null
git -C "$hooked" reset -q --hard "$base"
rm -f "$hooked/.git/info/attributes"

# The repository's own log settings can't blank a patch: log.showRoot leaves a
# first commit without one, and color.diff paints it.
for setting in log.showRoot=false color.diff=always; do
	git -C "$hooked" config "${setting%=*}" "${setting#*=}"
	git -C "$hooked" checkout -q --orphan first
	git -C "$hooked" rm -q -r -f .
	secret >"$hooked/first"
	git -C "$hooked" add first
	refused "committing a secret under $setting" git -C "$hooked" commit -q -m x
	git -C "$hooked" commit -q --no-verify -m secret
	refused "pushing a secret under $setting" push "$(git -C "$hooked" rev-parse HEAD)"
	git -C "$hooked" config --unset "${setting%=*}"
	git -C "$hooked" checkout -q -f --detach "$base"
	git -C "$hooked" branch -q -D first
done

printf '\0\1\2clean\n' >"$hooked/clean.bin"
git -C "$hooked" add clean.bin
git -C "$hooked" commit -q -m "clean binary" >/dev/null 2>&1
push "$(git -C "$hooked" rev-parse HEAD)" >/dev/null 2>&1
if [ -n "$(find "$hooked/.git" -maxdepth 1 -name 'gitleaks-*')" ]; then
	echo "a scan left its copies behind" >&2
	exit 1
fi
echo "ok: a clean binary file commits and pushes"
