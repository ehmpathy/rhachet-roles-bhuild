#!/bin/bash

# .what = remind to install when a checkout, merge, or rewrite changed a lockfile
# .why  = a stale node_modules after a lockfile change fails in odd ways, far from the cause
# .how  = read the files changed since the prior HEAD. a fresh clone has no prior HEAD in its
#         reflog, so every present lockfile may be new, and the reminder still shows. any other
#         git fault is named, never read as "no prior HEAD"
#
# ⛔ this file is sourced by post-checkout, post-merge, and post-rewrite. those hooks cannot halt
#    the act that ran them, so a fault here reports and ends the hook, no more

# fail fast on a fault or an unset var, as every peer hook does
set -eu

# report a git fault; a failed read never reads as "no prior HEAD"
# reads named args: what=<the read that failed> fix=<the command that names the fault>
lockfile_malfunction() {
  LOCKFILE_MALFUNCTION_WHAT='the files changed since the prior HEAD'
  LOCKFILE_MALFUNCTION_FIX='git status'
  for LOCKFILE_MALFUNCTION_ARG in "$@"; do
    case "$LOCKFILE_MALFUNCTION_ARG" in
      what=*) LOCKFILE_MALFUNCTION_WHAT="${LOCKFILE_MALFUNCTION_ARG#what=}" ;;
      fix=*) LOCKFILE_MALFUNCTION_FIX="${LOCKFILE_MALFUNCTION_ARG#fix=}" ;;
    esac
  done
  printf '💥 MalfunctionError: check.lockfile could not read %s\n' "$LOCKFILE_MALFUNCTION_WHAT" >&2
  printf '   ├─ why: a lockfile change may have gone unseen, so run an install to be sure\n' >&2
  printf '   └─ fix: repair git (%s names the fault)\n' "$LOCKFILE_MALFUNCTION_FIX" >&2
  exit 1
}

# a fresh clone has no prior HEAD: the one absence this hook tolerates. count the reflog's
# entries rather than probe `HEAD@{1}`: past the reflog's end, git exits 128 even with
# `--quiet`, the same code as a fault, so a probe cannot tell a fresh clone from a broken repo.
# a reflog read that fails is a fault, and is named
LOCKFILE_REFLOG=$(git reflog show --format='%H' HEAD --) || lockfile_malfunction what='the reflog of HEAD' fix='git reflog show HEAD'
LOCKFILE_REFLOG_COUNT=$(printf '%s\n' "$LOCKFILE_REFLOG" | grep -c .) || LOCKFILE_REFLOG_COUNT=0
LOCKFILE_COMPARED='true'
[ "$LOCKFILE_REFLOG_COUNT" -ge 2 ] || LOCKFILE_COMPARED='false'

# read the changed files where a prior HEAD exists; a fault here is git's, and is named
LOCKFILE_CHANGED_ALL=''
if [ "$LOCKFILE_COMPARED" = 'true' ]; then
  LOCKFILE_CHANGED_ALL=$(git diff --name-only 'HEAD@{1}' HEAD) || lockfile_malfunction fix="git diff --name-only 'HEAD@{1}' HEAD"
fi

# .what = whether the named lockfile changed, or may have where no comparison was possible
# reads named args: file=<the lockfile path> compared=<true|false> changed=<the changed paths, one per line>
lockfile_changed() {
  LOCKFILE_CHANGED_FILE=''
  LOCKFILE_CHANGED_COMPARED='true'
  LOCKFILE_CHANGED_PATHS=''
  for LOCKFILE_CHANGED_ARG in "$@"; do
    case "$LOCKFILE_CHANGED_ARG" in
      file=*) LOCKFILE_CHANGED_FILE="${LOCKFILE_CHANGED_ARG#file=}" ;;
      compared=*) LOCKFILE_CHANGED_COMPARED="${LOCKFILE_CHANGED_ARG#compared=}" ;;
      changed=*) LOCKFILE_CHANGED_PATHS="${LOCKFILE_CHANGED_ARG#changed=}" ;;
    esac
  done
  if [ "$LOCKFILE_CHANGED_COMPARED" = 'false' ]; then
    [ -f "$LOCKFILE_CHANGED_FILE" ]
    return
  fi
  printf '%s\n' "$LOCKFILE_CHANGED_PATHS" | grep -qx -- "$LOCKFILE_CHANGED_FILE"
}

# name why the reminder shows where no comparison was possible
LOCKFILE_REASON='changed'
[ "$LOCKFILE_COMPARED" = 'true' ] || LOCKFILE_REASON='may have changed (no prior HEAD in the reflog to compare)'

if lockfile_changed file='package-lock.json' compared="$LOCKFILE_COMPARED" changed="$LOCKFILE_CHANGED_ALL"; then
  echo "📦 package-lock.json ${LOCKFILE_REASON}. Run 'npm install' to update your locally installed dependencies."
fi

if lockfile_changed file='pnpm-lock.yaml' compared="$LOCKFILE_COMPARED" changed="$LOCKFILE_CHANGED_ALL"; then
  echo "📦 pnpm-lock.yaml ${LOCKFILE_REASON}. Run 'pnpm install' to update your locally installed dependencies."
fi
