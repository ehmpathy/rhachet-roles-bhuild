#!/usr/bin/env bash
######################################################################
# .what = render a roadmap page: inline a json content file into the
#         roadmap page template, one self-contained html page
#
# .why  = the template carries no roadmap; a change to the roadmap is a change
#         to the content file alone, so any roadmap renders the same page.
#         the content is inlined, never fetched, so the page opens from
#         file:// with no server
#
# usage:
#   rhx roadmap.render.set --content roadmap.content.<version>.json --into roadmap.<version>.html
#   rhx roadmap.render.set --help
#   rhx roadmap.render.get --open    # then see the newest page in your browser
#
# options:
#   --content   the json content file (required, within the repo); it carries
#               meta (title, what, version, roadmap, rollout, day0, critPath),
#               decisions, majors, minors, and tasks (slug, title, repo, size,
#               waits, calls, steps), each wait a [task slug, build|prove, ...]
#               meta.what says what the whole behavior brings, for the header;
#               meta.version is the day it was written, then its iteration, e.g.
#               v2026.12.01.n008; its file is roadmap.content.<version>.json;
#               meta.roadmap is { name, source, tree: { repo, branch } }, the
#               stone the roadmap lives in, linked from the header
#   --into      the html page to write (required, within the repo); refuses
#               to overwrite a page unless --idem upsert
#   --idem      findsert (default: refuse an extant page) | upsert
#
# brand:
#   each repo sets its own colors, fonts, and logo:
#     rhx roadmap.brand.get           # the brand as it is now
#     rhx roadmap.brand.set --help    # every color, font, and logo, with examples
#   the brand is .agent/.config/repo=bhuild/role=shepherd/roadmap.brand.json. the first
#   render in a repo writes the default there, and says so: change it, then commit it
#
# guarantee:
#   - the content must parse as json and carry meta, decisions, majors,
#     minors, tasks; else exit 2, with the absent key named
#   - every wait and call names a task or decision the content declares,
#     and each task follows every task it waits on; else exit 2
#   - when meta.built is set, meta.day0 must be the day after it; else exit 2.
#     a roadmap whose day 0 was laid before that rule names why in
#     meta.day0Exempt (a non-empty string), and the check is skipped
#   - optional progress (meta.asOf, task.progress) must carry yyyy-mm-dd
#     dates in order, started <= shippable <= released; else exit 2
#   - size, tree, and laid, where declared, take their shape, and the laid
#     dates match the schedule the page derives; else exit 2
#   - a task's status (queued, started, shippable, released) is computed from
#     its progress; a typed one, or a key by its old name, is refused with
#     the fix named; else exit 2
#   - a sliced rollout (meta.rollout.cutover null) is allowed; a cutover,
#     where named, is a declared task
#   - a brand with an unknown key or a malformed value is refused, with the
#     fix named; else exit 2
#   - writes the page, plus the brand file where the repo has none; an extant
#     brand file is read, never written
#   - the page carries its content and its logo; its fonts are linked, and with
#     no network they fall back to the system ones
#   - never writes outside the repo; a prior version is never overwritten
#     by default
######################################################################
set -euo pipefail

CONTENT=""
INTO=""
IDEM="findsert"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --) shift ;;
    --skill|--role|--repo) shift 2 ;;
    --content|--into|--idem)
      if [[ $# -lt 2 ]]; then
        echo "✋ ConstraintError: $1 lacks its value" >&2
        echo "   └─ fix: rhx roadmap.render.set --help" >&2
        exit 2
      fi
      case "$1" in
        --content) CONTENT="$2" ;;
        --into) INTO="$2" ;;
        --idem) IDEM="$2" ;;
      esac
      shift 2 ;;
    --help|-h) awk 'NR > 2 && /^#####/ { exit } NR > 2 { sub(/^# ?/, ""); print }' "$0"; exit 0 ;;
    *) echo "✋ ConstraintError: unknown option: $1" >&2; echo "   └─ fix: rhx roadmap.render.set --help" >&2; exit 2 ;;
  esac
done

# validate the inputs
if [[ -z "$CONTENT" || -z "$INTO" ]]; then
  echo "✋ ConstraintError: --content and --into are both required" >&2
  echo "   └─ fix: rhx roadmap.render.set --content <x.json> --into <y.html>" >&2
  exit 2
fi
if [[ ! -f "$CONTENT" ]]; then
  echo "✋ ConstraintError: content file not found: $CONTENT" >&2
  echo "   └─ fix: pass --content roadmap.content.<version>.json" >&2
  exit 2
fi
if [[ "$IDEM" != "findsert" && "$IDEM" != "upsert" ]]; then
  echo "✋ ConstraintError: --idem must be findsert or upsert, got: $IDEM" >&2
  echo "   └─ fix: rhx roadmap.render.set --content $CONTENT --into $INTO --idem findsert  (or --idem upsert)" >&2
  exit 2
fi
if [[ -f "$INTO" && "$IDEM" == "findsert" ]]; then
  echo "✋ ConstraintError: page already present: $INTO" >&2
  echo "   └─ fix: render into a new version, or pass --idem upsert to overwrite it" >&2
  exit 2
fi

# stay within the repo
# both sides follow symlinks (pwd -P): git reports the physical toplevel, so a path
# reached through a symlink would else read as outside the repo
REPO_ROOT="$(cd "$(git rev-parse --show-toplevel)" && pwd -P)"
if [[ ! -d "$(dirname "$INTO")" ]]; then
  echo "✋ ConstraintError: directory not found: $(dirname "$INTO")" >&2
  echo "   └─ fix: make the directory first, or pass --into a page beside the content" >&2
  exit 2
fi
FIX_CONTENT="copy the content into this repo's route appendix, then render from there"
FIX_INTO="pass --into a page beside the content, in this repo's route appendix"
for P in "$CONTENT" "$INTO"; do
  ABS="$(cd "$(dirname "$P")" && pwd -P)/$(basename "$P")"
  FIX="$FIX_CONTENT"
  if [[ "$P" == "$INTO" ]]; then FIX="$FIX_INTO"; fi
  case "$ABS" in
    "$REPO_ROOT"/*) : ;;
    *) echo "✋ ConstraintError: path must be within the repo: $P" >&2; echo "   └─ fix: $FIX" >&2; exit 2 ;;
  esac
done

SKILL_DIR="$(cd "$(dirname "$0")" && pwd)"

# inline the content and the brand: validate each shape, escape '<' so no content can close the html tag, then fill the slots
node - "$SKILL_DIR" "$CONTENT" "$INTO" "$IDEM" "$REPO_ROOT" <<'NODE'
const fs = require('fs');
const path = require('path');
const [skillDir, contentPath, into, idem, repoRoot] = process.argv.slice(2);
const template = path.join(skillDir, '../roadmap.template.html');
const { BRAND_AT, BRAND_DEFAULT, getBrandOfRepo, setBrandOfRepo, asBrandHtml, asLogoUri } = require(path.join(skillDir, '../brand/roadmap.brand.js'));
const { getContentVersionFault } = require(path.join(skillDir, '../roadmap.content.js'));
const { getOldKeyFault, getTaskStatus, getWaitFault } = require(path.join(skillDir, '../progress/roadmap.progress.get.js'));
const fail = (msg) => { process.stderr.write(`✋ ConstraintError: ${msg}\n`); process.exit(2); };
// a throw not named above reaches a human with a class, never as a raw stack
process.on('uncaughtException', (e) => { process.stderr.write(`💥 MalfunctionError: ${String((e && e.message) || e).split('\n')[0]}\n`); process.exit(1); });
// the read and the parse are apart, so a read fault is never named as bad json
let contentText;
try { contentText = fs.readFileSync(contentPath, 'utf8'); } catch (e) { fail(`content file unreadable: ${contentPath} (${e.code || e.message})\n   └─ fix: check the file is a readable file`); }
let content;
try { content = JSON.parse(contentText); } catch (e) { fail(`content is not json: ${e.message}\n   └─ fix: repair the content file, or pass a valid roadmap.content.<version>.json`); }
for (const key of ['meta', 'decisions', 'majors', 'minors', 'tasks']) if (!(key in content)) fail(`content lacks key: ${key}\n   └─ fix: add ${key} to the content file; its shape is in howto.render-a-roadmap (role shepherd)`);
for (const key of ['title', 'version', 'roadmap', 'rollout', 'day0', 'critPath']) if (!(key in content.meta)) fail(`content.meta lacks key: ${key}\n   └─ fix: add ${key} to content.meta`);
const versionFault = getContentVersionFault({ version: content.meta.version, file: contentPath });
if (versionFault) fail(`${versionFault.msg}\n   └─ fix: ${versionFault.fix}`);
// the header says what the whole behavior brings, and links the stone the roadmap lives in
const isText = (value) => typeof value === 'string' && value.trim() !== '';
if (!isText(content.meta.what)) fail('content.meta.what must say what the whole behavior brings, as one line of text\n   └─ fix: add it, e.g. "every surfer gets a text the day before a lesson"; never a status');
const { name, source, tree } = content.meta.roadmap || {};
if (!isText(name) || !isText(source) || !tree || !/^[\w.-]+\/[\w.-]+$/.test(tree.repo) || !isText(tree.branch)) fail('content.meta.roadmap must be { name, source, tree: { repo, branch } }, so the page can link its stone\n   └─ fix: name the stone, its path from the repo root, its repo as <org>/<repo>, and its branch');
// a key by its old name is refused, so content written for an older template never draws as undefined
const oldKeyFault = getOldKeyFault({ content });
if (oldKeyFault) fail(`${oldKeyFault.msg}\n   └─ fix: ${oldKeyFault.fix}`);
const isoDate = /^\d{4}-\d{2}-\d{2}$/;
// day 0 is the day after the roadmap is built (rule.require.day0-is-tomorrow). a roadmap whose day 0 was laid before the rule
// names why in meta.day0Exempt, a non-empty string, and keeps its day 0: a day 0 never floats within a delivery
if ('day0Exempt' in content.meta && (typeof content.meta.day0Exempt !== 'string' || !content.meta.day0Exempt.trim())) fail('content.meta.day0Exempt must name why, as a non-empty string\n   └─ fix: name why day 0 was laid before the rule, or drop day0Exempt');
if ('built' in content.meta && !content.meta.day0Exempt) {
  const [y, m, d] = content.meta.built.split('-');
  const next = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d) + 1));
  const pad = (n) => String(n).padStart(2, '0');
  const dayAfterBuilt = `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`;
  if (content.meta.day0 !== dayAfterBuilt) fail(`meta.day0 ${content.meta.day0} is not the day after meta.built ${content.meta.built}\n   ├─ fix: set meta.day0 to ${dayAfterBuilt} (rule.require.day0-is-tomorrow)\n   └─ or, for a roadmap whose day 0 was laid before that rule: set meta.day0Exempt to why`);
}
if ('asOf' in content.meta && !isoDate.test(content.meta.asOf)) fail(`content.meta.asOf ${content.meta.asOf} is no yyyy-mm-dd date\n   └─ fix: write it as yyyy-mm-dd, e.g. 2026-12-03`);
const seen = new Set();
const decisionSlugs = new Set(content.decisions.map((d) => d.slug));
// directional work (a major marked directional) is never dispatched: no dispatched task waits on it, and no critical path or cutover names it
const directionalMajors = new Set(content.majors.reduce((acc, m) => (m.directional ? [...acc, m.slug] : acc), []));
const asMajorOfTask = (slug) => String(slug).split('.')[0];
const isDirectional = (slug) => directionalMajors.has(asMajorOfTask(slug));
for (const task of content.tasks) {
  for (const key of ['waits', 'calls']) if (!Array.isArray(task[key])) fail(`${task.slug} lacks ${key}\n   └─ fix: add ${key}: [] to the task`);
  for (const [ref, kind] of task.waits) {
    if (seen.has(ref) && isDirectional(ref) && !isDirectional(task.slug)) fail(`${task.slug} is dispatched work but waits on ${ref}, which is directional work\n   └─ fix: drop the wait, or promote the directional major first (rule.require.directional-work-marked-and-undispatched)`);
    if (!seen.has(ref)) {
      const waitFault = getWaitFault({ tasks: content.tasks, slug: task.slug, ref });
      fail(`${waitFault.msg}\n   └─ fix: ${waitFault.fix}`);
    }
    if (kind !== 'build' && kind !== 'prove') fail(`${task.slug} waits on ${ref} with kind ${kind}\n   └─ fix: use build or prove as the kind of each wait`);
  }
  for (const call of task.calls) if (!decisionSlugs.has(call)) fail(`${task.slug} calls ${call}, which is no declared decision\n   └─ fix: declare ${call} in content.decisions, or drop the call`);
  // progress is optional: { started, shippable, released } as iso dates or null, in that order, plus a note
  if (task.progress) {
    if (!content.meta.asOf) fail(`${task.slug} posts progress, but content.meta.asOf is absent\n   └─ fix: set content.meta.asOf to the date the progress was posted`);
    const p = task.progress;
    const marks = [p.started ?? null, p.shippable ?? null, p.released ?? null];
    for (const m of marks) if (m !== null && !isoDate.test(m)) fail(`${task.slug} progress date ${m} is no yyyy-mm-dd date\n   └─ fix: write it as yyyy-mm-dd, or null a mark not yet reached`);
    for (let i = 1; i < marks.length; i++) if (marks[i] !== null && (marks[i - 1] === null || marks[i] < marks[i - 1])) fail(`${task.slug} progress marks must run started <= shippable <= released, each after the one before\n   └─ fix: order the progress dates, or null a mark not yet reached`);
    if (marks[0] !== null && marks[0] < content.meta.day0) fail(`${task.slug} started ${marks[0]}, before day 0 (${content.meta.day0})\n   └─ fix: set progress.started to day 0 or later`);
  }
  seen.add(task.slug);
}
// a sliced rollout has no cutover (null); a cutover rollout names one declared task
const cutover = content.meta.rollout.cutover;
for (const slug of [...content.meta.critPath, ...(cutover === null ? [] : [cutover])]) if (isDirectional(slug)) fail(`${slug} is directional work, so the critical path and the cutover cannot name it\n   └─ fix: name dispatched work alone; the last day and the critical path read dispatched work only`);
if (cutover !== null && !seen.has(cutover)) fail(`meta.rollout.cutover ${cutover} is no declared task\n   └─ fix: set meta.rollout.cutover to a task slug in content.tasks, or null for a sliced rollout`);
for (const task of content.tasks) {
  // size: [code days, ship days], whole numbers
  if (!Array.isArray(task.size) || task.size.length !== 2 || !task.size.every((n) => Number.isInteger(n) && n >= 0)) fail(`${task.slug}.size must be [code days, ship days], whole numbers\n   └─ fix: set size to two whole numbers, e.g. [2, 1]`);
  // tree: the worktree a crew works the task in; null while no crew works it. its repo is the task's repo, bare or as <org>/<repo>
  if (task.tree == null) continue;
  if (typeof task.tree.repo !== 'string' || typeof task.tree.branch !== 'string' || !task.tree.branch) fail(`${task.slug}.tree must be null, or { repo, branch }\n   └─ fix: name both the repo and the branch, or set tree to null until a crew works the task`);
  // either side may be bare or <org>/<repo>: the repo name, the last segment, must match
  if (task.tree.repo.split('/').pop() !== String(task.repo).split('/').pop()) fail(`${task.slug}.tree.repo ${task.tree.repo} differs from its repo ${task.repo}\n   └─ fix: name the repo of the task, bare or as <org>/<repo>`);
}
// laid: optional { start, end } iso dates; where declared, they match the schedule the page derives
if (!isoDate.test(content.meta.day0)) fail(`meta.day0 ${content.meta.day0} is no yyyy-mm-dd date\n   └─ fix: write it as yyyy-mm-dd, e.g. 2026-12-03`);
const asUtcMs = (iso) => { const [y, m, d] = iso.split('-'); return Date.UTC(Number(y), Number(m) - 1, Number(d)); };
const asDayOfIso = (iso) => Math.round((asUtcMs(iso) - asUtcMs(content.meta.day0)) / 86400000);
const asIsoOfDay = (n) => {
  const at = new Date(asUtcMs(content.meta.day0) + n * 86400000);
  const pad = (k) => String(k).padStart(2, '0');
  return `${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())}`;
};
const laid = {};
const asLatest = (task, kind) => task.waits.filter(([, k]) => k === kind).reduce((best, [ref]) => Math.max(best, laid[ref].end), 0);
for (const task of content.tasks) {
  const [code, release] = task.size;
  // a task added (addedAt) or re-laid (relaidAt) in delivery starts no earlier than that day
  const notBefore = [task.addedAt, task.relaidAt].filter(Boolean).reduce((best, iso) => Math.max(best, asDayOfIso(iso)), 0);
  const start = Math.max(asLatest(task, 'build'), notBefore);
  const relStart = Math.max(start + code, asLatest(task, 'prove'));
  laid[task.slug] = { start: code === 0 ? relStart : start, end: relStart + release };
}
for (const task of content.tasks) {
  if (!('laid' in task)) continue;
  const want = { start: asIsoOfDay(laid[task.slug].start), end: asIsoOfDay(laid[task.slug].end) };
  if (task.laid?.start !== want.start || task.laid?.end !== want.end) fail(`${task.slug}.laid is ${JSON.stringify(task.laid)}, but its size and waits derive ${JSON.stringify(want)}\n   └─ fix: set laid to that, or drop it`);
}
// each task's status, computed here from its progress, so the page and the check read one answer
const contentDrawn = { ...content, tasks: content.tasks.reduce((acc, task) => [...acc, { ...task, status: getTaskStatus(task) }], []) };
// the brand: the repo's own colors, fonts, and logo; a repo with none yet draws in the default, written below as its own
const branded = getBrandOfRepo({ repoRoot });
if (branded.defect) fail(`${BRAND_AT}: ${branded.defect.msg}\n   └─ fix: ${branded.defect.fix}`);
const brand = branded.brand || BRAND_DEFAULT;
const html = fs.readFileSync(template, 'utf8');
// the template's version is that of the package it ships in: the nearest package.json above its real path
const getPackageVersion = (dir) => {
  const file = path.join(dir, 'package.json');
  if (fs.existsSync(file)) return `v${JSON.parse(fs.readFileSync(file, 'utf8')).version}`;
  if (path.dirname(dir) === dir) throw new Error('no package.json above the template; reinstall rhachet-roles-bhuild');
  return getPackageVersion(path.dirname(dir));
};
// each slot and what fills it, the content last, so no text of the content is ever read as a slot
const slots = [
  ['<!--__ROADMAP_BRAND__-->', asBrandHtml({ brand })],
  ['__ROADMAP_LOGO__', asLogoUri({ brand, repoRoot })],
  ['__ROADMAP_TEMPLATE_VERSION__', getPackageVersion(path.dirname(fs.realpathSync(template)))],
  ['__ROADMAP_CONTENT__', JSON.stringify(contentDrawn).replace(/</g, '\\u003c')],
];
// the template ships with this skill, so a bad slot is the package's fault, never the caller's
for (const [slot] of slots) if (html.split(slot).length !== 2) throw new Error(`the template must carry exactly one ${slot} slot; reinstall rhachet-roles-bhuild`);
// findsert writes with flag wx, so check and write are one step: a render that races loses loud, never clobbers
try {
  fs.writeFileSync(into, slots.reduce((page, [slot, fill]) => page.replace(slot, () => fill), html), { flag: idem === 'findsert' ? 'wx' : 'w' });
} catch (e) {
  if (e.code === 'EEXIST') fail(`page already present: ${into}\n   └─ fix: render into a new version, or pass --idem upsert to overwrite it`);
  throw e;
}
// the first render in a repo leaves the default brand behind as the repo's own file, so its options are in plain view
if (!branded.brand) setBrandOfRepo({ repoRoot, brand: BRAND_DEFAULT });
process.stdout.write([
  '🦫 dam fine',
  '',
  `🏮 roadmap.render.set --content ${contentPath} --into ${into}`,
  '   ├─ template: roadmap.template.html',
  ...(branded.brand ? [`   ├─ brand: ${BRAND_AT}`] : [
    `   ├─ brand: ✨ findserted the default: ${BRAND_AT}`,
    '   │  └─ to make it your own: rhx roadmap.brand.set --help. commit the file either way',
  ]),
  `   ├─ wrote: ${into}`,
  `   └─ see it: rhx roadmap.render.get --page ${into} --open`,
  '',
].join('\n'));
NODE
