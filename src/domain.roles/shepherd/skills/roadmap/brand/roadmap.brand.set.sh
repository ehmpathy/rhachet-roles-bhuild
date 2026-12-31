#!/usr/bin/env bash
######################################################################
# .what = set the colors, fonts, and logo of a repo's roadmap pages
#
# .why  = each org brands its own pages. this writes the brand file for
#         you: every key checked, the rest of the file kept
#
# usage:
#   rhx roadmap.brand.get                                # see the brand as it is now
#   rhx roadmap.brand.set --colors.ink '#2B4916'         # plan: show what would change
#   rhx roadmap.brand.set --colors.ink '#2B4916' --mode apply
#   rhx roadmap.brand.set --logo assets/logo.svg --mode apply
#   rhx roadmap.brand.set --mode apply \
#     --fonts.head 'Josefin Sans' --fonts.body 'Quicksand' --fonts.mono 'IBM Plex Mono' \
#     --fonts.href 'https://fonts.googleapis.com/css2?family=Josefin+Sans&family=Quicksand&family=IBM+Plex+Mono&display=swap'
#
# colors, each #rrggbb:
#   --colors.header    the band behind the title
#   --colors.ink       text, edges, the course below the band. pick a dark one
#   --colors.critipath the critical path
#   --colors.alert     lateness, a blocker, the crew's move
#   --colors.screen    a screen task
#   --colors.backend   a backend task
#   --colors.quiet     the seat line, the end of a sunday
#   --colors.paper     the page behind it all
#
# fonts, each one family name:
#   --fonts.head       titles
#   --fonts.body       all else
#   --fonts.mono       slugs and code
#   --fonts.href       the https stylesheet that serves the fonts
#
# logo:
#   --logo             an svg, png, webp, or jpg of this repo, by its path from
#                      the root, drawn 84px square; or beaver, the default
#
# options:
#   --mode   plan (default: write naught) | apply
#
# guarantee:
#   - writes one file, at the root of the repo it runs in:
#     .agent/.config/repo=bhuild/role=shepherd/roadmap.brand.json
#     commit it, so every shepherd of the repo draws in the same brand
#   - sets the keys you name, and keeps the others; where the repo has no
#     brand file yet, it starts from the whole default brand
#   - refuses a malformed value, or a file it cannot read, with exit 2 and the fix
#   - a re-run with the same keys changes naught
######################################################################
set -euo pipefail

MODE="plan"
SETS=()

while [[ $# -gt 0 ]]; do
  case "$1" in
    --) shift ;;
    --skill|--role|--repo) shift 2 ;;
    --help|-h) awk 'NR > 2 && /^#####/ { exit } NR > 2 { sub(/^# ?/, ""); print }' "$0"; exit 0 ;;
    --mode|--colors.*|--fonts.*|--logo)
      if [[ $# -lt 2 ]]; then
        echo "✋ ConstraintError: $1 lacks its value" >&2
        echo "   └─ fix: rhx roadmap.brand.set --help" >&2
        exit 2
      fi
      if [[ "$1" == "--mode" ]]; then MODE="$2"; else SETS+=("${1#--}" "$2"); fi
      shift 2 ;;
    *) echo "✋ ConstraintError: unknown option: $1" >&2; echo "   └─ fix: rhx roadmap.brand.set --help" >&2; exit 2 ;;
  esac
done

if [[ "$MODE" != "plan" && "$MODE" != "apply" ]]; then
  echo "✋ ConstraintError: --mode must be plan or apply, got: $MODE" >&2
  echo "   └─ fix: rhx roadmap.brand.set --mode plan  (or --mode apply)" >&2
  exit 2
fi
if [[ ${#SETS[@]} -eq 0 ]]; then
  echo "✋ ConstraintError: no color, font, or logo to set" >&2
  echo "   ├─ fix: name one, e.g. rhx roadmap.brand.set --colors.ink '#2B4916'" >&2
  echo "   └─ or, to see the brand as it is now: rhx roadmap.brand.get" >&2
  exit 2
fi

SKILL_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(git rev-parse --show-toplevel)"

node - "$SKILL_DIR" "$REPO_ROOT" "$MODE" ${SETS[@]+"${SETS[@]}"} <<'NODE'
const path = require('path');
const [skillDir, repoRoot, mode, ...sets] = process.argv.slice(2);
const { BRAND_AT, BRAND_DEFAULT, getBrandDefect, getBrandOfRepo, setBrandOfRepo, asBrandBranches } = require(path.join(skillDir, 'roadmap.brand.js'));
const refuse = (msg, fix) => { process.stderr.write(`✋ ConstraintError: ${msg}\n   └─ fix: ${fix}\n`); process.exit(2); };
// a throw not named here reaches a human with a class, never as a raw stack
process.on('uncaughtException', (e) => { process.stderr.write(`💥 MalfunctionError: ${String((e && e.message) || e).split('\n')[0]}\n`); process.exit(1); });

// the brand the file declares now; an absent file starts from the whole default
const found = getBrandOfRepo({ repoRoot });
if (found.defect) refuse(`${BRAND_AT}: ${found.defect.msg}`, found.defect.fix);
const before = found.brand || BRAND_DEFAULT;

// lay the named keys over it
const after = { ...before, colors: { ...before.colors }, fonts: { ...before.fonts } };
for (let i = 0; i < sets.length; i += 2) {
  const [group, ...rest] = sets[i].split('.');
  if (group === 'logo') after.logo = sets[i + 1];
  if (group !== 'logo') after[group][rest.join('.')] = sets[i + 1];
}
const defect = getBrandDefect({ brand: after, repoRoot });
if (defect) refuse(defect.msg, defect.fix);

const isMoved = !found.brand || after.logo !== before.logo || ['colors', 'fonts'].some((group) => Object.keys(after[group]).some((key) => after[group][key] !== (before[group] || {})[key]));
if (mode === 'apply' && isMoved) setBrandOfRepo({ repoRoot, brand: after });

// say what happened, and the one next move
const close = (() => {
  if (!isMoved) return 'already so: naught to write';
  if (mode === 'plan') return 'run with --mode apply to write it';
  return 'wrote it. commit the file, then redraw a page: rhx roadmap.render.set --content <x.json> --into <y.html> --idem upsert';
})();
const lines = [
  mode === 'apply' ? '🦫 dam fine' : '🦫 chew on it',
  '',
  `🏮 roadmap.brand.set --mode ${mode}`,
  `   ├─ file: ${BRAND_AT}${found.brand ? '' : ' (new: starts from the default)'}`,
  ...asBrandBranches({ before, after }),
  `   └─ ${close}`,
];
process.stdout.write(`${lines.join('\n')}\n`);
NODE
