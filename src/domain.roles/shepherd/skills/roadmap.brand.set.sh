#!/usr/bin/env bash
######################################################################
# .what = set the colors and fonts of a repo's roadmap pages
#
# .why  = each org brands its own pages. this writes the brand file for
#         you: every key checked, the rest of the file kept
#
# usage:
#   rhx roadmap.brand.set                                # show the brand as it is now
#   rhx roadmap.brand.set --colors.ink '#1B4965'         # plan: show what would change
#   rhx roadmap.brand.set --colors.ink '#1B4965' --mode apply
#   rhx roadmap.brand.set --mode apply \
#     --fonts.head 'Pacifico' --fonts.body 'Nunito Sans' --fonts.mono 'Fira Code' \
#     --fonts.href 'https://fonts.googleapis.com/css2?family=Pacifico&family=Nunito+Sans&family=Fira+Code&display=swap'
#
# colors, each #rrggbb:
#   --colors.ink       text, edges, the header course. pick a dark one
#   --colors.alert     the critical path, lateness, the crew's move
#   --colors.screen    a screen task, and the header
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
# options:
#   --mode   plan (default: write naught) | apply
#
# guarantee:
#   - writes one file, at the root of the repo it runs in:
#     .agent/.config/repo=bhuild/role=shepherd/roadmap.brand.json
#     commit it, so every shepherd of the repo draws in the same brand
#   - sets the keys you name, keeps the others the file declares; a key the
#     file leaves out draws in its default. to drop a key, cut it from the file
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
    --mode|--colors.*|--fonts.*)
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
if [[ "$MODE" == "apply" && ${#SETS[@]} -eq 0 ]]; then
  echo "✋ ConstraintError: --mode apply with no color or font to set" >&2
  echo "   └─ fix: name one, e.g. rhx roadmap.brand.set --colors.ink '#1B4965' --mode apply" >&2
  exit 2
fi

SKILL_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(git rev-parse --show-toplevel)"

node - "$SKILL_DIR" "$REPO_ROOT" "$MODE" ${SETS[@]+"${SETS[@]}"} <<'NODE'
const fs = require('fs');
const path = require('path');
const [skillDir, repoRoot, mode, ...sets] = process.argv.slice(2);
const { BRAND_AT, BRAND_COLORS, BRAND_FONTS, getBrandDefect, getBrandOfRepo, getBrandColorDefaults } = require(path.join(skillDir, 'roadmap.brand.js'));
const refuse = (msg, fix) => { process.stderr.write(`✋ ConstraintError: ${msg}\n   └─ fix: ${fix}\n`); process.exit(2); };
// a throw not named here reaches a human with a class, never as a raw stack
process.on('uncaughtException', (e) => { process.stderr.write(`💥 MalfunctionError: ${String((e && e.message) || e).split('\n')[0]}\n`); process.exit(1); });

// the brand the file declares now; an absent file declares none
const file = path.join(repoRoot, BRAND_AT);
const found = getBrandOfRepo({ repoRoot });
if (found.defect) refuse(`${BRAND_AT}: ${found.defect.msg}`, found.defect.fix);
const before = found.brand || {};

// lay the named keys over it
const after = { colors: { ...before.colors }, fonts: { ...before.fonts } };
for (let i = 0; i < sets.length; i += 2) {
  const [group, ...rest] = sets[i].split('.');
  after[group][rest.join('.')] = sets[i + 1];
}
const defect = getBrandDefect({ brand: after });
if (defect) refuse(defect.msg, defect.fix);

// each key in one fixed order, so the file diffs clean
const FONT_KEYS = [...BRAND_FONTS, 'href'];
const asOrdered = (given, keys) => keys.filter((key) => key in given).reduce((acc, key) => ({ ...acc, [key]: given[key] }), {});
const asGroup = (name, keys) => (Object.keys(after[name]).length ? { [name]: asOrdered(after[name], keys) } : {});
const brand = { ...asGroup('colors', BRAND_COLORS), ...asGroup('fonts', FONT_KEYS) };

// show each key: its value, whether it is the default, and what it was where it moves
const defaults = {
  colors: getBrandColorDefaults({ template: fs.readFileSync(path.join(skillDir, 'roadmap.template.html'), 'utf8') }),
  fonts: { head: 'system', body: 'system', mono: 'system mono', href: 'none' },
};
const asLine = (group, key) => {
  const was = (before[group] || {})[key];
  const now = after[group][key];
  if (now === undefined) return `${key}: ${defaults[group][key]} (default)`;
  if (now === was) return `${key}: ${now}`;
  return `${key}: ${now} ✨ was ${was === undefined ? `${defaults[group][key]} (default)` : was}`;
};
const asBranch = (group, keys) => [
  `   ├─ ${group}`,
  ...keys.reduce((acc, key, i) => [...acc, `   │  ${i === keys.length - 1 ? '└─' : '├─'} ${asLine(group, key)}`], []),
];
const isMoved = [['colors', BRAND_COLORS], ['fonts', FONT_KEYS]].some(([group, keys]) => keys.some((key) => after[group][key] !== (before[group] || {})[key]));
if (mode === 'apply' && isMoved) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(brand, null, 2)}\n`);
}

// say what happened, and the one next move
const isAsk = sets.length === 0;
const close = (() => {
  if (isAsk) return `set a color or a font: rhx roadmap.brand.set --help`;
  if (!isMoved) return 'already so: naught to write';
  if (mode === 'plan') return 'run with --mode apply to write it';
  return 'wrote it. commit the file, then redraw a page: rhx roadmap.render --content <x.json> --into <y.html> --idem upsert';
})();
const isServed = 'href' in after.fonts || !BRAND_FONTS.some((key) => key in after.fonts);
const lines = [
  mode === 'apply' ? '🦫 dam fine' : '🦫 chew on it',
  '',
  `🏮 roadmap.brand.set --mode ${mode}`,
  `   ├─ file: ${BRAND_AT}${fs.existsSync(file) ? '' : ' (absent: every default)'}`,
  ...asBranch('colors', BRAND_COLORS),
  ...asBranch('fonts', FONT_KEYS),
  ...(isServed ? [] : ['   ├─ 🟡 no --fonts.href: a reader who lacks the font sees the system one. link the stylesheet that serves it']),
  `   └─ ${close}`,
];
process.stdout.write(`${lines.join('\n')}\n`);
NODE
