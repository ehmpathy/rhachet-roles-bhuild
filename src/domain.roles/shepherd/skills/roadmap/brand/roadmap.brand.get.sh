#!/usr/bin/env bash
######################################################################
# .what = get the colors, fonts, and logo of a repo's roadmap pages, as
#         they are now; or draw options for them, side by side on one page
#
# .why  = to change a brand, first see it: each key, its value, and which
#         ones are still the default. then pick by eye, never by hex code
#
# usage:
#   rhx roadmap.brand.get
#   rhx roadmap.brand.get options --fonts.head 'Figtree, Onest, Albert Sans' --open
#   rhx roadmap.brand.get options --colors.screen '#FFDEAD, #E3C9A8' --open
#   rhx roadmap.brand.get options --open \
#     --option 'wheat: colors.screen=#FFDEAD, colors.alert=#B0652A' \
#     --option 'pond: colors.screen=#C5DAD7, colors.alert=#BD4F2E, fonts.head=Onest'
#
# options, each drawn as a sample of the page, after the brand as it is now:
#   --<key>    one key of rhx roadmap.brand.set, as a comma list: one option
#              per value
#   --option   one option of many keys: '<name>: <key>=<value>, <key>=<value>'
#   --open     open the page in your browser
#   a font is any name on https://fonts.google.com; the page links it for you,
#   and names one that is not served. below each name is the call that takes it
#   how to find fonts and colors worth a look: howto.compare-roadmap-brands
#   (role shepherd, briefs/roadmap/)
#
# guarantee:
#   - never writes the brand. to change a key: rhx roadmap.brand.set --help
#   - options writes one page, in a dir git ignores, and draws it anew each run
#   - a file it cannot read, or a malformed value, exits 2 with the fix
######################################################################
set -euo pipefail

VERB="now"
OPEN="false"
ASKED=()

while [[ $# -gt 0 ]]; do
  case "$1" in
    --) shift ;;
    --skill|--role|--repo) shift 2 ;;
    --help|-h) awk 'NR > 2 && /^#####/ { exit } NR > 2 { sub(/^# ?/, ""); print }' "$0"; exit 0 ;;
    options) VERB="options"; shift ;;
    --open) OPEN="true"; shift ;;
    --option|--colors.*|--fonts.*|--logo)
      if [[ $# -lt 2 ]]; then
        echo "✋ ConstraintError: $1 lacks its value" >&2
        echo "   └─ fix: rhx roadmap.brand.get --help" >&2
        exit 2
      fi
      ASKED+=("${1#--}" "$2")
      shift 2 ;;
    *) echo "✋ ConstraintError: unknown option: $1" >&2; echo "   └─ fix: rhx roadmap.brand.get --help" >&2; exit 2 ;;
  esac
done

if [[ "$VERB" == "now" && ( "$OPEN" == "true" || ${#ASKED[@]} -gt 0 ) ]]; then
  echo "✋ ConstraintError: --open and each key draw options, and options was not asked for" >&2
  echo "   ├─ fix: to compare some: rhx roadmap.brand.get options --fonts.head 'Figtree, Onest'" >&2
  echo "   └─ or, to set one: rhx roadmap.brand.set --help" >&2
  exit 2
fi

SKILL_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(git rev-parse --show-toplevel)"
PAGE=".agent/.cache/repo=bhuild/role=shepherd/skill=roadmap.brand.get/options.html"

node - "$SKILL_DIR" "$REPO_ROOT" "$VERB" "$PAGE" "$OPEN" ${ASKED[@]+"${ASKED[@]}"} <<'NODE'
const fs = require('fs');
const path = require('path');
const [skillDir, repoRoot, verb, page, open, ...askedFlat] = process.argv.slice(2);
const { BRAND_AT, BRAND_DEFAULT, getBrandOfRepo, asBrandBranches } = require(path.join(skillDir, 'roadmap.brand.js'));
const { getOptionsAsked, getBrandOfOption, asTakeCall, asOptionsHtml } = require(path.join(skillDir, 'roadmap.brand.options.js'));
const refuse = (msg, fix) => { process.stderr.write(`✋ ConstraintError: ${msg}\n   └─ fix: ${fix}\n`); process.exit(2); };
// a throw not named here reaches a human with a class, never as a raw stack
process.on('uncaughtException', (e) => { process.stderr.write(`💥 MalfunctionError: ${String((e && e.message) || e).split('\n')[0]}\n`); process.exit(1); });

// the brand the file declares; an absent file is the default, not yet written
const found = getBrandOfRepo({ repoRoot });
if (found.defect) refuse(`${BRAND_AT}: ${found.defect.msg}`, found.defect.fix);
const brand = found.brand || BRAND_DEFAULT;

// the brand as it is now
if (verb === 'now') {
  process.stdout.write([
    '🦫 dam fine',
    '',
    '🏮 roadmap.brand.get',
    `   ├─ file: ${BRAND_AT}${found.brand ? '' : ' (not yet written: the first render writes the default)'}`,
    ...asBrandBranches({ before: brand, after: brand }),
    '   ├─ compare options for it: rhx roadmap.brand.get --help',
    '   └─ set a color, a font, or the logo: rhx roadmap.brand.set --help',
    '',
  ].join('\n'));
  process.exit(0);
}

// each option asked for, laid over that brand
const asked = [];
for (let i = 0; i < askedFlat.length; i += 2) asked.push([askedFlat[i], askedFlat[i + 1]]);
const { options, defect } = getOptionsAsked({ asked });
if (defect) refuse(defect.msg, defect.fix);
const drawn = options.reduce((acc, option) => {
  const after = getBrandOfOption({ brand, option, repoRoot });
  if (after.defect) refuse(after.defect.msg, after.defect.fix);
  return [...acc, { ...option, brand: after.brand, call: asTakeCall({ option, brand: after.brand }) }];
}, []);

// the page, in a dir that ignores itself, so no commit ever takes it
const template = fs.readFileSync(path.join(skillDir, '../roadmap.template.html'), 'utf8');
const pageAt = path.join(repoRoot, page);
fs.mkdirSync(path.dirname(pageAt), { recursive: true });
fs.writeFileSync(path.join(path.dirname(pageAt), '.gitignore'), '*\n');
fs.writeFileSync(pageAt, asOptionsHtml({ template, brand, options: drawn, repoRoot }));
const asKeys = (keys) => Object.keys(keys).reduce((acc, key) => [...acc, `${key} ${keys[key]}`], []).join(', ');
process.stdout.write([
  '🦫 dam fine',
  '',
  '🏮 roadmap.brand.get options',
  '   ├─ now: the brand as it is, to compare against',
  ...drawn.reduce((acc, option) => [...acc, `   ├─ ${option.name}: ${asKeys(option.keys)}`], []),
  `   ├─ page: ${page}`,
  `   └─ ${open === 'true' ? 'pick one, then run the call below its name' : 'add --open to see it, pick one, then run the call below its name'}`,
  '',
].join('\n'));
NODE

# the one opener of pages is the render's; its own print is dropped, its faults are not
if [[ "$OPEN" == "true" ]]; then
  bash "$SKILL_DIR/../render/roadmap.render.get.sh" --page "$REPO_ROOT/$PAGE" --open >/dev/null
fi
