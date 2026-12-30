#!/usr/bin/env bash
######################################################################
# .what = declare and read the bound on live brains a directive may
#         spend on this grove — set, get
#
# .why  = a grove runs ~40 live brains, and each one costs memory, file
#         descriptors, and a share of the weekly cap. a director allocates
#         that spend to its directive; the grove's stow sweep enforces it.
#         this skill is the declaration half: the director never reaches
#         into a crew, it only says how many brains a directive may run.
#
# usage:
#   rhx directive.budget set --directive <slug> --crews <n>
#   rhx directive.budget set --org <org> --crews <n>
#   rhx directive.budget get --directive <slug> [--org <org>]
#   rhx directive.budget get --org <org>
#   rhx directive.budget get                      # every declared bound
#   rhx directive.budget get --output json        # for composition
#   rhx directive.budget --help
#
# .the bound
#   --crews <n>      the most live brains (claude processes) a directive's
#                    crews may run on this grove. the key keeps the word
#                    `crews`; what it bounds is brains, since one crew may
#                    run several
#   --org <org>      on set: the bound for that org's crews that name no
#                    directive. on get beside --directive: the org a
#                    directive falls to when it declares no bound
#
# .the fall
#   a directive with no declared bound is never unbounded: its crews bill
#   their org's directiveless bound. `get` names the fall and the command
#   that declares one.
#
# .room left
#   `tokes` is a peer budget the json read leaves room for (null). it is
#   not metered, and no flag sets it.
#
# guarantee:
#   - set is idempotent: the same value reports `unchanged` and writes naught
#   - each bound is one file under ${DIRECTIVEWORK_DIR:-~/.directivework}/budgets/,
#     written whole via a temp file under one lock; no timestamp is written
#   - reads only this grove's records; touches no crew, tree, or process
#   - exit 0 = done · exit 1 = malfunction (a bound file unreadable or unwritable)
#     · exit 2 = constraint (the caller fixes the input)
######################################################################
set -uo pipefail

DIRECTIVEWORK_DIR="${DIRECTIVEWORK_DIR:-$HOME/.directivework}"
DIR_BUDGETS="$DIRECTIVEWORK_DIR/budgets"

# .what = print a constraint, with its fix, and exit 2
__db_refuse() {
  local what="$1"
  local fix="$2"
  {
    echo "✋ ConstraintError: $what"
    echo "   └─ fix: $fix"
  } >&2
  exit 2
}

# .what = the help text is this file's own header, between its fences
for arg in "$@"; do
  if [[ "$arg" == "--help" || "$arg" == "-h" ]]; then
    awk '/^#####+$/ { seen++; next } seen == 1' "$0" | sed 's/^# \{0,1\}//'
    exit 0
  fi
done

VERB=""
DIRECTIVE=""
ORG=""
CREWS=""
OUTPUT="treestruct"

while [[ $# -gt 0 ]]; do
  case "$1" in
    # rhachet passes these to every skill; ignore them
    --skill | --repo | --role)
      shift 2
      ;;
    set | get)
      [[ -n "$VERB" ]] && __db_refuse "two verbs given: $VERB and $1" "name one verb: set or get"
      VERB="$1"
      shift
      ;;
    --directive)
      DIRECTIVE="${2:-}"
      shift 2
      ;;
    --org)
      ORG="${2:-}"
      shift 2
      ;;
    --crews)
      CREWS="${2:-}"
      shift 2
      ;;
    --output)
      OUTPUT="${2:-}"
      shift 2
      ;;
    *)
      __db_refuse "unknown argument: $1" "see the flags with: rhx directive.budget --help"
      ;;
  esac
done

# validate the input, before any read or write
[[ -z "$VERB" ]] && __db_refuse "no verb given" "rhx directive.budget get, or rhx directive.budget set --directive <slug> --crews <n>"
[[ "$OUTPUT" != "treestruct" && "$OUTPUT" != "json" ]] &&
  __db_refuse "--output must be treestruct or json, got '$OUTPUT'" "pass --output json, or omit it"
RE_SLUG='^[a-z0-9][a-z0-9.-]*$'
[[ -n "$DIRECTIVE" && ! "$DIRECTIVE" =~ $RE_SLUG ]] &&
  __db_refuse "--directive '$DIRECTIVE' is not a slug" "use lowercase letters, digits, dots, and dashes (e.g. book-a-lesson)"
[[ -n "$ORG" && ! "$ORG" =~ $RE_SLUG ]] &&
  __db_refuse "--org '$ORG' is not a slug" "use lowercase letters, digits, dots, and dashes (e.g. sandpine)"

# .what = the file of one bound; the target is its name
__db_path_of() {
  local kind="$1"
  local slug="$2"
  echo "$DIR_BUDGETS/$kind=$slug.json"
}

# .what = the declared crews of one target, or empty when none is declared
__db_crews_of() {
  local path
  path="$(__db_path_of "$1" "$2")"
  [[ -f "$path" ]] || return 0
  # a bound file jq cannot read is a fault, never "no bound declared"
  # (the parser's own stderr stays out: the named error below is the one a reader meets)
  jq -r '.crews // empty' "$path" 2>/dev/null || {
    echo "💥 MalfunctionError: the bound file is unreadable: $path" >&2
    echo "   └─ fix: declare it afresh: rhx directive.budget set --$1 $2 --crews <n>" >&2
    return 1
  }
}

# .what = every declared bound, as a json array sorted by target
__db_bounds_of() {
  [[ -d "$DIR_BUDGETS" ]] || { echo "[]"; return 0; }
  local bounds
  bounds="$(find "$DIR_BUDGETS" -maxdepth 1 -name '*.json' -print0 |
    xargs -0 -r jq -s 'sort_by(.target) | [.[] | { target, crews, tokes: null }]' 2>/dev/null)" || {
    echo "💥 MalfunctionError: a bound file under $DIR_BUDGETS is unreadable" >&2
    echo "   └─ fix: find it with: jq . on each file there, then declare it afresh with set" >&2
    return 1
  }
  echo "${bounds:-[]}"
}

# .what = the treestruct body of the bounds, one branch per bound
__db_render_bounds() {
  jq -r 'length as $n | to_entries[] | "\(if .key == ($n - 1) then "└─" else "├─" end) \(.value.target) · crews \(.value.crews)"' <<<"$1" |
    sed 's/^/      /'
}

######################################################################
# set
######################################################################
if [[ "$VERB" == "set" ]]; then
  [[ -n "$DIRECTIVE" && -n "$ORG" ]] &&
    __db_refuse "set takes --directive or --org, not both" "set each bound in its own call"
  [[ -z "$DIRECTIVE" && -z "$ORG" ]] &&
    __db_refuse "set needs a target" "pass --directive <slug>, or --org <org> for the directiveless bound"
  [[ -z "$CREWS" ]] &&
    __db_refuse "set needs --crews" "pass --crews <n>, the most live brains the target may run"
  [[ ! "$CREWS" =~ ^(0|[1-9][0-9]*)$ ]] &&
    __db_refuse "--crews must be a whole number, got '$CREWS'" "pass --crews <n>, e.g. --crews 4"

  KIND="directive"
  SLUG="$DIRECTIVE"
  if [[ -n "$ORG" ]]; then
    KIND="org"
    SLUG="$ORG"
  fi
  PATH_BOUND="$(__db_path_of "$KIND" "$SLUG")"

  # open the lock file, then take the lock; a fault of either is a malfunction, never a skip
  if ! mkdir -p "$DIR_BUDGETS" || ! exec 9>"$DIR_BUDGETS/.lock"; then
    echo "💥 MalfunctionError: the records dir is not writable: $DIR_BUDGETS" >&2
    echo "   └─ fix: check that it exists and is writable by this user" >&2
    exit 1
  fi
  if ! flock 9; then
    echo "💥 MalfunctionError: the lock of $DIR_BUDGETS could not be taken" >&2
    echo "   └─ fix: check that flock is installed and the dir is on a local disk" >&2
    exit 1
  fi
  WAS="$(__db_crews_of "$KIND" "$SLUG")" || exit 1
  CHANGED="true"
  if [[ "$WAS" == "$CREWS" ]]; then
    CHANGED="false"
  fi
  if [[ "$CHANGED" == "true" ]]; then
    if ! jq -n --arg target "$KIND:$SLUG" --argjson crews "$CREWS" \
      '{ target: $target, crews: $crews }' >"$PATH_BOUND.tmp" ||
      ! mv "$PATH_BOUND.tmp" "$PATH_BOUND"; then
      echo "💥 MalfunctionError: the bound did not land: $PATH_BOUND" >&2
      echo "   └─ fix: retry the set; check the disk and the mode of $DIR_BUDGETS" >&2
      exit 1
    fi
  fi

  if [[ "$OUTPUT" == "json" ]]; then
    jq -n --arg target "$KIND:$SLUG" --argjson crews "$CREWS" \
      --arg was "$WAS" --argjson changed "$CHANGED" \
      '{ target: $target, crews: $crews, was: (if $was == "" then null else ($was | tonumber) end), changed: $changed, tokes: null }'
    exit 0
  fi

  echo "🦫 dam set"
  echo ""
  echo "🔱 directive.budget set --$KIND $SLUG --crews $CREWS"
  if [[ "$CHANGED" == "false" ]]; then
    echo "   └─ crews: $CREWS · unchanged"
    exit 0
  fi
  echo "   ├─ was: ${WAS:-not declared}"
  echo "   └─ now: crews $CREWS · the sweep bills it from its next tick"
  exit 0
fi

######################################################################
# get
######################################################################
[[ -n "$CREWS" ]] && __db_refuse "--crews is for set, not get" "drop --crews, or use set"

# one directive: its bound, or the fall to its org
if [[ -n "$DIRECTIVE" ]]; then
  CREWS_DIRECTIVE="$(__db_crews_of directive "$DIRECTIVE")" || exit 1
  CREWS_ORG=""
  if [[ -n "$ORG" ]]; then
    CREWS_ORG="$(__db_crews_of org "$ORG")" || exit 1
  fi

  if [[ "$OUTPUT" == "json" ]]; then
    jq -n --arg directive "$DIRECTIVE" --arg crews "$CREWS_DIRECTIVE" \
      --arg org "$ORG" --arg orgCrews "$CREWS_ORG" \
      '{
        target: ("directive:" + $directive),
        crews: (if $crews == "" then null else ($crews | tonumber) end),
        tokes: null,
        fallsTo: (if $crews != "" or $org == "" then null
                  else { target: ("org:" + $org), crews: (if $orgCrews == "" then null else ($orgCrews | tonumber) end) } end)
      }'
    exit 0
  fi

  echo "🦫 here's the lodge"
  echo ""
  echo "🔱 directive.budget get --directive $DIRECTIVE${ORG:+ --org $ORG}"
  if [[ -n "$CREWS_DIRECTIVE" ]]; then
    echo "   ├─ crews: $CREWS_DIRECTIVE"
    echo "   └─ tokes: not declared, since tokes is a peer budget not metered yet"
    exit 0
  fi
  echo "   ├─ crews: not declared"
  if [[ -z "$ORG" ]]; then
    echo "   ├─ falls to: its org's directiveless bound"
    echo "   │  └─ see it with: rhx directive.budget get --directive $DIRECTIVE --org <org>"
  fi
  if [[ -n "$ORG" ]]; then
    echo "   ├─ falls to: org:$ORG · directiveless · ${CREWS_ORG:-not declared}"
  fi
  echo "   └─ declare with: rhx directive.budget set --directive $DIRECTIVE --crews <n>"
  exit 0
fi

# one org: its directiveless bound
if [[ -n "$ORG" ]]; then
  CREWS_ORG="$(__db_crews_of org "$ORG")" || exit 1
  if [[ "$OUTPUT" == "json" ]]; then
    jq -n --arg org "$ORG" --arg crews "$CREWS_ORG" \
      '{ target: ("org:" + $org), crews: (if $crews == "" then null else ($crews | tonumber) end), tokes: null }'
    exit 0
  fi
  echo "🦫 here's the lodge"
  echo ""
  echo "🔱 directive.budget get --org $ORG"
  if [[ -n "$CREWS_ORG" ]]; then
    echo "   └─ crews: $CREWS_ORG · directiveless"
    exit 0
  fi
  echo "   ├─ crews: not declared"
  echo "   └─ declare with: rhx directive.budget set --org $ORG --crews <n>"
  exit 0
fi

# every declared bound, sorted by target
BOUNDS_JSON="$(__db_bounds_of)" || exit 1

if [[ "$OUTPUT" == "json" ]]; then
  jq -n --argjson bounds "$BOUNDS_JSON" '{ bounds: $bounds }'
  exit 0
fi

echo "🦫 here's the lodge"
echo ""
echo "🔱 directive.budget get"
QUANT="$(jq 'length' <<<"$BOUNDS_JSON")"
if [[ "$QUANT" == "0" ]]; then
  echo "   ├─ bounds: none declared on this grove"
  echo "   └─ declare with: rhx directive.budget set --directive <slug> --crews <n>"
  exit 0
fi
echo "   └─ bounds: $QUANT"
__db_render_bounds "$BOUNDS_JSON"
exit 0
