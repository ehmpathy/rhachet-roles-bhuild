#!/bin/bash

# .what = remind to install when a checkout, merge, or rewrite changed a lockfile
# .why  = a stale node_modules after a lockfile change fails in odd ways, far from the cause
# .how  = read the files changed since the prior HEAD; where there is no prior HEAD (a fresh clone
#         has none in its reflog), every present lockfile may be new, so the reminder still shows

# fail fast on a fault or an unset var, as every peer hook does
set -eu

# a fresh clone has no prior HEAD: the one expected absence, checked on its own. rev-parse exits 1
# for an unknown rev, and 128 with no words for a reflog too short to reach `HEAD@{1}` (a fresh
# clone); so a failed read means "no prior HEAD" where git can still read the repo, and halts
# where it cannot (not a repo, a corrupt git dir), with git's own words above
LOCKFILE_CHANGED_ALL=''
LOCKFILE_COMPARED='true'
LOCKFILE_REVPARSE_STATUS=0
git rev-parse --verify --quiet 'HEAD@{1}' > /dev/null || LOCKFILE_REVPARSE_STATUS=$?
if [ "$LOCKFILE_REVPARSE_STATUS" -ne 0 ]; then
  git rev-parse --git-dir > /dev/null || {
    echo "💥 MalfunctionError: git could not read the reflog for the prior HEAD (see git's error above)" >&2
    exit 1
  }
  LOCKFILE_COMPARED='false'
fi

# read the changed files; any fault past that absence is a broken git, and halts with its cause
if [ "$LOCKFILE_COMPARED" = 'true' ]; then
  LOCKFILE_CHANGED_ALL=$(git diff --name-only 'HEAD@{1}' HEAD) || {
    echo "💥 MalfunctionError: git could not list the files changed since the prior HEAD (see git's error above)" >&2
    exit 1
  }
fi

# .what = whether the named lockfile changed, or may have where no comparison was possible
# reads named args: file=<the lockfile path>
lockfile_changed() {
  LOCKFILE_CHANGED_FILE=''
  for LOCKFILE_CHANGED_ARG in "$@"; do
    case "$LOCKFILE_CHANGED_ARG" in
      file=*) LOCKFILE_CHANGED_FILE="${LOCKFILE_CHANGED_ARG#file=}" ;;
    esac
  done
  if [ "$LOCKFILE_COMPARED" = 'false' ]; then
    [ -f "$LOCKFILE_CHANGED_FILE" ]
    return
  fi
  printf '%s\n' "$LOCKFILE_CHANGED_ALL" | grep -qxF -- "$LOCKFILE_CHANGED_FILE"
}

# name why the reminder shows where no comparison was possible
LOCKFILE_REASON='changed'
[ "$LOCKFILE_COMPARED" = 'true' ] || LOCKFILE_REASON='may have changed (no prior HEAD in the reflog to compare)'

if lockfile_changed file='package-lock.json'; then
  echo "📦 package-lock.json ${LOCKFILE_REASON}. Run 'npm install' to update your locally installed dependencies."
fi

if lockfile_changed file='pnpm-lock.yaml'; then
  echo "📦 pnpm-lock.yaml ${LOCKFILE_REASON}. Run 'pnpm install' to update your locally installed dependencies."
fi
