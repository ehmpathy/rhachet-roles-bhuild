#!/usr/bin/env bash
######################################################################
# .what = list, read-only, every worktree of a local clone, with a count
#
# .why  = a sweep across another repo's trees must name and count each
#         tree it read; the cross-repo reader prints that list only on a
#         refusal, cut short, so this is the one paved call for it
#
# usage:
#   git.worktrees.list.sh --of <org>/<repo>
#
# guarantee:
#   - reads ~/git/<org>/<repo> only, via `git worktree list`; writes naught
#   - one row per worktree: `<branch or (detached)>  <dir name>`, then the count
#   - exit 0 = listed · exit 1 = git failed · exit 2 = bad args or no clone
######################################################################
set -euo pipefail

OF=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --skill|--repo|--role)
      [[ $# -ge 2 ]] || { echo "✋ ConstraintError: $1 needs a value" >&2; echo "   └─ fix: call it via rhx git.worktrees.list --of <org>/<repo>, which passes $1 its value" >&2; exit 2; }
      shift 2 ;;
    --of)
      [[ $# -ge 2 ]] || { echo "✋ ConstraintError: --of needs a value" >&2; echo "   └─ fix: git.worktrees.list.sh --of <org>/<repo>" >&2; exit 2; }
      OF="$2"; shift 2 ;;
    --help|-h)
      awk 'NR<=2 { next } /^####/ { exit } { sub(/^# ?/, ""); print }' "${BASH_SOURCE[0]}"; exit 0 ;;
    *)
      echo "✋ ConstraintError: unknown argument '$1'" >&2
      echo "   └─ fix: git.worktrees.list.sh --of <org>/<repo>" >&2
      exit 2 ;;
  esac
done

if [[ ! "$OF" =~ ^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$ ]]; then
  echo "✋ ConstraintError: --of must read <org>/<repo>" >&2
  echo "   └─ fix: git.worktrees.list.sh --of ehmpathy/rhachet" >&2
  exit 2
fi

CLONE="$HOME/git/$OF"
if [[ ! -d "$CLONE" ]]; then
  echo "✋ ConstraintError: no local clone at ~/git/$OF" >&2
  echo "   └─ fix: git clone git@github.com:$OF.git ~/git/$OF" >&2
  exit 2
fi

# git's stderr is caught, so the header opens the stream and git's error
# rides under it as a child, never above it
GITERR="$(mktemp)"
trap 'rm -f "$GITERR"' EXIT
PORCELAIN="$(git -C "$CLONE" worktree list --porcelain 2>"$GITERR")" || {
  echo "💥 MalfunctionError: git worktree list failed for ~/git/$OF" >&2
  echo "   ├─ git: $(head -n 1 "$GITERR")" >&2
  echo "   └─ fix: ~/git/$OF must be a git clone" >&2
  exit 1
}

# one row per worktree: its branch (or detached) and its dir name
ROWS="$(printf '%s\n' "$PORCELAIN" | awk '
  /^worktree / { if (dir != "") print br "  " dir; n = split(substr($0, 10), p, "/"); dir = p[n]; br = "(detached)" }
  /^branch /   { br = substr($0, 19) }
  END          { if (dir != "") print br "  " dir }
')"
COUNT="$(printf '%s\n' "$ROWS" | awk 'NF { c++ } END { print c + 0 }')"

echo "🐢 far out"
echo ""
echo "🐚 git.worktrees.list --of $OF"
echo "   ├─ count: $COUNT"
echo "   └─ worktrees"
printf '%s\n' "$ROWS" | awk -v total="$COUNT" 'NF { i++; print "      " (i == total ? "└─ " : "├─ ") $0 }'
