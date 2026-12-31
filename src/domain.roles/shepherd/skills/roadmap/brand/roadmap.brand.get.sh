#!/usr/bin/env bash
######################################################################
# .what = get the colors and fonts of a repo's roadmap pages, as they are now
#
# .why  = to change a brand, first see it: each key, its value, and which
#         ones are still the default
#
# usage:
#   rhx roadmap.brand.get
#
# guarantee:
#   - reads only. to change a key: rhx roadmap.brand.set --help
#   - a file it cannot read, or a malformed value in it, exits 2 with the fix
######################################################################
set -euo pipefail

while [[ $# -gt 0 ]]; do
  case "$1" in
    --) shift ;;
    --skill|--role|--repo) shift 2 ;;
    --help|-h) awk 'NR > 2 && /^#####/ { exit } NR > 2 { sub(/^# ?/, ""); print }' "$0"; exit 0 ;;
    *) echo "✋ ConstraintError: unknown option: $1" >&2; echo "   └─ fix: rhx roadmap.brand.get --help" >&2; exit 2 ;;
  esac
done

SKILL_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(git rev-parse --show-toplevel)"

node - "$SKILL_DIR" "$REPO_ROOT" <<'NODE'
const fs = require('fs');
const path = require('path');
const [skillDir, repoRoot] = process.argv.slice(2);
const { BRAND_AT, getBrandOfRepo, asBrandBranches } = require(path.join(skillDir, 'roadmap.brand.js'));
// a throw not named here reaches a human with a class, never as a raw stack
process.on('uncaughtException', (e) => { process.stderr.write(`💥 MalfunctionError: ${String((e && e.message) || e).split('\n')[0]}\n`); process.exit(1); });

// the brand the file declares; an absent file declares none
const found = getBrandOfRepo({ repoRoot });
if (found.defect) {
  process.stderr.write(`✋ ConstraintError: ${BRAND_AT}: ${found.defect.msg}\n   └─ fix: ${found.defect.fix}\n`);
  process.exit(2);
}
const brand = found.brand || {};
const template = fs.readFileSync(path.join(skillDir, '../roadmap.template.html'), 'utf8');
process.stdout.write([
  '🦫 dam fine',
  '',
  '🏮 roadmap.brand.get',
  `   ├─ file: ${BRAND_AT}${found.brand ? '' : ' (absent: every default)'}`,
  ...asBrandBranches({ before: brand, after: brand, template }),
  '   └─ set a color or a font: rhx roadmap.brand.set --help',
  '',
].join('\n'));
NODE
