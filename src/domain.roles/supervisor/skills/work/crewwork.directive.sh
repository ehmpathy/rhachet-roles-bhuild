#!/usr/bin/env bash
######################################################################
# crewwork.directive — which budget a crew bills: its directive, or its org
#
# 🔴 .a part of crewwork.sh — sourced, never executed, and only by crewwork.sh.
#     a caller sources crewwork.sh, which loads every part. see
#     __crew_load_parts there for why the lib is cut into parts at all.
#
# .has = __crew_directive_{get,set,label,slug_ok} · crew.directive
#
# .the record = <grove>:~/.crewwork/directives/<tree>.json, keyed by the
#        CANONICAL tree name: { tree, org, directive } (directive null = the
#        crew bills its org's directiveless bound).
#
# 🔴 .why on the grove, never in the ledger beside this caller
#   the ledger lives on the machine that sprouted the crew. the stow sweep runs
#   on the grove, under the grove's own timer, so a key it must read each tick
#   has to sit on the grove. a local crew's grove is the one it runs on, so the one path
#   serves both reaches.
#
# .no timestamp = the record names a fact (which budget), never when it was set
######################################################################

# .what = is this a directive or org slug the budget skill accepts?
# .why  = the record is read back by `directive.budget`, which refuses any
#         other shape; a key it cannot look up bills naught and stows naught
__crew_directive_slug_ok() {
  [[ "$1" =~ ^[a-z0-9][a-z0-9.-]*$ ]]
}

# .what = the directive record of one tree, as compact json ('' = no record)
# in:  $1 = tree (either form)   $2 = ssh host of the grove ('' = this grove)
# exit: 0 read (or no record) · 255 the grove is unreachable · other = the read faulted
#       (a corrupt record is a fault, never "no record")
__crew_directive_get() {
  local canon host cmd code=0 out
  canon="$(__crew_canon_name "$1")"
  host="${2:-}"
  # an absent file is no record (exit 0); a file that jq cannot parse faults
  # shellcheck disable=SC2016 # expanded on the grove, never here
  cmd='f="${CREWWORK_DIR:-$HOME/.crewwork}/directives/$1.json"; [ -f "$f" ] || exit 0; jq -c . "$f" 2>/dev/null'
  if [[ -z "$host" ]]; then
    bash -c "$cmd" _ "$canon"
    return $?
  fi
  out="$(ssh -n -o ConnectTimeout=8 "$host" "bash -c $(printf '%q' "$cmd") _ $(printf '%q' "$canon")")" || code=$?
  [[ $code -eq 0 ]] || return "$code"
  printf '%s' "$out"
}

# .what = write the directive record of one tree, on the grove the tree is on
# in:  $1 = tree   $2 = ssh host of the grove ('' = this grove)   $3 = org   $4 = directive ('' = none)
# out: the record it replaced, as compact json ('' = there was none)
#
# .lock = the read of the prior record AND the write sit inside one flock, so
#         two writers for one tree cannot interleave into invalid json
__crew_directive_set() {
  local canon host org directive cmd code=0
  canon="$(__crew_canon_name "$1")"
  host="${2:-}"
  org="$3"
  directive="${4:-}"
  # shellcheck disable=SC2016 # expanded on the grove, never here
  cmd='set -euo pipefail
dir="${CREWWORK_DIR:-$HOME/.crewwork}/directives"
mkdir -p "$dir"
f="$dir/$1.json"
{
  flock 9
  [ -f "$f" ] && jq -c . "$f" || true
  jq -n --arg tree "$1" --arg org "$2" --arg directive "$3" \
    "{ tree: \$tree, org: \$org, directive: (if \$directive == \"\" then null else \$directive end) }" >"$f.tmp"
  mv "$f.tmp" "$f"
} 9>"$dir/.$1.lock"'
  if [[ -z "$host" ]]; then
    bash -c "$cmd" _ "$canon" "$org" "$directive"
    return $?
  fi
  ssh -n -o ConnectTimeout=8 "$host" \
    "bash -c $(printf '%q' "$cmd") _ $(printf '%q' "$canon") $(printf '%q' "$org") $(printf '%q' "$directive")" || code=$?
  return "$code"
}

# .what = the budget label a record bills: `directive:<slug>` or `org:<org> · directiveless`
__crew_directive_label() {
  local record="$1"
  [[ -n "$record" ]] || { printf 'none recorded'; return 0; }
  jq -r 'if .directive then "directive:" + .directive else "org:" + .org + " · directiveless" end' <<<"$record"
}

# .what = the org of a repo ref: `sandpine/svc-lessons` -> `sandpine`
__crew_org_of_repo() {
  printf '%s' "${1%%/*}"
}

# .what = the `budget:` branch of a sprout render
# in:  $1 = the directive named by --why ('' = none)   $2 = the org the crew falls to
__crew_directive_budget_lines() {
  if [[ -n "$1" ]]; then
    echo "   ├─ budget: directive:$1"
    return 0
  fi
  echo "   ├─ budget: org:$2 · directiveless"
  echo "   │  └─ to bill a directive instead, sprout with --why <directive>"
}

# .what = the org a directive record falls to ('' = the record names none)
__crew_directive_org_of() {
  jq -r '.org // empty' <<<"$1"
}

# .what = name the grove in a render, only where a grove is named
# .why  = a crew on this very machine has no grove to name; a bare 'local' would
#         read as an address, and a render must never print one
__crew_directive_grove_line() {
  [[ "$1" == "local" ]] && return 0
  echo "   ├─ grove: $1"
}

######################################################################
# crew.directive — read or move the budget a crew bills
#
# usage:
#   crew.directive get --tree <tree> [--grove <grove>]
#   crew.directive set --tree <tree> --directive <slug|none> [--org <org>] [--grove <grove>]
#
# .the move is cheap on purpose: a crew's cost moves with it. the sweep reads
#   the record per tick, so a crew moved now bills its new target from the next
#   tick, and no history of cost per directive is kept.
######################################################################
crew.directive() {
  local verb="" tree="" directive="" org="" grove="" host was now
  # the verb is positional, read wherever it sits, so an unknown flag ahead of
  # it is named as unknown rather than reported as an absent verb
  while [[ $# -gt 0 ]]; do
    case "$1" in
      get | set) verb="$1"; shift ;;
      --tree) tree="${2:-}"; shift 2 ;;
      --directive) directive="${2:-}"; shift 2 ;;
      --org) org="${2:-}"; shift 2 ;;
      --grove) grove="${2:-}"; shift 2 ;;
      *)
        echo "✋ ConstraintError: git.crew.directive: unknown argument '$1'" >&2
        echo "   └─ fix: see the flags with: rhx git.crew.directive --help" >&2
        return 2
        ;;
    esac
  done

  case "$verb" in
    get | set) ;;
    *)
      echo "✋ ConstraintError: git.crew.directive: a verb is owed — get or set" >&2
      echo "   └─ fix: rhx git.crew.directive set --tree <tree> --directive <slug|none>" >&2
      return 2
      ;;
  esac
  if [[ -z "$tree" ]]; then
    echo "✋ ConstraintError: git.crew.directive: --tree is owed" >&2
    echo "   └─ fix: rhx git.crew.directive $verb --tree <tree> ..." >&2
    return 2
  fi
  if [[ "$verb" == "set" && -z "$directive" ]]; then
    echo "✋ ConstraintError: git.crew.directive set: --directive is owed" >&2
    echo "   └─ fix: --directive <slug> to bill a directive, or --directive none to bill the org" >&2
    return 2
  fi
  if [[ "$verb" == "set" && "$directive" != "none" ]] && ! __crew_directive_slug_ok "$directive"; then
    echo "✋ ConstraintError: git.crew.directive set: --directive '$directive' is not a slug" >&2
    echo "   └─ fix: lowercase letters, digits, dots, and dashes (e.g. book-a-lesson), or none" >&2
    return 2
  fi
  if [[ -n "$org" ]] && ! __crew_directive_slug_ok "$org"; then
    echo "✋ ConstraintError: git.crew.directive: --org '$org' is not a slug" >&2
    echo "   └─ fix: lowercase letters, digits, dots, and dashes (e.g. sandpine)" >&2
    return 2
  fi

  # the grove: the flag, else the ledger's record, else this grove
  [[ -n "$grove" ]] || grove="$(__crew_ledger_grove_of "$tree")"
  [[ -n "$grove" ]] || grove="local"
  host="$(__crew_grove_host "$grove")" || return 2

  # the place a message names: a named grove, or "this grove" for the local one,
  # since `local` names a different grove on each machine
  at="'$grove'"
  [[ "$grove" == "local" ]] && at="this grove"

  was="$(__crew_directive_get "$tree" "$host")" || {
    echo "💥 MalfunctionError: git.crew.directive: the record of '$tree' could not be read on $at" >&2
    echo "   ├─ fix: check the tailnet (tailscale status lists the peers), then retry" >&2
    echo "   └─ or: a corrupt record file at ~/.crewwork/directives/ on the grove; repair it by hand" >&2
    return 1
  }

  if [[ "$verb" == "get" ]]; then
    echo "🦫 here's the lodge"
    echo ""
    echo "🥽 git.crew.directive get --tree $(__crew_canon_name "$tree")"
    __crew_directive_grove_line "$grove"
    echo "   └─ bills: $(__crew_directive_label "$was")"
    return 0
  fi

  # the org: the flag, else the record's; a record with no org has naught to fall to
  if [[ -z "$org" && -n "$was" ]]; then
    org="$(__crew_directive_org_of "$was")"
  fi
  if [[ -z "$org" ]]; then
    echo "✋ ConstraintError: git.crew.directive set: no org is recorded for '$tree'" >&2
    echo "   ├─ why: the crew was sprouted before directives were recorded, so its org is unknown on the grove" >&2
    echo "   └─ fix: name it once: --org <org>" >&2
    return 2
  fi

  [[ "$directive" == "none" ]] && directive=""
  __crew_directive_set "$tree" "$host" "$org" "$directive" >/dev/null || {
    echo "💥 MalfunctionError: git.crew.directive: the record did not land on $at" >&2
    echo "   └─ fix: retry; if it fails again, check the tailnet (tailscale status, then tailscale ping $grove)" >&2
    return 1
  }
  now="$(__crew_directive_get "$tree" "$host")" || {
    echo "💥 MalfunctionError: git.crew.directive: the record was written but could not be read back on $at" >&2
    echo "   └─ fix: read it: rhx git.crew.directive get --tree $tree" >&2
    return 1
  }

  echo "🦫 dam set"
  echo ""
  echo "🥽 git.crew.directive set --tree $(__crew_canon_name "$tree") --directive ${directive:-none}"
  __crew_directive_grove_line "$grove"
  echo "   ├─ was: $(__crew_directive_label "$was")"
  if [[ "$was" == "$now" ]]; then
    echo "   └─ now: $(__crew_directive_label "$now") · unchanged"
    return 0
  fi
  echo "   └─ now: $(__crew_directive_label "$now") · billed from the next stow tick"
}
