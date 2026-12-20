#!/usr/bin/env sh
# Scans what's staged, as a throwaway commit on top of HEAD. git prints no
# content for a file marked -diff or holding a NUL byte, and converted text for
# one with a textconv driver, and `gitleaks git --staged` takes no diff options.
set -eu

# A replace ref makes git read one object in place of another, while the commit
# keeps the original.
export GIT_NO_REPLACE_OBJECTS=1
# commit-tree asks for an identity, and nobody sees this commit.
export GIT_AUTHOR_NAME=scan GIT_AUTHOR_EMAIL=scan@localhost
export GIT_COMMITTER_NAME=scan GIT_COMMITTER_EMAIL=scan@localhost

tree=$(git write-tree)
parent=$(git rev-parse --verify --quiet HEAD) || parent=""
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m staged)

exec "$(dirname "$0")/gitleaks.sh" git --redact --verbose --no-banner \
	--log-opts="-1 $commit --root --no-color --text --no-textconv" .
