#!/usr/bin/env bash
######################################################################
# crewwork.resume — reopen a stowed seat
#
# 🔴 .a part of crewwork.sh — sourced, never executed, and only by crewwork.sh.
#
# .has = crew.resume (finds the worktree through the extant __crew_tree_dir)
#
# .runs on the grove the seat was stowed on, the inverse of crew.stow: the
#   stow recorded the session id in the seat's duct record, so the way back is
#   `claude --resume <id>` in the tree's own worktree.
#
# .liveness first: a seat whose duct is already live is reported `live` and
#   touched no further, so a resume is safe to run twice
######################################################################

######################################################################
# crew.resume — reopen one stowed seat on its recorded session
#
# usage: crew.resume --tree <tree> --who <role> [--mode plan|apply]
#   default apply: a resume is the way back, idempotent, and the vision's bare call
#   (`rhx crew.resume --tree <tree> --who <role>`) reopens the seat
######################################################################
crew.resume() {
  local tree="" who="" mode=apply session sid dir uri canon
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --tree) tree="${2:-}"; shift 2 ;;
      --who) who="${2:-}"; shift 2 ;;
      --mode) mode="${2:-}"; shift 2 ;;
      *)
        echo "✋ ConstraintError: git.crew.resume: unknown argument '$1'" >&2
        echo "   └─ fix: see the flags with: rhx git.crew.resume --help" >&2
        return 2
        ;;
    esac
  done
  if [[ -z "$tree" || -z "$who" ]]; then
    echo "✋ ConstraintError: git.crew.resume: --tree and --who are owed" >&2
    echo "   └─ fix: rhx git.crew.resume --tree <tree> --who <role>" >&2
    return 2
  fi
  if [[ "$mode" != "plan" && "$mode" != "apply" ]]; then
    echo "✋ ConstraintError: git.crew.resume: --mode '$mode' is not plan or apply" >&2
    echo "   └─ fix: --mode plan to read, --mode apply to resume" >&2
    return 2
  fi

  # every line names the seat in one form: the canonical (dotted) tree, never the tmux form
  canon="$(__crew_canon_name "$tree")"
  who="$(__crew_canon_name "$who")"
  session="$(__crew_tmux_name "$tree")/$(__crew_tmux_name "$who")"
  uri="duct:///$session"

  # the lock a sweep owns: a resume waits up to 60s for it, never races a stow
  if ! mkdir -p "${CREWWORK_DIR:?}" || ! exec 8>"$CREWWORK_DIR/.stow.lock"; then
    echo "💥 MalfunctionError: git.crew.resume: the stow lock file could not be opened" >&2
    echo "   └─ fix: check that $CREWWORK_DIR exists and is writable by this user" >&2
    return 1
  fi
  local lock_wait="${CREWWORK_RESUME_LOCK_WAIT:-60}"
  if ! flock -w "$lock_wait" 8; then
    echo "💥 MalfunctionError: git.crew.resume: the grove's stow lock stayed owned for ${lock_wait}s" >&2
    echo "   └─ fix: retry in a minute; a sweep is in flight" >&2
    return 1
  fi

  # liveness first
  if __duct_tmux has-session -t "$session" >/dev/null 2>&1; then
    echo "🦫 here's the lodge"
    echo ""
    echo "🥽 git.crew.resume --tree $canon --who $who"
    echo "   └─ live: the seat is already open, so no resume was needed"
    return 0
  fi

  sid="$(__duct_get_duct_session_id "$session")"
  if [[ -z "$sid" ]]; then
    echo "✋ ConstraintError: git.crew.resume: no session id is recorded for $canon/$who" >&2
    echo "   ├─ why: the seat was never stowed here, or it is a bare shell by design" >&2
    echo "   └─ fix: boot it fresh: rhx git.crew.boot --tree $canon" >&2
    return 2
  fi
  if ! dir="$(__crew_tree_dir "$tree")"; then
    echo "✋ ConstraintError: git.crew.resume: the worktree of $canon is not on this grove" >&2
    echo "   ├─ why: the tree lives on another grove, or it was removed; this verb reads only the grove it runs on" >&2
    echo "   ├─ fix: run it on the grove that has the tree (rhx git.crew.list names the grove of each crew)" >&2
    echo "   └─ or: if the tree was removed, sprout it again: rhx git.tree.behavior ..." >&2
    return 2
  fi

  echo "🦫 $([[ "$mode" == apply ]] && echo 'dam set' || echo "here's the lodge")"
  echo ""
  echo "🥽 git.crew.resume --tree $canon --who $who --mode $mode"
  echo "   ├─ session: $sid"
  echo "   ├─ cwd: $dir"
  if [[ "$mode" == "plan" ]]; then
    echo "   └─ would reopen the seat $canon/$who and resume that session — rerun with --mode apply"
    return 0
  fi

  # fd 8 is the grove lock: a child that outlives this call (a new tmux server) must not inherit it,
  # or the lock stays owned for good and every later sweep skips
  duct.open --on "$uri" --cwd "$dir" >/dev/null 8>&- || {
    echo "💥 MalfunctionError: git.crew.resume: the duct $uri did not open" >&2
    return 1
  }
  duct.send --on "$uri" --await 30 --what "rhx enroll claude --as @:$who --name $who --resume $sid continue" >/dev/null 8>&- || {
    # close the duct just opened, so a retry reads no live seat and starts claude again
    __duct_tmux kill-session -t "$session" >/dev/null 2>&1 8>&-
    echo "💥 MalfunctionError: git.crew.resume: the duct opened but claude was not started in it" >&2
    echo "   └─ fix: retry the resume; the duct was closed so the retry starts fresh" >&2
    return 1
  }
  echo "   └─ ✨ resumed on its recorded session"
}
