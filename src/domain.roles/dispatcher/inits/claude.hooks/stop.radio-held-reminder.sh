#!/usr/bin/env bash
######################################################################
# .what = the dispatcher's Stop reminder of queued radio records: the stock
#         `radio.task.queue get --when hook.onStop` line, at a fraction of its cost,
#         plus a 30 min bound that blocks the stop on a stale record this worktree can move
#
# .why  = the stock command loads the whole radioTaskQueue cli, whose requires pull the
#         drain and send path a `get` never calls; on a loaded box it timed the stop out
#         at its 10 s cut. most stops have no queued record at all, so most stops need no
#         node start
#
# .how  = 1. glob the record files of the cwd's worktree by builtins:
#            <cwd>/.behavior/.radio/record.*.json and <cwd>/.behavior/*/.radio/record.*.json,
#            dot-named route dirs included, as the dao reads them
#         2. none, or each reads a settled recordStatus (DELIVERED, REFUSED, DROPPED)
#            => exit 0, silent: the stock prints naught when no record is queued
#         3. a kept verdict newer than every input, and not past its stale-at second
#            => print it, by builtins, and exit with its code
#         4. else node, on the cold read module alone (dist/contract/cli/radioTaskHeldReminder.js),
#            and keep its stdout, stderr, exit, and stale-at when it exits 0 or 2
#
# guarantee:
#   - exit 0 = no record past the bound that this worktree can move; the stock line on stdout
#   - exit 2 = a record this worktree can move is past 30 min (age, owner, next acts on stderr),
#              or the package cannot be loaded (the fix on stderr)
#   - a record that awaits a human, with its ask on file, never blocks the stop
#   - reads local files only: no network, no send
#
# .seams = RADIO_HELD_REMINDER_CACHE=0      no kept verdict: each stop with a queued record starts node
#          RADIO_HELD_REMINDER_NOW=<epoch s> the clock, for the suite; read here and by the node read
######################################################################

# no -e: a failed read or write falls through to the node read, by design; an unset var is a defect
set -uo pipefail

HOOK_SELF="${BASH_SOURCE[0]}"
HOOK_DIR="${HOOK_SELF%/*}"
[[ "$HOOK_DIR" == "$HOOK_SELF" ]] && HOOK_DIR="."
# absolute, so node gets an absolute module path whatever the cwd
[[ "$HOOK_DIR" == /* ]] || HOOK_DIR="${PWD}/${HOOK_DIR#./}"
# the repo root, from this file's place: <repo>/.agent/repo=<repo>/role=dispatcher/inits/claude.hooks
ROOT="${HOOK_DIR%/.agent/repo=*/role=dispatcher/inits/claude.hooks}"
[[ "$ROOT" == "$HOOK_DIR" ]] && ROOT="${HOOK_DIR}/../../../../.."

# dotglob: a route dir may start with a dot, and the dao reads every dir under .behavior but .radio;
# `*/.radio` then also names .behavior/.radio/.radio, which never exists, so nullglob drops it
shopt -s nullglob dotglob
CWD="$PWD"
RECORDS=("$CWD"/.behavior/.radio/record.*.json "$CWD"/.behavior/*/.radio/record.*.json)
(( ${#RECORDS[@]} == 0 )) && exit 0

# step 2: may any record be queued? a file with no settled status (QUEUED, a hand edit, a bad file) goes to node
re_settled='"recordStatus"[[:space:]]*:[[:space:]]*"(DELIVERED|REFUSED|DROPPED)"'
queued=0
for f in "${RECORDS[@]}"; do
  txt=''
  { IFS= read -r -d '' txt < "$f"; } 2> /dev/null
  [[ "$txt" =~ $re_settled ]] || { queued=1; break; }
done
(( queued )) || exit 0

# the cold read module; absent dist is a loud constraint, never a silent pass
PKG="${ROOT}/node_modules/rhachet-roles-bhuild"
MOD="${PKG}/dist/contract/cli/radioTaskHeldReminder.js"
if [[ ! -f "$MOD" ]]; then
  printf '%s\n' \
    '✋ ConstraintError: the queued radio records were not read' \
    "   ├─ unloadable: ${MOD}" \
    "   └─ fix: install the repo's deps — pnpm install" >&2
  exit 2
fi

# step 3: the kept verdict, valid while no input is newer than its start marker and the clock is short of its stale-at
METER="${HOME:-}/.rhachet/storage/repo=bhuild/role=dispatcher/.meter"
key="${CWD//\//%}"
croot="${ROOT}/.agent/.cache/repo=bhuild/role=dispatcher" # the root genPhoneCacheDir self-ignores too
cdir="${croot}/hook=stop.radio-held-reminder/${key}" # a coordinate, as its skill=phone.* peers
at="${cdir}/at"
out="${cdir}/out"
err="${cdir}/err"
meta="${cdir}/meta" # "<exit> <stale-at epoch s, 0 = never>"
if [[ "${RADIO_HELD_REMINDER_CACHE:-1}" != 0 && -f "$at" && -f "$out" && -f "$err" && -f "$meta" ]]; then
  fresh=1
  m_rc=1
  m_stale=0
  { read -r m_rc m_stale < "$meta"; } 2> /dev/null
  [[ "$m_rc" =~ ^[02]$ && "$m_stale" =~ ^[0-9]+$ ]] || fresh=0
  if (( fresh && m_stale > 0 )); then
    now="${RADIO_HELD_REMINDER_NOW:-}"
    [[ "$now" =~ ^[0-9]+$ ]] || printf -v now '%(%s)T' -1
    (( now >= m_stale )) && fresh=0
  fi
  (( fresh )) && for p in "${RECORDS[@]}" "$CWD"/.behavior "$CWD"/.behavior/.radio "$CWD"/.behavior/*/.radio \
    "$CWD"/.behavior/.radio/.held "$CWD"/.behavior/*/.radio/.held "$CWD"/.behavior/.radio/.held/*.json \
    "$CWD"/.behavior/*/.radio/.held/*.json "$CWD"/.meter "$CWD"/.meter/radio.uses.jsonc "$METER" \
    "$METER"/radio.uses.global.jsonc "$METER"/radio.uses.org.jsonc "$PKG"/package.json "$MOD" "$HOOK_SELF"; do
    [[ -e "$p" && "$p" -nt "$at" ]] && { fresh=0; break; }
  done
  if (( fresh )); then
    txt=''
    { IFS= read -r -d '' txt < "$out"; } 2> /dev/null
    printf '%s' "$txt"
    etxt=''
    { IFS= read -r -d '' etxt < "$err"; } 2> /dev/null
    [[ -n "$etxt" ]] && printf '%s' "$etxt" >&2
    exit "$m_rc"
  fi
fi

# step 4: the cold read; its stdout, stderr, exit, and stale-at kept on a clean read (exit 0, or 2: the stop blocked)
mkdir -p "$cdir" 2> /dev/null
# findsert the root's self-ignore, so git never sees a kept verdict (its meta names an epoch second);
# noclobber makes the create exclusive, so an extant ignore is kept as found
[[ -e "${croot}/.gitignore" ]] || ( set -C; printf '*\n' > "${croot}/.gitignore" ) 2> /dev/null
mark="${at}.tmp.$$"
{ : > "$mark"; } 2> /dev/null # the group, so a failed redirect's own error is silenced too
etmp="${err}.tmp.$$"
stmp="${meta}.stale.tmp.$$"
# capture stderr to keep it; where the cache dir refuses the capture file, node inherits the hook's
# stderr, so a cache fault can never stop the read itself
if { : > "$etmp"; } 2> /dev/null; then
  txt="$(node "$MOD" "$stmp" 2> "$etmp")"
  rc=$?
else
  txt="$(node "$MOD" "$stmp")"
  rc=$?
fi
[[ -n "$txt" ]] && txt+=$'\n'
printf '%s' "$txt"
etxt=''
{ IFS= read -r -d '' etxt < "$etmp"; } 2> /dev/null
[[ -n "$etxt" ]] && printf '%s' "$etxt" >&2
stale=''
[[ -f "$stmp" ]] && { read -r stale < "$stmp"; } 2> /dev/null
# a stale-at that is not one clean integer was torn by a write fault: keep no verdict, never one that never goes stale
if (( rc == 0 || rc == 2 )) && [[ -f "$mark" && "$stale" =~ ^[0-9]+$ ]]; then
  { printf '%s' "$txt" > "${out}.tmp.$$" && mv -f "${out}.tmp.$$" "$out" \
    && mv -f "$etmp" "$err" \
    && printf '%s %s\n' "$rc" "$stale" > "${meta}.tmp.$$" && mv -f "${meta}.tmp.$$" "$meta" \
    && mv -f "$mark" "$at"; } 2> /dev/null
fi
rm -f "$mark" "${out}.tmp.$$" "$etmp" "$stmp" "${meta}.tmp.$$" 2> /dev/null
exit "$rc"
