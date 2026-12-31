#!/usr/bin/env bash
######################################################################
# .what = shoot a local html page into a png, with a headless chromium
#
# .why  = a green render proves only that a page was written; a look proves
#         it reads right. this takes one page and no session, so it works
#         where browser.start cannot find its chromium version
#
# usage:
#   html.shoot.sh --page .temp/roadmap.html --into .temp/roadmap.png
#   html.shoot.sh --page .temp/roadmap.html --into .temp/roadmap.png --size 1500,2400
#
# options:
#   --page   the html page, within the repo (required)
#   --into   the png to write, within the repo (required)
#   --size   width,height of the window in px (default 1500,1000)
#
# guarantee:
#   - reads the page from file://; runs its scripts, waits up to 6s for its fonts
#   - uses the newest headless shell of the playwright cache, with a throwaway profile
#   - writes the png alone, and only within the repo
#   - exit 0 = shot, 1 = malfunction, 2 = constraint
######################################################################
set -euo pipefail

PAGE=""
INTO=""
SIZE="1500,1000"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --) shift ;;
    --skill|--repo|--role) shift 2 ;;
    --help|-h) awk 'NR > 2 && /^#####/ { exit } NR > 2 { sub(/^# ?/, ""); print }' "$0"; exit 0 ;;
    --page|--into|--size)
      if [[ $# -lt 2 ]]; then
        echo "✋ ConstraintError: $1 lacks its value" >&2
        echo "   └─ fix: rhx html.shoot --help" >&2
        exit 2
      fi
      case "$1" in
        --page) PAGE="$2" ;;
        --into) INTO="$2" ;;
        --size) SIZE="$2" ;;
      esac
      shift 2 ;;
    *) echo "✋ ConstraintError: unknown option: $1" >&2; echo "   └─ fix: rhx html.shoot --help" >&2; exit 2 ;;
  esac
done

if [[ ! -f "$PAGE" || -z "$INTO" || ! -d "$(dirname "$INTO")" ]]; then
  echo "✋ ConstraintError: --page must be an extant page, and --into a png in an extant dir" >&2
  echo "   └─ fix: rhx html.shoot --page <x.html> --into <x.png>" >&2
  exit 2
fi
if [[ ! "$SIZE" =~ ^[0-9]+,[0-9]+$ ]]; then
  echo "✋ ConstraintError: --size must be width,height, got: $SIZE" >&2
  echo "   └─ fix: rhx html.shoot --page $PAGE --into $INTO --size 1500,1000" >&2
  exit 2
fi

# stay within the repo, symlinks followed on both sides
ROOT="$(cd "$(git rev-parse --show-toplevel)" && pwd -P)"
PAGE_ABS="$(cd "$(dirname "$PAGE")" && pwd -P)/$(basename "$PAGE")"
INTO_ABS="$(cd "$(dirname "$INTO")" && pwd -P)/$(basename "$INTO")"
for P in "$PAGE_ABS" "$INTO_ABS"; do
  if [[ "$P" != "$ROOT"/* ]]; then
    echo "✋ ConstraintError: path must be within the repo: $P" >&2
    echo "   └─ fix: copy the page into this repo's .temp, and shoot it there" >&2
    exit 2
  fi
done

# the newest headless shell in the playwright cache: the full chromium keeps its background services up, and may never exit
CACHE="$HOME/.cache/ms-playwright"
BIN=""
if [[ -d "$CACHE" ]]; then
  BIN="$(find "$CACHE" -maxdepth 3 -path '*/chromium_headless_shell-*' \( -name chrome-headless-shell -o -name headless_shell \) -type f | sort -V | tail -1)"
fi
if [[ -z "$BIN" ]]; then
  echo "✋ ConstraintError: no headless chromium in ~/.cache/ms-playwright" >&2
  echo "   └─ fix: ask a human to run: npx playwright install chromium" >&2
  exit 2
fi

# a throwaway profile, so no cookie or session of a real one is ever read
PROFILE="$(mktemp -d)"
trap 'rm -rf "$PROFILE"' EXIT
SHOT="$PROFILE/shot.png"
LOG="$PROFILE/chromium.log"
if ! timeout 60 "$BIN" --headless --disable-gpu --hide-scrollbars --no-first-run --user-data-dir="$PROFILE/data" \
  --window-size="$SIZE" --virtual-time-budget=6000 --screenshot="$SHOT" "file://$PAGE_ABS" > "$LOG" 2>&1 || [[ ! -s "$SHOT" ]]; then
  echo "💥 MalfunctionError: chromium wrote no png" >&2
  tail -5 "$LOG" >&2
  exit 1
fi
mv "$SHOT" "$INTO_ABS"

echo "🐢 sweet"
echo ""
echo "🐚 html.shoot"
echo "   ├─ page: $PAGE"
echo "   └─ wrote: $INTO ($SIZE)"
