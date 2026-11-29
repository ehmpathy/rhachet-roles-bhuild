#!/usr/bin/env bash
######################################################################
# .what = freeze a source dir into a dir inside this repo, each file
#         sha256-verified, with a manifest beside it. the source is a ref tree
#         shipped to ~/.rhx/refs, or a dir inside a named local worktree
#
# .why  = a route keeps a frozen snapshot of what it built from (e.g. a role to
#         promote) as evidence. the source sits outside this repo, in refs a
#         seat shipped or in the live tree of another repo, so cpsafe
#         refuses it. this is the one paved call for that copy
#
# usage:
#   refs.freeze.sh --from ~/.rhx/refs/role=pioneer --into .behavior/<route>/refs/role=pioneer
#   refs.freeze.sh --tree <org>/<repo>@<branch> --from <dir in that tree> --into <dir in repo>
#
# guarantee:
#   - reads only under ~/.rhx/refs, or under the worktree that --tree names by
#     its branch (the clone at ~/git/<org>/<repo>, or one of its worktrees), so a
#     copy never reads whatever branch a checkout happens to hold
#   - writes only inside this repo's git root
#   - copies every file, dotdirs included; symlinks are followed (content frozen)
#   - findsert: a file already at --into with the same sha256 is kept; one with a
#     different sha256 refuses (exit 2) and names it, so a snapshot never drifts
#   - a file at --into with no source counterpart refuses (exit 2) and is named,
#     so the manifest always names every file the snapshot holds
#   - every copied file is re-hashed and must match its source; a hash that
#     cannot be computed halts, never reads as a match
#   - writes <into>/sha256.manifest.txt: one `<sha256>  <relpath>` line per file, sorted
#   - exit 0 = frozen · exit 1 = malfunction (list, copy, hash, or manifest write) · exit 2 = constraint
######################################################################
set -euo pipefail

# halt on a system fault, never report it as a freeze. the header opens the
# stream; the tool's own words, if any, ride below it as a child line
#   malfunction message=<what failed> [child=<the tool's own words>]
malfunction() {
  local message="" child="" pair
  for pair in "$@"; do
    case "$pair" in
      message=*) message="${pair#message=}" ;;
      child=*) child="${pair#child=}" ;;
    esac
  done
  echo "💥 MalfunctionError: $message" >&2
  if [[ -n "$child" ]]; then echo "   └─ $child" >&2; fi
  exit 1
}

# the sha256 of one file; halts on an empty or malformed hash
#   hash_of file=<path>
hash_of() {
  local file="" hash pair
  for pair in "$@"; do
    case "$pair" in
      file=*) file="${pair#file=}" ;;
    esac
  done
  hash="$(sha256sum < "$file" | cut -d' ' -f1)" || malfunction message="sha256sum failed: $file"
  [[ "$hash" =~ ^[0-9a-f]{64}$ ]] || malfunction message="sha256sum gave no hash for: $file"
  printf '%s' "$hash"
}

# a flag that needs a value must have one
#   need_value flag=<the flag> left=<the count of args left, the flag included>
need_value() {
  local flag="" left=""
  local pair
  for pair in "$@"; do
    case "$pair" in
      flag=*) flag="${pair#flag=}" ;;
      left=*) left="${pair#left=}" ;;
      *) malfunction message="need_value: unknown arg '$pair'" ;;
    esac
  done
  if [[ "$left" -lt 2 ]]; then
    echo "✋ ConstraintError: $flag needs a value" >&2
    echo "   └─ fix: refs.freeze.sh --from <~/.rhx/refs/...> --into <dir in repo>" >&2
    exit 2
  fi
}

FROM=""
INTO=""
TREE=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --skill|--repo|--role) need_value flag="$1" left="$#"; shift 2 ;;
    --tree) need_value flag="$1" left="$#"; TREE="$2"; shift 2 ;;
    --from) need_value flag="$1" left="$#"; FROM="$2"; shift 2 ;;
    --into) need_value flag="$1" left="$#"; INTO="$2"; shift 2 ;;
    -h|--help)
      awk 'NR<=2 { next } /^####/ { exit } { sub(/^# ?/, ""); print }' "$0"
      exit 0 ;;
    *) echo "✋ ConstraintError: unknown argument '$1'" >&2
       echo "   └─ fix: refs.freeze.sh --from <~/.rhx/refs/...> --into <dir in repo>" >&2
       exit 2 ;;
  esac
done

# reject absent args
if [[ -z "$FROM" || -z "$INTO" ]]; then
  echo "✋ ConstraintError: both --from and --into are required" >&2
  echo "   └─ fix: refs.freeze.sh --from <~/.rhx/refs/...> --into <dir in repo>" >&2
  exit 2
fi

# the source root: the worktree --tree names by branch, else ~/.rhx/refs
if [[ -n "$TREE" ]]; then
  if [[ ! "$TREE" =~ ^([A-Za-z0-9._-]+)/([A-Za-z0-9._-]+)@(.+)$ ]]; then
    echo "✋ ConstraintError: --tree must read <org>/<repo>@<branch>" >&2
    echo "   ├─ tree: $TREE" >&2
    echo "   └─ fix: name the branch after an @, e.g. --tree ehmpathy/rhachet@main" >&2
    exit 2
  fi
  CLONE="$HOME/git/${BASH_REMATCH[1]}/${BASH_REMATCH[2]}"
  BRANCH="${BASH_REMATCH[3]}"
  if [[ ! -d "$CLONE" ]]; then
    echo "✋ ConstraintError: no local clone at ~/git/${BASH_REMATCH[1]}/${BASH_REMATCH[2]}" >&2
    echo "   └─ fix: clone it there first, or freeze from ~/.rhx/refs without --tree" >&2
    exit 2
  fi
  WORKTREES="$(git -C "$CLONE" worktree list --porcelain)" ||
    malfunction message="could not list the worktrees of $CLONE"
  # the dir of the worktree whose branch is the one named
  SOURCE_ROOT="$(printf '%s\n' "$WORKTREES" | awk -v want="branch refs/heads/$BRANCH" '
    /^worktree / { dir = substr($0, 10) }
    $0 == want { print dir; exit }')"
  if [[ -z "$SOURCE_ROOT" ]]; then
    echo "✋ ConstraintError: no worktree of ${BASH_REMATCH[1]}/${BASH_REMATCH[2]} holds branch '$BRANCH'" >&2
    echo "   └─ fix: name a branch a worktree holds: git -C <clone> worktree list" >&2
    exit 2
  fi
  SOURCE_ROOT="$(realpath -m "$SOURCE_ROOT")"
  # a relative --from reads from the tree's root
  [[ "$FROM" == /* ]] || FROM="$SOURCE_ROOT/$FROM"
  BOUND_NAME="the worktree of $TREE"
else
  SOURCE_ROOT="$(realpath -m "$HOME/.rhx/refs")"
  BOUND_NAME="~/.rhx/refs"
fi

# bound the source to its root
FROM_ABS="$(realpath -m "$FROM")"
if [[ "$FROM_ABS" != "$SOURCE_ROOT" && "$FROM_ABS" != "$SOURCE_ROOT"/* ]]; then
  echo "✋ ConstraintError: --from must sit under $BOUND_NAME" >&2
  echo "   ├─ from: $FROM_ABS" >&2
  if [[ -n "$TREE" ]]; then
    echo "   └─ fix: name a dir inside that worktree" >&2
  else
    echo "   └─ fix: name a dir a seat shipped to ~/.rhx/refs/, or pass --tree <org>/<repo>@<branch>" >&2
  fi
  exit 2
fi
if [[ ! -d "$FROM_ABS" ]]; then
  echo "✋ ConstraintError: --from is not a directory: $FROM_ABS" >&2
  echo "   └─ fix: name the dir that holds the files, e.g. --from ~/.rhx/refs/role=<role>" >&2
  exit 2
fi

# bound the destination to this repo
# only "not a git repository" is the caller's to fix; any other git fault (a corrupt .git, a gone worktree) is a malfunction
GITROOT="$(git rev-parse --show-toplevel 2>&1)" || {
  if [[ "$GITROOT" == *"not a git repository"* ]]; then
    echo "✋ ConstraintError: run inside a git repo" >&2; exit 2
  fi
  malfunction message="git could not read the repo root" child="$(printf '%s' "$GITROOT" | head -n 1)"
}
INTO_ABS="$(realpath -m "$INTO")"
if [[ "$INTO_ABS" != "$GITROOT"/* ]]; then
  echo "✋ ConstraintError: --into must sit inside this repo" >&2
  echo "   ├─ into: $INTO_ABS" >&2
  echo "   ├─ repo: $GITROOT" >&2
  echo "   └─ fix: name a dir under the repo root, e.g. --into .behavior/<route>/refs/<name>" >&2
  exit 2
fi

# list source files, relative and sorted; a failed list halts, never freezes a part
LISTING="$(cd "$FROM_ABS" && find -L . -type f ! -name 'sha256.manifest.txt')" ||
  malfunction message="could not list every file under $FROM_ABS"
mapfile -t RELS < <(printf '%s\n' "$LISTING" | sed -e '/^$/d' -e 's|^\./||' | LC_ALL=C sort)
if [[ ${#RELS[@]} -eq 0 ]]; then
  echo "✋ ConstraintError: no files under $FROM_ABS" >&2
  echo "   └─ fix: ship the files to that dir first, or name a dir that holds them" >&2
  exit 2
fi

# refuse a drifted snapshot before any write
DRIFT=()
for rel in "${RELS[@]}"; do
  dst="$INTO_ABS/$rel"
  [[ -f "$dst" ]] || continue
  # bind each hash to a name: an assignment halts under -e, a `[[ $(…) ]]` does not
  hash_src="$(hash_of file="$FROM_ABS/$rel")"
  hash_dst="$(hash_of file="$dst")"
  [[ "$hash_src" == "$hash_dst" ]] || DRIFT+=("$rel")
done
if [[ ${#DRIFT[@]} -gt 0 ]]; then
  echo "✋ ConstraintError: ${#DRIFT[@]} file(s) at --into differ from the source" >&2
  for rel in "${DRIFT[@]}"; do echo "   ├─ $rel" >&2; done
  echo "   └─ fix: a frozen snapshot never drifts. freeze into a new dir, or remove the old one first" >&2
  exit 2
fi

# refuse a file at --into the source does not hold: the manifest would never name it
EXTRA=()
if [[ -d "$INTO_ABS" ]]; then
  LISTING_INTO="$(cd "$INTO_ABS" && find -L . -type f ! -name 'sha256.manifest.txt')" ||
    malfunction message="could not list every file under $INTO_ABS"
  mapfile -t RELS_INTO < <(printf '%s\n' "$LISTING_INTO" | sed -e '/^$/d' -e 's|^\./||' | LC_ALL=C sort)
  mapfile -t EXTRA < <(LC_ALL=C comm -13 <(printf '%s\n' "${RELS[@]}") <(printf '%s\n' "${RELS_INTO[@]}") | sed -e '/^$/d')
fi
if [[ ${#EXTRA[@]} -gt 0 ]]; then
  echo "✋ ConstraintError: ${#EXTRA[@]} file(s) at --into have no source counterpart" >&2
  for rel in "${EXTRA[@]}"; do echo "   ├─ $rel" >&2; done
  echo "   └─ fix: a frozen snapshot never drifts. freeze into a new dir, or remove the old one first" >&2
  exit 2
fi

# copy and verify each file
COPIED=0
KEPT=0
MANIFEST=""
for rel in "${RELS[@]}"; do
  src="$FROM_ABS/$rel"
  dst="$INTO_ABS/$rel"
  hash_src="$(hash_of file="$src")"
  if [[ -f "$dst" ]]; then
    KEPT=$(( KEPT + 1 ))
  else
    # catch the tool's own stderr, so the qualified header opens the halt
    copy_err="$( { mkdir -p "$(dirname "$dst")" && cp -L "$src" "$dst"; } 2>&1 )" ||
      malfunction message="copy failed: $rel" child="$(printf '%s' "$copy_err" | head -n 1)"
    COPIED=$(( COPIED + 1 ))
  fi
  hash_dst="$(hash_of file="$dst")"
  [[ "$hash_src" == "$hash_dst" ]] || malfunction message="sha256 mismatch after copy: $rel"
  MANIFEST+="$hash_src  $rel"$'\n'
done

# write the manifest; a failed write halts, never reads as a clean freeze. the
# shell's own words on the redirect ride below the header as its cause, less the
# `<this file>: line <n>: ` prefix bash puts before them, which names no fault
manifest_err="$( { printf '%s' "$MANIFEST" > "$INTO_ABS/sha256.manifest.txt"; } 2>&1 )" ||
  malfunction message="could not write $INTO_ABS/sha256.manifest.txt" \
    child="$(printf '%s' "$manifest_err" | head -n 1 | sed -e 's/^.*: line [0-9]*: //')"

echo "🐢 righteous!"
echo ""
echo "🐚 refs.freeze"
echo "   ├─ from: $FROM_ABS"
echo "   ├─ into: ${INTO_ABS#"$GITROOT"/}"
echo "   ├─ files: ${#RELS[@]} (copied $COPIED, kept $KEPT)"
echo "   ├─ sha256: every file matches its source"
echo "   └─ manifest: ${INTO_ABS#"$GITROOT"/}/sha256.manifest.txt"
exit 0
