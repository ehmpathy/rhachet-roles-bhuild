#!/usr/bin/env bash
######################################################################
# .what = list, read-only, every lesson (a brief) added or changed since a
#         date, across every worktree of a local clone, each lesson once
#
# .why  = a seat learns from the lessons other seats write in their own
#         trees. one read per tree is a hundred calls, and a check with no
#         record cannot say what is new since the last one. this is the one
#         paved call for "what did the trees learn since I last looked"
#
# usage:
#   lessons.since.sh --of <org>/<repo> --since <date>
#   lessons.since.sh --of <org>/<repo> --since @last
#   lessons.since.sh --of <org>/<repo> --since 2026-11-28T15:23 --paths '.agent/**/briefs/**'
#
# inputs:
#   --of      the local clone, at ~/git/<org>/<repo> (required)
#   --since   a date `date -d` reads (`2026-11-28`, `2026-11-28T15:23`, `3 days ago`),
#             or @last: the moment the last check of this clone began
#   --paths   a glob of lesson files, relative to each tree; repeatable
#             (default: `.agent/**/briefs/**` and `src/**/briefs/**`)
#   --against a dir in this repo that holds lessons already read (e.g. a frozen
#             snapshot); repeatable. a lesson whose content matches a file there
#             is left out; the rest are tagged (new) if no file there has its
#             name, else (changed)
#
# guarantee:
#   - reads each worktree of ~/git/<org>/<repo>; never writes into one
#   - a lesson counts if a commit on the tree's HEAD since --since added or
#     changed it, or if it is uncommitted with a file time after --since
#   - one row per lesson path; trees that hold the same content share a row,
#     and a path whose content differs per tree shows one variant per content
#   - each variant names up to three trees by dir, and counts the rest
#   - records the start of the check in .temp/lessons.since/ (gitignored),
#     which --since @last reads on the next run
#   - exit 0 = listed (zero lessons is a valid list) · 1 = git failed on a
#     tree · 2 = bad args, no clone, or no prior check for @last
######################################################################
set -euo pipefail

OF=""
SINCE=""
PATHS=()
AGAINST=()
fail_args() {
  echo "✋ ConstraintError: $1" >&2
  echo "   └─ fix: lessons.since.sh --of <org>/<repo> --since <date|@last>" >&2
  exit 2
}
while [[ $# -gt 0 ]]; do
  case "$1" in
    --skill|--repo|--role)
      [[ $# -ge 2 ]] || fail_args "$1 needs a value"
      shift 2 ;;
    --of)
      [[ $# -ge 2 ]] || fail_args "--of needs a value"
      OF="$2"; shift 2 ;;
    --since)
      [[ $# -ge 2 ]] || fail_args "--since needs a value"
      SINCE="$2"; shift 2 ;;
    --paths)
      [[ $# -ge 2 ]] || fail_args "--paths needs a value"
      PATHS+=("$2"); shift 2 ;;
    --against)
      [[ $# -ge 2 ]] || fail_args "--against needs a value"
      AGAINST+=("$2"); shift 2 ;;
    --help|-h)
      awk 'NR<=2 { next } /^####/ { exit } { sub(/^# ?/, ""); print }' "${BASH_SOURCE[0]}"; exit 0 ;;
    *)
      fail_args "unknown argument '$1'" ;;
  esac
done

[[ "$OF" =~ ^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$ ]] || fail_args "--of must read <org>/<repo>"
[[ -n "$SINCE" ]] || fail_args "--since is required"
[[ ${#PATHS[@]} -gt 0 ]] || PATHS=('.agent/**/briefs/**' 'src/**/briefs/**')

CLONE="$HOME/git/$OF"
if [[ ! -d "$CLONE" ]]; then
  echo "✋ ConstraintError: no local clone at ~/git/$OF" >&2
  echo "   └─ fix: git clone git@github.com:$OF.git ~/git/$OF" >&2
  exit 2
fi

# the record of the last check lives in this repo's gitignored .temp
ROOT="$(git rev-parse --show-toplevel)"
STAMPDIR="$ROOT/.temp/lessons.since"
STAMP="$STAMPDIR/${OF//\//.}.last"
if [[ "$SINCE" == "@last" ]]; then
  if [[ ! -s "$STAMP" ]]; then
    echo "✋ ConstraintError: no prior check of $OF is recorded" >&2
    echo "   └─ fix: name a date once, e.g. --since '3 days ago'; each run records itself for @last" >&2
    exit 2
  fi
  SINCE="$(cat "$STAMP")"
fi

# a date that cannot be read halts here, never mid-sweep
SINCE_EPOCH="$(date -d "$SINCE" +%s 2>/dev/null)" || fail_args "--since '$SINCE' is no date that date -d can read"
SINCE_ISO="$(date -d "@$SINCE_EPOCH" +%Y-%m-%dT%H:%M:%S%z)"
BEGUN_ISO="$(date +%Y-%m-%dT%H:%M:%S%z)"

PATHSPECS=()
for p in "${PATHS[@]}"; do PATHSPECS+=(":(glob)$p"); done

GITERR="$(mktemp)"
ROWS="$(mktemp)"
KNOWN="$(mktemp)"
trap 'rm -f "$GITERR" "$ROWS" "$KNOWN"' EXIT

# the lessons already read: one row per file, <content hash> TAB <file name>
for a in ${AGAINST[@]+"${AGAINST[@]}"}; do
  if [[ ! -d "$ROOT/$a" ]]; then
    echo "✋ ConstraintError: --against '$a' is no dir in this repo" >&2
    echo "   └─ fix: name a dir relative to the repo root, e.g. --against .temp/refs.frozen/v2" >&2
    exit 2
  fi
  while IFS= read -r -d '' f; do
    printf '%s\t%s\n' "$(git hash-object -- "$f")" "${f##*/}" >>"$KNOWN"
  done < <(find "$ROOT/$a" -type f -print0)
done

DIRS="$(git -C "$CLONE" worktree list --porcelain 2>"$GITERR" | awk '/^worktree / { print substr($0, 10) }')" || {
  echo "💥 MalfunctionError: git worktree list failed for ~/git/$OF" >&2
  echo "   ├─ git: $(head -n 1 "$GITERR")" >&2
  echo "   └─ fix: ~/git/$OF must be a git clone" >&2
  exit 1
}

# one row per lesson found in a tree: <path> TAB <content hash> TAB <tree dir> TAB <kind>
TREES=0
while IFS= read -r dir; do
  [[ -n "$dir" && -d "$dir" ]] || continue
  TREES=$((TREES + 1))
  tree="${dir##*/}"

  # committed on this tree's HEAD since the date, and still present
  committed="$(git -C "$dir" log --since="@$SINCE_EPOCH" --diff-filter=AMR --name-only --format= HEAD -- "${PATHSPECS[@]}" 2>"$GITERR")" || {
    echo "💥 MalfunctionError: git log failed in the tree $tree" >&2
    echo "   ├─ git: $(head -n 1 "$GITERR")" >&2
    echo "   └─ fix: read that tree by hand: git -C '$dir' status" >&2
    exit 1
  }
  while IFS= read -r f; do
    [[ -n "$f" && -f "$dir/$f" ]] || continue
    printf '%s\t%s\t%s\t%s\n' "$f" "$(git -C "$dir" hash-object -- "$f")" "$tree" "committed" >>"$ROWS"
  done < <(printf '%s\n' "$committed" | sort -u)

  # uncommitted (changed or untracked), with a file time after the date
  while IFS= read -r line; do
    f="${line:3}"
    [[ -n "$f" && -f "$dir/$f" ]] || continue
    [[ "$(stat -c %Y "$dir/$f")" -gt "$SINCE_EPOCH" ]] || continue
    printf '%s\t%s\t%s\t%s\n' "$f" "$(git -C "$dir" hash-object -- "$f")" "$tree" "uncommitted" >>"$ROWS"
  done < <(git -C "$dir" status --porcelain --untracked-files=all -- "${PATHSPECS[@]}" 2>/dev/null | awk 'substr($0, 1, 1) != "D" && substr($0, 2, 1) != "D"')
done <<<"$DIRS"

FOUND="$(cut -f1 "$ROWS" | sort -u | awk 'NF { c++ } END { print c + 0 }')"

# leave out each lesson already read; tag the rest (new) or (changed), by file name
FILTERED="$(mktemp)"
trap 'rm -f "$GITERR" "$ROWS" "$KNOWN" "$FILTERED"' EXIT
awk -F '\t' -v OFS='\t' -v against="${#AGAINST[@]}" '
  FILENAME == ARGV[1] { hash[$1] = 1; name[$2] = 1; next }
  ($2 in hash) { next }
  { n = split($1, p, "/"); tag = ""; if (against > 0) tag = (p[n] in name) ? "changed" : "new"; print $0, tag }
' "$KNOWN" "$ROWS" >"$FILTERED"
LESSONS="$(cut -f1 "$FILTERED" | sort -u | awk 'NF { c++ } END { print c + 0 }')"

echo "🐢 far out"
echo ""
echo "🐚 lessons.since --of $OF --since $SINCE_ISO"
echo "   ├─ trees read: $TREES"
if [[ ${#AGAINST[@]} -gt 0 ]]; then
  echo "   ├─ against: ${AGAINST[*]}"
  echo "   ├─ already read, left out: $((FOUND - LESSONS))"
fi
echo "   ├─ lessons new or changed: $LESSONS"
echo "   └─ lessons"
if [[ "$LESSONS" -eq 0 ]]; then
  echo "      └─ (none since $SINCE_ISO)"
else
  # per path, one variant per content; each variant names up to three trees
  sort -t $'\t' -k1,1 -k2,2 -k3,3 "$FILTERED" | awk -F '\t' '
    { key = $1 SUBSEP $2
      if (!(key in seen)) { seen[key] = 1; order[++n] = key; path[key] = $1; if (!($1 in per)) np++; per[$1]++; label[$1] = ($5 != "") ? " (" $5 ")" : "" }
      if (!((key, $3) in held)) { held[key, $3] = 1; cnt[key]++; if (cnt[key] <= 3) names[key] = names[key] (cnt[key] > 1 ? ", " : "") $3 }
      if ($4 == "uncommitted") dirty[key] = 1 }
    END {
      pi = 0; last = ""
      for (i = 1; i <= n; i++) {
        k = order[i]; p = path[k]
        if (p != last) {
          pi++; lastp = (pi == np); last = p; vi = 0
          print "      " (lastp ? "└─ " : "├─ ") p label[p]
          pre = "      " (lastp ? "   " : "│  ")
        }
        vi++; lastv = (vi == per[p])
        more = (cnt[k] > 3) ? " and " (cnt[k] - 3) " more" : ""
        tag = (k in dirty) ? " (uncommitted)" : ""
        print pre (lastv ? "└─ " : "├─ ") cnt[k] " tree" (cnt[k] > 1 ? "s" : "") ": " names[k] more tag
      }
    }'
fi

# record this check, so the next run can read --since @last
mkdir -p "$STAMPDIR"
printf '%s\n' "$BEGUN_ISO" >"$STAMP"