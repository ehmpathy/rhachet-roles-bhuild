#!/usr/bin/env bash
######################################################################
# crewwork.stow — set aside the brains a directive's budget cannot carry
#
# 🔴 .a part of crewwork.sh — sourced, never executed, and only by crewwork.sh.
#
# .has = __stow_walk · __stow_facts · crew.stow
#
# .runs on the grove, never across ssh: the timer of each grove runs it, and a
#   human on a grove runs it by hand. every brain it weighs is a process on
#   THIS grove, so the walk, the session files, and the duct records are local.
#
# .the facts it gathers, the choice it hands to stowwork.mjs (pure):
#   - the walk: every process whose comm is exactly `claude.exe`, zombies skipped
#   - the session file of each, cross-checked BOTH ways against the walk
#   - the directive record of each seat's tree (grove-side), else no target
#   - the bound of each target, from `directive.budget get --output json`
#   - the shields of each tree, from `eco.priority get --flags ... --output json`
#
# .seams (tests only) = STOW_PROC_DIR (/proc) · STOW_HOME (~) · STOW_BUDGET_CMD ·
#   STOW_SHIELDS_CMD · STOW_SHIELDS_AGE_CMD · STOW_SHIELDS_MAX_AGE_SEC · STOW_SIGNAL_CMD (kill) ·
#   STOW_NOW (epoch seconds)
######################################################################

STOW_STALE_SEC="${STOW_STALE_SEC:-259200}" # 3 days idle stows with no pressure
STOW_TERM_WAIT_SEC="${STOW_TERM_WAIT_SEC:-10}"

# .what = the procStart (stat field 22) of a pid, '' when it is gone or unreadable
__stow_proc_start() {
  local proc="${STOW_PROC_DIR:-/proc}" pid="$1"
  [[ -r "$proc/$pid/stat" ]] || return 0
  # the comm field may carry spaces and parens: cut at the LAST ')' first
  sed 's/.*) //' "$proc/$pid/stat" | awk '{ print $20 }'
}

# .what = the stat status letter of a pid ('Z' = zombie)
__stow_proc_status() {
  local proc="${STOW_PROC_DIR:-/proc}" pid="$1"
  sed 's/.*) //' "$proc/$pid/stat" | awk '{ print $1 }'
}

# .what = CLAUDE_CONFIG_DIR named in a pid's environ, '' when it names none or is unreadable
__stow_environ_config_dir() {
  local proc="${STOW_PROC_DIR:-/proc}" pid="$1"
  [[ -r "$proc/$pid/environ" ]] || return 0
  tr '\0' '\n' <"$proc/$pid/environ" | awk -F= '$1 == "CLAUDE_CONFIG_DIR" { sub(/^[^=]*=/, ""); print; exit }'
}

# .what = CLAUDE_CONFIG_DIR of a pid, else the home default
__stow_config_dir() {
  local found
  found="$(__stow_environ_config_dir "$1")"
  printf '%s' "${found:-${STOW_HOME:-$HOME}/.claude}"
}

# .what = is a pid gone? absent from the process table, or a zombie that only awaits its reaper
__stow_pid_is_gone() {
  local proc="${STOW_PROC_DIR:-/proc}" pid="$1"
  [[ -d "$proc/$pid" ]] || return 0
  [[ "$(__stow_proc_status "$pid")" == "Z" ]]
}

# .what = the tmux session of a claude session file ('<tree>/<role>'), '' when it sits in no duct
__stow_session_of_file() {
  jq -r '(.tmux // "") | split(":")[0]' "$1"
}

# .what = the tree of a duct session name
__stow_tree_of_session() {
  printf '%s' "${1%%/*}"
}

# .what = the role of a duct session name
__stow_role_of_session() {
  printf '%s' "${1#*/}"
}

# .what = the seat kind of a role: foreman and reviewer keep their ducts, all else is a worker
# .note = the reviewer seats are `reviewer.take` and `reviewer.give`, which tmux names with `_`
__stow_seat_kind_of() {
  case "$1" in
    foreman) printf 'foreman' ;;
    reviewer | reviewer_*) printf 'reviewer' ;;
    *) printf 'worker' ;;
  esac
}

# .what = idle seconds of a session: the transcript's age, 0 where no transcript is found
# .why  = failure leans toward live: a brain whose age cannot be read is never read as cold
__stow_idle_sec_of() {
  local cfg="$1" sid="$2" now="$3" mtime idle
  mtime="$(find "$cfg/projects" -name "$sid.jsonl" -printf '%T@\n' 2>/dev/null | sort -n | tail -1)"
  mtime="${mtime%.*}"
  if [[ -z "$mtime" ]]; then
    printf '0'
    return 0
  fi
  idle=$((now - mtime))
  [[ $idle -lt 0 ]] && idle=0
  printf '%s' "$idle"
}

# .what = the shields of the priority that names a tree, as { eyes, fire, urgent }
__stow_shields_of_tree() {
  local shields="$1" tree="$2"
  jq -c --arg tree "$tree" '
    [ .priorities[] | select([.refTree | .. | strings] | any(. == $tree)) | .flags ] | first // {}
    | { eyes: (.eyes // false), fire: (.fire // false), urgent: (.urgent // false) }' <<<"$shields"
}

# .what = the age in seconds of the shield read: how long since this clone last synced the shield data
# .why  = the shields live in tracked text that a clone syncs by git. a clone that did not sync
#         for a day answers with a clean exit 0 and no sign of age, so an eyes flag set an hour ago
#         could be absent from what the sweep sees. the age is read from outside the tracked text
#         (the mtime of the clone's own FETCH_HEAD, which a fetch rewrites), so no clock value
#         enters a tracked file
# .how  = fetch once, best effort. a failed fetch leaves the old FETCH_HEAD, so the age grows and
#         the bound refuses. a clone whose shield data trails its upstream is stale however fresh
#         its fetch, so that answers as a stale read too
# .note = prints the age on stdout; exit 1 when the age cannot be known; exit 3 when the clone
#         trails its upstream
__stow_shields_age_sec() {
  if [[ -n "${STOW_SHIELDS_AGE_CMD:-}" ]]; then
    ${STOW_SHIELDS_AGE_CMD}
    return $?
  fi
  local root fetch_head mtime now
  root="$(git rev-parse --show-toplevel 2>/dev/null)" || return 1
  fetch_head="$(git -C "$root" rev-parse --path-format=absolute --git-path FETCH_HEAD 2>/dev/null)" || return 1
  timeout 30 git -C "$root" fetch --quiet >/dev/null 2>&1 || true
  [[ -f "$fetch_head" ]] || return 1
  if git -C "$root" rev-parse --verify --quiet '@{upstream}' >/dev/null 2>&1; then
    git -C "$root" diff --quiet HEAD '@{upstream}' -- .eco || return 3
  fi
  mtime="$(stat -c %Y "$fetch_head" 2>/dev/null)" || return 1
  now="${STOW_NOW:-$(date +%s)}"
  printf '%s' "$((now - mtime))"
}

# .what = the shield read is fresh, or the run stops, loud, with no brain stowed
# .why  = the invariant: a crew with eyes is never stowed, so a read too old to show the eyes flag
#         must stop the sweep, never pass as an empty shield list
__stow_shields_are_fresh() {
  local max="${STOW_SHIELDS_MAX_AGE_SEC:-1800}" age rc=0
  age="$(__stow_shields_age_sec)" || rc=$?
  if [[ $rc -eq 3 ]]; then
    echo "💥 MalfunctionError: git.crew.stow: the shield data of this clone trails its upstream, so the shields read is stale" >&2
    echo "   └─ fix: stowed no one; sync the clone (git pull) so the eyes flags are current, then retry" >&2
    return 1
  fi
  if [[ $rc -ne 0 || ! "$age" =~ ^[0-9]+$ ]]; then
    echo "💥 MalfunctionError: git.crew.stow: the age of the shields read cannot be known" >&2
    echo "   └─ fix: stowed no one; check that this clone is a git clone that can fetch, then retry" >&2
    return 1
  fi
  if [[ "$age" -gt "$max" ]]; then
    echo "💥 MalfunctionError: git.crew.stow: the shields read is ${age}s old, past its bound of ${max}s" >&2
    echo "   └─ fix: stowed no one, since an eyes flag set since then would be missed; fetch the clone (git fetch), then retry" >&2
    return 1
  fi
}

# .what = the one seat of a plan by tree and clone, or null
__stow_plan_seat_of() {
  jq -c --arg tree "$2" --arg who "$3" '
    [ .targets[] | (.keep[], .stow[]) | select(.tree == $tree and .clone == $who) ] | first // null' <<<"$1"
}

# .what = the plan narrowed to one named seat, under every shield
__stow_plan_narrow() {
  jq -c --arg tree "$2" --arg who "$3" '
    # a duct seat of a local crew goes only with the last other live seat of its crew, as in the sweep
    def lastof($all): . as $s | [ $all[] | select(.tree == $s.tree and .pid != $s.pid) ] | length == 0;
    { blocked: [], blockedWhy: [], targets: [ .targets[] | (.keep + .stow) as $all | {
        target, bound, live,
        keep: [ $all[] | select(.tree != $tree or .clone != $who or .shield != null
                  or ((.seat == "worker" or (.reach == "local" and lastof($all))) | not)) ],
        stow: [ $all[] | select(.tree == $tree and .clone == $who and .shield == null
                  and (.seat == "worker" or (.reach == "local" and lastof($all)))) | del(.shield) + { reason: "by hand" } ]
      } ] }' <<<"$1"
}

# .what = how many seats a plan stows
__stow_plan_count_stow() {
  jq '[.targets[].stow | length] | add // 0' <<<"$1"
}

# .what = how many targets a plan cannot return under their bound
__stow_plan_count_blocked() {
  jq '.blocked | length' <<<"$1"
}

# .what = does the pair --tree/--who come split? exactly one of them is named
__stow_args_unpaired() {
  [[ -n "$1" && -z "$2" ]] && return 0
  [[ -z "$1" && -n "$2" ]] && return 0
  return 1
}

# .what = list the walked pids, one per line: every `claude.exe` that is no zombie
__stow_walk() {
  local proc="${STOW_PROC_DIR:-/proc}" dir pid
  for dir in "$proc"/[0-9]*; do
    [[ -d "$dir" ]] || continue
    pid="${dir##*/}"
    [[ -r "$dir/comm" ]] || continue
    [[ "$(cat "$dir/comm")" == "claude.exe" ]] || continue
    [[ "$(__stow_proc_status "$pid")" == "Z" ]] && continue
    printf '%s\n' "$pid"
  done
}

# .what = the bound a directive record bills, set into the caller's `target` and `bound`
# .why  = one reader of the budget, so the sweep and a by-hand stow weigh a seat the same way
# .note = writes the caller's locals by dynamic scope; the caller declares both
__stow_bill_of_record() {
  local record="$1" org directive budget_json
  org="$(jq -r '.org' <<<"$record")"
  directive="$(jq -r '.directive // ""' <<<"$record")"
  if [[ -n "$directive" ]]; then
    budget_json="$(${STOW_BUDGET_CMD:-rhx directive.budget} get --directive "$directive" --org "$org" --output json)" || {
      echo "💥 MalfunctionError: git.crew.stow: the budget of '$directive' could not be read" >&2
      echo "   └─ fix: its bound was not weighed, so only the stale rule and the shields apply to it; retry: rhx directive.budget get --directive $directive --output json" >&2
      return 1
    }
    # a shape with no `crews` key is a change at the director side, never an unbounded target
    jq -e 'type == "object" and has("crews")' >/dev/null <<<"$budget_json" || {
      echo "💥 MalfunctionError: git.crew.stow: the budget of '$directive' has no crews key: $budget_json" >&2
      echo "   └─ fix: its bound was not weighed, so only the stale rule and the shields apply to it; read: rhx directive.budget get --directive $directive --output json" >&2
      return 1
    }
    target="directive:$directive"
    bound="$(jq -r '.crews // "null"' <<<"$budget_json")"
    # a directive with no bound bills the org, so the target is the org's
    if [[ "$bound" == "null" ]]; then
      target="org:$org"
      bound="$(jq -r '.fallsTo.crews // "null"' <<<"$budget_json")"
    fi
    return 0
  fi
  budget_json="$(${STOW_BUDGET_CMD:-rhx directive.budget} get --org "$org" --output json)" || {
    echo "💥 MalfunctionError: git.crew.stow: the budget of org '$org' could not be read" >&2
    echo "   └─ fix: its bound was not weighed, so only the stale rule and the shields apply to it; retry: rhx directive.budget get --org $org --output json" >&2
    return 1
  }
  jq -e 'type == "object" and has("crews")' >/dev/null <<<"$budget_json" || {
    echo "💥 MalfunctionError: git.crew.stow: the budget of org '$org' has no crews key: $budget_json" >&2
    echo "   └─ fix: its bound was not weighed, so only the stale rule and the shields apply to it; read: rhx directive.budget get --org $org --output json" >&2
    return 1
  }
  bound="$(jq -r '.crews // "null"' <<<"$budget_json")"
  target="org:$org"
}

# .what = gather the facts for the choice, as one json document on stdout
# .why  = any read that fails or disagrees stops the run (exit 1), since a
#         guess would under-count the brains and stow the wrong ones
__stow_facts() {
  local now pid cfg sfile start sstart session tree seat role sid idle busy canon reach
  local walked=() cfgs=() seats='[]' record target bound shields unreadable=() unreadable_json
  now="${STOW_NOW:-$(date +%s)}"

  while IFS= read -r pid; do
    [[ -n "$pid" ]] && walked+=("$pid")
  done < <(__stow_walk)

  # the shields of every tree, one read
  if ! shields="$(${STOW_SHIELDS_CMD:-rhx eco.priority get --flags eyes,fire,urgent --output json})"; then
    echo "💥 MalfunctionError: git.crew.stow: the shields could not be read" >&2
    echo "   └─ fix: stowed no one; make the read answer, then retry: rhx eco.priority get --flags eyes,fire,urgent --output json" >&2
    return 1
  fi
  jq -e '(.priorities | type) == "array"' >/dev/null <<<"${shields:-null}" || {
    echo "💥 MalfunctionError: git.crew.stow: the shields read has no priorities list" >&2
    echo "   └─ fix: stowed no one; check: rhx eco.priority get --flags eyes,fire,urgent --output json" >&2
    return 1
  }

  # a shield read that is old, or whose age cannot be known, never reads as "no shield": it stows no one
  __stow_shields_are_fresh || return 1

  for pid in "${walked[@]}"; do
    cfg="$(__stow_config_dir "$pid")"
    cfgs+=("$cfg")
    sfile="$cfg/sessions/$pid.json"
    # a brain that ended since the walk took its session file with it: it is no brain to weigh
    if __stow_pid_is_gone "$pid"; then
      continue
    fi
    if [[ ! -f "$sfile" ]]; then
      echo "💥 MalfunctionError: git.crew.stow: claude pid $pid has no session file at $sfile" >&2
      echo "   └─ fix: stowed no one, since the walk and the session files disagree; check that pid $pid is a claude with: ps -o pid,comm,args -p $pid, then retry" >&2
      return 1
    fi
    start="$(__stow_proc_start "$pid")"
    sstart="$(jq -r '.procStart // empty' "$sfile")"
    if [[ -z "$sstart" || "$start" != "$sstart" ]]; then
      echo "💥 MalfunctionError: git.crew.stow: session file of pid $pid does not match the process (procStart '$sstart' vs '$start')" >&2
      echo "   └─ fix: stowed no one; a recycled pid or an unknown shape needs a human read of $sfile" >&2
      return 1
    fi

    session="$(__stow_session_of_file "$sfile")"
    # a brain outside any duct belongs to no crew: it is no seat to weigh
    [[ "$session" == */* ]] || continue
    tree="$(__stow_tree_of_session "$session")"
    role="$(__stow_role_of_session "$session")"
    seat="$(__stow_seat_kind_of "$role")"

    sid="$(jq -r '.sessionId // ""' "$sfile")"
    busy=false
    [[ "$(jq -r '.status // ""' "$sfile")" == "busy" ]] && busy=true
    idle="$(__stow_idle_sec_of "$cfg" "$sid" "$now")"

    # the target: the grove-side directive record, else this seat is no budgeted seat
    canon="$(__crew_canon_name "$tree")"
    # a read that fails costs this crew its bound, never the run: the stale rule and the shields
    # still weigh it, and the crew is named as unreadable so the run exits 1 after it applied
    if ! record="$(__crew_directive_get "$tree" "")"; then
      echo "💥 MalfunctionError: git.crew.stow: the directive record of $canon could not be read" >&2
      echo "   └─ fix: its bound was not weighed; read it by hand: rhx git.crew.directive get --tree $canon" >&2
      record=""
      unreadable+=("$canon")
    fi
    # a crew with no record (booted before the budget, or by git.crew.boot) bills no bound,
    # so only the stale rule and the shields weigh it
    target="unrecorded"
    bound="null"
    if [[ -n "$record" ]] && ! __stow_bill_of_record "$record"; then
      target="unrecorded"
      bound="null"
      unreadable+=("$canon")
    fi

    reach=remote
    [[ -f "$CREWWORK_DIR/crews/$canon.json" ]] && reach=local

    seats="$(jq -c \
      --argjson pid "$pid" --arg tree "$canon" --arg clone "$(__crew_canon_name "$role")" --arg seat "$seat" \
      --arg reach "$reach" --arg target "$target" --argjson bound "$bound" \
      --argjson idle "$idle" --argjson busy "$busy" --arg sid "$sid" --arg session "$session" \
      --arg procStart "$start" --argjson shields "$(__stow_shields_of_tree "$shields" "$canon")" \
      '. + [{
         pid: $pid, tree: $tree, clone: $clone, seat: $seat, reach: $reach,
         target: $target, bound: $bound, idleSec: $idle, busy: $busy,
         sessionId: $sid, session: $session, procStart: $procStart,
         shields: $shields
       }]' <<<"$seats")"
  done

  # the other direction: a live session file the walk missed would be an unseen brain
  # its session dir is learned from ANY process that names one, since the walk is the thing in doubt
  local seen found_pid c envdir
  for envdir in "${STOW_PROC_DIR:-/proc}"/[0-9]*; do
    c="$(__stow_environ_config_dir "${envdir##*/}")"
    [[ -n "$c" ]] && cfgs+=("$c")
  done
  for c in $(printf '%s\n' "${cfgs[@]}" "${STOW_HOME:-$HOME}/.claude" | sort -u); do
    for sfile in "$c"/sessions/*.json; do
      [[ -f "$sfile" ]] || continue
      found_pid="$(jq -r '.pid // empty' "$sfile")"
      [[ -n "$found_pid" ]] || continue
      seen=false
      for pid in "${walked[@]}"; do [[ "$pid" == "$found_pid" ]] && seen=true; done
      [[ "$seen" == true ]] && continue
      start="$(__stow_proc_start "$found_pid")"
      sstart="$(jq -r '.procStart // empty' "$sfile")"
      if [[ -n "$start" && "$start" == "$sstart" ]]; then
        echo "💥 MalfunctionError: git.crew.stow: session file $sfile is live (pid $found_pid) but the walk did not see it" >&2
        echo "   └─ fix: stowed no one, since an unseen brain would be under-counted; read its name with: ps -o comm= -p $found_pid" >&2
        return 1
      fi
    done
  done

  unreadable_json="$(printf '%s\n' "${unreadable[@]}" | jq -R -s -c '[ split("\n")[] | select(. != "") ] | unique')"
  jq -n --argjson seats "$seats" --argjson stale "$STOW_STALE_SEC" --argjson unreadable "$unreadable_json" \
    '{ staleSec: $stale, seats: $seats, unreadable: $unreadable }'
}

######################################################################
# crew.stow — plan or apply the stow of this grove
#
# usage:
#   crew.stow [--mode plan|apply]
#   crew.stow --tree <tree> --who <role> [--mode plan|apply]   # by hand, one seat
######################################################################
crew.stow() {
  local mode=plan tree="" who="" facts plan_json canon seat_json shield
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --mode) mode="${2:-}"; shift 2 ;;
      --tree) tree="${2:-}"; shift 2 ;;
      --who) who="${2:-}"; shift 2 ;;
      *)
        echo "✋ ConstraintError: git.crew.stow: unknown argument '$1'" >&2
        echo "   └─ fix: see the flags with: rhx git.crew.stow --help" >&2
        return 2
        ;;
    esac
  done
  if [[ "$mode" != "plan" && "$mode" != "apply" ]]; then
    echo "✋ ConstraintError: git.crew.stow: --mode '$mode' is not plan or apply" >&2
    echo "   └─ fix: --mode plan to read, --mode apply to stow" >&2
    return 2
  fi
  if __stow_args_unpaired "$tree" "$who"; then
    echo "✋ ConstraintError: git.crew.stow: --tree and --who come as a pair" >&2
    echo "   └─ fix: rhx git.crew.stow --tree <tree> --who <role>" >&2
    return 2
  fi

  # one lock per grove: a tick that overlaps another skips, with exit 0
  if ! mkdir -p "${CREWWORK_DIR:?}" || ! exec 8>"$CREWWORK_DIR/.stow.lock"; then
    echo "💥 MalfunctionError: git.crew.stow: the grove's lock file could not be opened" >&2
    echo "   └─ fix: check that $CREWWORK_DIR is writable by this user, then retry" >&2
    return 1
  fi
  if ! flock -n 8; then
    echo "🦫 stow skipped"
    echo ""
    echo "🥽 git.crew.stow --mode $mode"
    echo "   └─ another stow or resume owns this grove's lock; no one was stowed this tick"
    return 0
  fi

  facts="$(__stow_facts)" || return 1
  plan_json="$(node "$(dirname "${BASH_SOURCE[0]}")/stowwork.mjs" <<<"$facts")" || {
    echo "💥 MalfunctionError: git.crew.stow: the choice could not be made" >&2
    return 1
  }

  # by hand: narrow the plan to the one seat, still under every shield
  if [[ -n "$tree" ]]; then
    canon="$(__crew_canon_name "$tree")"
    who="$(__crew_canon_name "$who")"

    # the named seat must be live, and no shield may cover it
    seat_json="$(__stow_plan_seat_of "$plan_json" "$canon" "$who")"
    if [[ "$seat_json" == "null" ]]; then
      echo "✋ ConstraintError: git.crew.stow: no weighed brain for $canon/$who on this grove" >&2
      echo "   ├─ why: the seat is not live here, or it sits in no duct, so the walk does not weigh it" >&2
      echo "   └─ fix: read the weighed brains with: rhx git.crew.stow --mode plan" >&2
      return 2
    fi
    # a remote crew's foreman and reviewer are kept by rule, never by a shield
    if [[ "$(jq -r '.seat' <<<"$seat_json")" != "worker" && "$(jq -r '.reach' <<<"$seat_json")" == "remote" ]]; then
      echo "✋ ConstraintError: git.crew.stow: $canon/$who is a $(jq -r '.seat' <<<"$seat_json") of a remote crew, which is never stowed" >&2
      echo "   └─ fix: stow a worker seat of it, or run the stow on the grove of its human" >&2
      return 2
    fi
    shield="$(jq -r '.shield // empty' <<<"$seat_json")"
    if [[ -n "$shield" ]]; then
      echo "✋ ConstraintError: git.crew.stow: $canon/$who has the shield '$shield', so it was not stowed" >&2
      echo "   └─ fix: ask your human to lift the eyes shield, then retry; the human runs: rhx eco.priority set --slug <slug> --eyes off, with the slug from rhx eco.priority get --flags eyes" >&2
      return 2
    fi
    plan_json="$(__stow_plan_narrow "$plan_json" "$canon" "$who")"

    # a duct seat with another live seat in its crew is kept by rule, so no seat is left to stow
    if [[ "$(__stow_plan_count_stow "$plan_json")" -eq 0 ]]; then
      echo "✋ ConstraintError: git.crew.stow: $canon/$who is a duct seat that goes with the last other live seat of its crew" >&2
      echo "   └─ fix: stow the other seats of $canon first, then this one" >&2
      return 2
    fi
  fi

  __stow_render "$mode" "$plan_json"

  # a blocked target stops no other: the rest of the plan applies, and the blocked one is named after
  local applied=0
  if [[ "$mode" == "apply" ]]; then
    __stow_apply "$plan_json" || applied=$?
  fi
  # a target held over its bound by duct seats of remote crews has no fix on this grove: a note, no failure
  # (its own section, so no line sits loose below the closed plan tree)
  jq -r '.blockedWhy[] | select((.shielded | length) == 0)
    | "\n🥽 note\n   └─ \(.target) stays over its bound of \(.bound): \(.byRule) duct seats of remote crews are kept by rule"' <<<"$plan_json"

  # a crew whose bound could not be read was weighed by the stale rule alone: the run exits 1 after it applied
  local unreadable_names
  unreadable_names="$(jq -r '(.unreadable // []) | join(", ")' <<<"$facts")"
  if [[ -n "$unreadable_names" ]]; then
    echo "💥 MalfunctionError: git.crew.stow: the bound of these crews could not be read: $unreadable_names" >&2
    echo "   └─ fix: the rest was weighed and applied; read the bound of each, then retry" >&2
    [[ $applied -eq 0 ]] || return "$applied"
    return 1
  fi

  # a shield a human can lift holds a target over its bound: named, with the fix that fits its slug
  if [[ "$(jq -r '[.blockedWhy[] | select((.shielded | length) > 0)] | length' <<<"$plan_json")" -gt 0 ]]; then
    jq -r '.blockedWhy[] | select((.shielded | length) > 0) |
      "✋ ConstraintError: git.crew.stow: \(.target) is over its bound of \(.bound) and the brains kept of it are shielded\n"
      + ([.shielded[] | "   ├─ shielded: \(.tree)/\(.clone) · shield \(.shield)"] | join("\n")) + "\n"
      + "   ├─ fix: ask your human to lift an eyes shield with: rhx eco.priority set --slug <slug> --eyes off, taking the slug from rhx eco.priority get --flags eyes; a turn in flight ends on its own\n"
      + "   └─ fix: raise the bound: rhx directive.budget set "
      + (if (.target | startswith("directive:")) then "--directive \(.target | ltrimstr("directive:"))" else "--org \(.target | ltrimstr("org:"))" end)
      + " --crews \(.bound + 1)"' <<<"$plan_json" >&2
    [[ $applied -eq 0 ]] || return "$applied"
    return 2
  fi
  return "$applied"
}

# .what = render the plan as a treestruct
__stow_render() {
  local mode="$1" plan_json="$2" count
  count="$(__stow_plan_count_stow "$plan_json")"
  if [[ "$mode" == "apply" ]]; then echo "🦫 dam set"; else echo "🦫 here's the lodge"; fi
  echo ""
  echo "🥽 git.crew.stow --mode $mode"
  jq -r '
    .targets[] |
    "   ├─ \(.target) · \(.live) live of bound \(.bound // "none")",
    ( [ (.keep[] | "keep \(.tree)/\(.clone) · idle \(.idleSec)s" + (if .shield then " · shield \(.shield)" else "" end)),
        (.stow[] | "stow \(.tree)/\(.clone) · idle \(.idleSec)s · \(.reason)") ]
      | length as $n
      | to_entries[]
      | "   │  \(if .key == ($n - 1) then "└─" else "├─" end) \(.value)" )
  ' <<<"$plan_json"
  echo "   └─ $count to stow"
}

# .what = apply the plan: record first, re-read procStart, TERM → proof gone → KILL, close the duct
__stow_apply() {
  local plan_json="$1" proc="${STOW_PROC_DIR:-/proc}" signal="${STOW_SIGNAL_CMD:-kill}"
  local seat pid sid session label start waited cfg sfile owed=() stowed=() kept=()
  while IFS= read -r seat; do
    pid="$(jq -r '.pid' <<<"$seat")"
    sid="$(jq -r '.sessionId' <<<"$seat")"
    session="$(jq -r '.session' <<<"$seat")"
    # a render names the seat in the canonical (dotted) form; the tmux form stays for the tmux calls
    label="$(__crew_canon_name "${session%%/*}")/${session#*/}"

    # re-read the session file: a brain that ended is no seat to stow, a turn that began since
    # the plan shields it, and a /clear gave it a new conversation, which is the one to record
    cfg="$(__stow_config_dir "$pid")"
    sfile="$cfg/sessions/$pid.json"
    [[ -f "$sfile" ]] || continue
    if [[ "$(jq -r '.status // ""' "$sfile")" == "busy" ]]; then
      kept+=("$label: a turn began since the plan")
      continue
    fi
    sid="$(jq -r '.sessionId // ""' "$sfile")"

    # the record first: a stow with no way back is a kill
    if [[ -z "$sid" ]] || ! __duct_set_duct_session_id "$session" "$sid"; then
      owed+=("$label: no session id was recorded, so it was left alive")
      continue
    fi

    # re-read procStart: a pid reused since the plan is another process
    start="$(__stow_proc_start "$pid")"
    [[ -n "$start" ]] || continue
    if [[ "$start" != "$(jq -r '.procStart' <<<"$seat")" ]]; then
      owed+=("$label: pid $pid changed since the plan, so it was left alive")
      continue
    fi

    $signal -TERM "$pid" || true
    waited=0
    while ! __stow_pid_is_gone "$pid" && [[ $waited -lt $STOW_TERM_WAIT_SEC ]]; do
      sleep 1
      waited=$((waited + 1))
    done
    if ! __stow_pid_is_gone "$pid"; then
      $signal -KILL "$pid" || true
      sleep 1
    fi
    if ! __stow_pid_is_gone "$pid"; then
      owed+=("$label: pid $pid is still alive after KILL")
      continue
    fi

    # close the seat's own duct; a wedged server is owed, since the walk no longer sees a seat with no brain
    # (an absent session is fine: the goal is a duct that is gone)
    # 0 = the session exists, 124 = tmux did not answer in time, else it is absent
    local live_rc=0
    __stow_tmux_bounded has-session -t "$session" >/dev/null 2>&1 || live_rc=$?
    if [[ $live_rc -eq 124 ]] \
      || { [[ $live_rc -eq 0 ]] && ! __stow_tmux_bounded kill-session -t "$session" >/dev/null 2>&1; }; then
      owed+=("$label: claude ended and its record is kept, but the duct session $session did not close (or tmux did not answer in ${STOW_TMUX_WAIT_SEC:-10}s); the walk no longer sees it, so close it by hand")
      continue
    fi
    stowed+=("$(jq -r '"\(.tree)\t\(.clone)"' <<<"$seat")")
  done < <(jq -c '.targets[].stow[]' <<<"$plan_json")

  # a seat kept at the apply: its own section, named with the same word the plan used
  if [[ ${#kept[@]} -gt 0 ]]; then
    echo ""
    echo "🥽 keep"
    local k
    for k in "${!kept[@]}"; do
      if [[ $k -eq $((${#kept[@]} - 1)) ]]; then
        printf '   └─ %s\n' "${kept[$k]}"
      else
        printf '   ├─ %s\n' "${kept[$k]}"
      fi
    done
  fi

  if [[ ${#owed[@]} -gt 0 ]]; then
    echo "💥 MalfunctionError: git.crew.stow: ${#owed[@]} seat(s) not fully stowed, ${#stowed[@]} stowed" >&2
    printf '   ├─ %s\n' "${owed[@]}" >&2
    # the duct cure fits only a duct that did not close; the other reasons name their own cure
    if printf '%s\n' "${owed[@]}" | grep -q 'did not close'; then
      echo "   ├─ fix: a duct that did not close wedges its seat; ask the human to end that seat, since rhx duct.stop erases the record that resume reads" >&2
    else
      echo "   ├─ fix: read the reason above and clear it; a pid or a record that changed since the plan is cleared by a new plan" >&2
    fi
    if [[ ${#stowed[@]} -gt 0 ]]; then
      printf '   ├─ stowed: %s\n' "${stowed[@]//$'\t'/\/}" >&2
    fi
    if [[ ${#stowed[@]} -gt 0 ]]; then
      echo "   └─ fix: the seats named stowed are done and stay so; clear each reason above, then run rhx git.crew.stow --mode apply again" >&2
    else
      echo "   └─ fix: clear each reason above, then run rhx git.crew.stow --mode apply again" >&2
    fi
    return 1
  fi

  # the result, apart from the plan: what the apply stowed, and the way back for each
  echo ""
  echo "🥽 stowed"
  local entry tree_of clone_of
  for entry in "${stowed[@]}"; do
    IFS=$'\t' read -r tree_of clone_of <<<"$entry"
    echo "   ├─ $tree_of/$clone_of · resume: rhx git.crew.resume --tree $tree_of --who $clone_of"
  done
  echo "   └─ ${#stowed[@]} stowed"
}

# .what = run a tmux call with a bound, so a wedged server cannot keep the grove lock for good
# .why  = the lock is owned across the apply; one hung call would skip every later tick
# .note = fd 8, the lock, is closed for the child, so a tmux that outlives the call never owns it
__stow_tmux_bounded() {
  local limit="${STOW_TMUX_WAIT_SEC:-10}" waited=0 child
  __duct_tmux "$@" 8>&- &
  child=$!
  while kill -0 "$child" 2>/dev/null && [[ $waited -lt $limit ]]; do
    sleep 1
    waited=$((waited + 1))
  done
  if kill -0 "$child" 2>/dev/null; then
    kill -KILL "$child" 2>/dev/null
    wait "$child" 2>/dev/null
    return 124
  fi
  wait "$child"
}
