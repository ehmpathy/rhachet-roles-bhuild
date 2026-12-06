#!/usr/bin/env bash
######################################################################
# .what = scan every file this branch adds or changes, staged or not,
#         and untracked, for a pattern of private terms
#
# .why  = before a push to a public repo, each private name (an org, a
#         host, a person) must be out of every file the pr would carry,
#         not only out of the dirs a clamp test scans
#
# usage:
#   git.diff.leaks.sh --pattern 'orga|orgb|hostc'
#   git.diff.leaks.sh --pattern 'orga' --against origin/main
#
# guarantee:
#   - read-only: lists files via git, reads them via rg, writes no file
#   - case-insensitive; prints file:line and the matched text
#   - exit 0 = no file matched; exit 2 = a file matched, or bad args
######################################################################
set -euo pipefail

PATTERN=""
AGAINST="origin/main"
while [[ $# -gt 0 ]]; do
  case $1 in
    --skill|--repo|--role) shift 2 ;;
    --pattern) PATTERN="$2"; shift 2 ;;
    --against) AGAINST="$2"; shift 2 ;;
    --help|-h)
      echo "usage: git.diff.leaks.sh --pattern '<regex>' [--against origin/main]"
      exit 0
      ;;
    *) echo "✋ ConstraintError: unknown argument: $1" >&2; exit 2 ;;
  esac
done

# require a pattern
if [[ -z "$PATTERN" ]]; then
  echo "✋ ConstraintError: --pattern is required" >&2
  exit 2
fi

# collect the files this branch would carry
FILES=$(
  {
    git diff --name-only "$AGAINST"
    git diff --name-only --cached "$AGAINST"
    git ls-files --others --exclude-standard
  } | sort -u
)

# keep only files on disk
PRESENT=$(printf '%s\n' "$FILES" | while IFS= read -r f; do [[ -f "$f" ]] && printf '%s\n' "$f"; done || true)
COUNT=$(printf '%s\n' "$PRESENT" | grep -c . || true)

echo "🐢 scan the branch for leaks"
echo ""
echo "🐚 git.diff.leaks --against $AGAINST"
echo "   ├─ files: $COUNT"

# scan them
HITS=$(printf '%s\n' "$PRESENT" | xargs -d '\n' rg -n -i -o --no-heading -e "$PATTERN" -- 2>/dev/null || true)
if [[ -z "$HITS" ]]; then
  echo "   └─ hits: 0"
  exit 0
fi

echo "   ├─ hits: $(printf '%s\n' "$HITS" | grep -c .)"
echo "   └─ found"
printf '%s\n' "$HITS" | sed 's/^/      │  /'
exit 2