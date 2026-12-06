#!/bin/bash

# .what = block commit of files that embed a clock time (HH:MM, HH:MM:SS, a T-dash form, any zone)
#         in ANY staged file but .ts/.sh — prose included: readmes, docs, briefs, yields, dreams
# .why  = a timestamp in a tracked file is a privacy leak that ships to every clone and fork,
#         forever; it also churns every diff
# .how  = scan staged files (except .ts/.sh) for the pattern; halt with a
#         constraint error (exit 2) if any are found
#
# ⛔ NEVER ADD AN EXEMPTION TO THIS HOOK, but the two below: the .ts/.sh skip (code that computes
#    time, not data that records it) and the repo-local .eco/* skip (a data directory; see the
#    brief .agent/repo=.this/role=any/briefs/rule.forbid.timestamps-in-tracked-files.md).
#    a file that "needs" a timestamp removes it or masks it (e.g. `[timestamp]`, a fixed clock).
#    repo-local: this file differs from the declapract practice by design, so
#    check.timestamps.lock.sh must carry the blob id of THIS file, and a declapract upgrade must
#    restore the repo-local additions (each marked "repo-local" inline).

# fail fast on errors and unbound vars (safe here: every git read and scan is guarded by `||`,
# and all vars are assigned before use)
set -eu

# halt when a read or a scan faults; a fault never reads as a clean pass
# reads named args: what=<the step that failed> tool=<the tool that faulted> file=<the staged path, or none>
timestamps_malfunction() {
  TIMESTAMPS_MALFUNCTION_WHAT='a step'
  TIMESTAMPS_MALFUNCTION_TOOL='git'
  TIMESTAMPS_MALFUNCTION_FILE='none'
  for TIMESTAMPS_MALFUNCTION_ARG in "$@"; do
    case "$TIMESTAMPS_MALFUNCTION_ARG" in
      what=*) TIMESTAMPS_MALFUNCTION_WHAT="${TIMESTAMPS_MALFUNCTION_ARG#what=}" ;;
      tool=*) TIMESTAMPS_MALFUNCTION_TOOL="${TIMESTAMPS_MALFUNCTION_ARG#tool=}" ;;
      file=*) TIMESTAMPS_MALFUNCTION_FILE="${TIMESTAMPS_MALFUNCTION_ARG#file=}" ;;
    esac
  done
  printf '💥 MalfunctionError: check.timestamps could not %s\n' "$TIMESTAMPS_MALFUNCTION_WHAT" >&2
  if [ "$TIMESTAMPS_MALFUNCTION_FILE" != 'none' ]; then printf '   ├─ file: %s\n' "$TIMESTAMPS_MALFUNCTION_FILE" >&2; fi
  printf '   ├─ why: a failed read or scan halts the commit, never reads as clean\n' >&2
  # a git fault names itself in `git status`; a grep or sed fault prints its own words above
  if [ "$TIMESTAMPS_MALFUNCTION_TOOL" = 'git' ]; then printf '   └─ fix: repair git (git status names the fault), then commit again\n' >&2; fi
  if [ "$TIMESTAMPS_MALFUNCTION_TOOL" != 'git' ]; then printf '   └─ fix: repair %s (its own words print above), then commit again\n' "$TIMESTAMPS_MALFUNCTION_TOOL" >&2; fi
  exit 1
}

# the time-of-day forms, each a valid clock (hour 00-23, minute + second 00-59):
#   - colon clock, with or without seconds: 14:30, 14:30:00, T14:30Z, 14:30:00+05:00
#   - dash clock after a lead T, as in a filename-safe iso stamp: T14-30-00Z, T14-30Z
# a clock with no lead T needs a left edge with no digit or colon before the hour, so a
# `file.ts:12:34` line:col ref and a `5432:5432` port map do not match (a lead T, as in
# `2026-09-20T14:30`, marks a clock on its own); the right edge forbids a digit after,
# so a longer number never reads as a clock
#
# note: each pattern is one single-quoted literal on its own line, never composed from parts,
#       so src/.test/utils/getTimestampFound.integration.test.ts can read it straight off this
#       file and check its test copy is equal (repo-local; declapract main composes it from parts)
TIMESTAMP_PATTERN='(T([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?|T([01][0-9]|2[0-3])-[0-5][0-9](-[0-5][0-9])?|(^|[^0-9:])([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?)(Z|[+-][0-9][0-9]:?[0-9][0-9])?([^0-9]|$)'

# an iso-8601 DURATION is a fixed span, not an instant — a valid, stable value to assert on.
# a duration carries a lead `P` designator and a `T` with NO date part (PT12:30:00,
# P1DT02:15:30, P3Y6M4DT12:30:05), unlike a stamp (2026-08-08T14:30:00Z). strip durations
# before the timestamp scan, so a duration-only line falls through and a line with a real
# stamp still halts (the stamp survives the strip).
DURATION_PATTERN='P([0-9]+[YMWD])*T([0-9]+[HMS])*[0-9][0-9]:[0-9][0-9](:[0-9][0-9])?'

# collect staged files (added/copied/modified); skip deletions
# core.quotepath=off emits a non-ascii path raw, so `git show` below can read it
#   (repo-local; a quoted non-ascii path is a name git show cannot find, and a human cannot read)
# --no-renames lists a moved-and-edited file as added, so its new lines are scanned; T keeps a type change
staged=$(git -c core.quotepath=off diff --cached --no-renames --name-only --diff-filter=ACMT) || timestamps_malfunction what='list the staged files'

# scan each staged file for a raw timestamp
# note: the here-doc feeds the loop in the current shell (no pipe subshell),
#       so `exit 2` halts the commit directly and a clean pass falls through
while IFS= read -r file; do
  # skip empty lines
  [ -n "$file" ] || continue

  # skip exempt code files (.ts and .sh legitimately carry time logic)
  # note: .eco/* is the prioritizer's plaintext data store, not prose; its records carry
  #       createdAt/updatedAt by design (repo-local addition; declapract main lacks it)
  case "$file" in
    *.ts | *.sh) continue ;;
    .eco/*) continue ;;
  esac

  # read the staged blob; fail loud if git cannot read it
  # (git's own stderr flows straight to the terminal, never into the scanned content)
  # note: the class-qualified header names the file on its own line, with git's words above it
  #       (repo-local; declapract main prints a longer block through timestamps_malfunction)
  if ! content=$(git show ":$file"); then
    printf '💥 MalfunctionError: check.timestamps failed to read staged content for %s\n' "$file" >&2
    exit 1
  fi

  # strip iso durations first (sed is line-by-line, so line numbers are preserved): a
  # duration-only line loses its HH:MM:SS run and falls through; a line that also holds a
  # real stamp still matches (the stamp wins). sed runs alone, so its own status is read.
  # LC_ALL=C reads bytes, never characters: a binary file or a stray byte outside the locale
  # (bsd sed's "illegal byte sequence") never faults the scan; the pattern is ascii either way
  stripped=$(printf '%s\n' "$content" | LC_ALL=C sed -E "s/$DURATION_PATTERN//g") || timestamps_malfunction what='mask durations before the timestamp scan' tool='sed' file="$file"

  # scan for a raw timestamp. grep exits 0 on a match, 1 on none, 2 on a fault; only a fault halts
  # as a malfunction (sh has no portable pipefail, so the status is read from grep itself)
  TIMESTAMPS_GREP_STATUS=0
  matches=$(printf '%s\n' "$stripped" | LC_ALL=C grep -nIE "$TIMESTAMP_PATTERN") || TIMESTAMPS_GREP_STATUS=$?
  [ "$TIMESTAMPS_GREP_STATUS" -le 1 ] || timestamps_malfunction what='scan for timestamps' tool='grep' file="$file"

  # halt if the staged content embeds a raw timestamp
  # note: both halt lines print to stderr and name every tracked file the scan covers; the first
  #       match prints raw as file:line:content, so a human sees the line to cut; the halt names
  #       the fix and the rule's brief (repo-local; declapract main prints the line number only)
  match=$(printf '%s\n' "$matches" | head -n 1)
  if [ -n "$match" ]; then
    printf '✋ ConstraintError: timestamps are forbidden in tracked files. mask them to prevent permadrift\n' >&2
    printf '   ├─ %s:%s\n' "$file" "$match" >&2
    printf '   ├─ fix: cut it to a datestamp (YYYY-MM-DD), or mask the time (THH:MM:SSZ); then stage again\n' >&2
    printf '   └─ why: .agent/repo=.this/role=any/briefs/rule.forbid.timestamps-in-tracked-files.md\n' >&2
    exit 2
  fi
done <<EOF
$staged
EOF
