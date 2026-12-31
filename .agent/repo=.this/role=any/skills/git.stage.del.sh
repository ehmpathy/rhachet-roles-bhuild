#!/usr/bin/env bash
######################################################################
# .what = unstage paths: take them out of the next commit, and leave
#         the files on disk as they are
#
# .why  = git.stage.add has no inverse, so a path staged by mistake (a
#         cache, a private note) could leave the commit only by an
#         unpaved git call. a commit built from an explicit path list
#         starts from an empty stage
#
# usage:
#   git.stage.del.sh src/wave.ts src/tide.ts        # plan: list what leaves
#   git.stage.del.sh src/wave.ts --mode apply       # unstage these paths
#   git.stage.del.sh --all --mode apply             # empty the stage
#
# guarantee:
#   - touches the index alone; no file on disk changes
#   - plan by default; apply requires --mode apply
#   - refuses mid-merge and mid-rebase, where the stage carries the
#     conflict's resolution
#   - idempotent: a path that is not staged is a no-op
#   - exit 2 = constraint (bad args, path outside the repo, a merge underway)
######################################################################
set -euo pipefail

MODE="plan"
ALL="false"
PATHS=()

while [[ $# -gt 0 ]]; do
  case $1 in
    # rhachet passes these - ignore them
    --skill|--repo|--role)
      shift 2
      ;;
    --mode)
      MODE="${2:-}"
      shift 2
      ;;
    --all)
      ALL="true"
      shift
      ;;
    --help|-h)
      echo "usage: git.stage.del <path> [<path> ...] [--mode plan|apply]"
      echo "       git.stage.del --all [--mode plan|apply]"
      echo ""
      echo "unstages the paths; the files on disk stay as they are"
      exit 0
      ;;
    --)
      shift
      ;;
    -*)
      echo "✋ ConstraintError: unknown option: $1" >&2
      echo "   └─ fix: see rhx git.stage.del --help" >&2
      exit 2
      ;;
    *)
      PATHS+=("$1")
      shift
      ;;
  esac
done

if [[ "$MODE" != "plan" && "$MODE" != "apply" ]]; then
  echo "✋ ConstraintError: --mode must be plan or apply, got '$MODE'" >&2
  exit 2
fi
if [[ "$ALL" == "true" && ${#PATHS[@]} -gt 0 ]]; then
  echo "✋ ConstraintError: name paths, or pass --all, never both" >&2
  exit 2
fi
if [[ "$ALL" == "false" && ${#PATHS[@]} -eq 0 ]]; then
  echo "✋ ConstraintError: no path named" >&2
  echo "   └─ fix: rhx git.stage.del <path> ..., or --all" >&2
  exit 2
fi

REPO_ROOT="$(git rev-parse --show-toplevel)"
GIT_DIR_ABS="$(git rev-parse --absolute-git-dir)"
cd "$REPO_ROOT"

# the stage carries a conflict's resolution mid-merge; never drop it
for marker in MERGE_HEAD CHERRY_PICK_HEAD REVERT_HEAD rebase-merge rebase-apply; do
  if [[ -e "$GIT_DIR_ABS/$marker" ]]; then
    echo "✋ ConstraintError: a merge or a rebase is underway ($marker)" >&2
    echo "   └─ fix: finish or abort it first" >&2
    exit 2
  fi
done

if [[ "$ALL" == "true" ]]; then
  PATHS=(".")
fi

# literal pathspecs: a filename with brackets or a star means itself
export GIT_LITERAL_PATHSPECS=1

# git itself refuses a path outside the repo
if ! STAGED="$(git diff --cached --name-only --no-renames -- "${PATHS[@]}")"; then
  echo "✋ ConstraintError: git could not read those paths" >&2
  exit 2
fi
COUNT=0
if [[ -n "$STAGED" ]]; then
  COUNT="$(printf '%s\n' "$STAGED" | wc -l | tr -d ' ')"
fi

if [[ "$MODE" == "apply" && "$COUNT" -gt 0 ]]; then
  git restore --staged -- "${PATHS[@]}"
fi

if [[ "$MODE" == "plan" ]]; then
  echo "🐢 heres the wave..."
else
  echo "🐢 sweet"
fi
echo ""
echo "🐚 git.stage.del --mode $MODE"
echo "   ├─ staged paths: $COUNT"
if [[ "$COUNT" -gt 0 ]]; then
  echo "   ├─ first few"
  printf '%s\n' "$STAGED" | awk 'NR <= 10 { print "   │  ├─ " $0 }'
fi
if [[ "$MODE" == "plan" ]]; then
  echo "   └─ rerun with --mode apply to unstage them"
else
  echo "   └─ unstaged; the files on disk are as they were"
fi
