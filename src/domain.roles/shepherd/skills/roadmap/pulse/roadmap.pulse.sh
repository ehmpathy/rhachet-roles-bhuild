#!/usr/bin/env bash
######################################################################
# .what = one shepherd pulse, with no brain: roadmap.progress.set, a
#         render if aught moved, then roadmap.progress.get plus the route
#         and pull reads, to alarm only on what newly owes the shepherd an act
#
# .why  = a shepherd that reads every task each pulse to find what needs
#         it pays a full read for a quiet fleet; the pulse reads at the
#         git server, keeps every unmoved head, and wakes the brain only
#         on a new alarm
#
# usage:
#   rhx roadmap.pulse                  # set, render, get, alarm
#   rhx roadmap.pulse --all            # print every alarm, not only new ones
#   rhx roadmap.pulse --idle-days 3    # days with no push that read idle (default 2)
#   rhx roadmap.pulse --clones ~/git   # where local clones live
#
# alarms, per task not yet released; each is one noun and its status, in the
# order of the least buffer left, then off the live day path:
#
#   the shepherd's own move
#     approval-owed     a stone of its route (vision, blueprint, any) waits at
#                       its approved? judge: the shepherd's to approve
#                       (rule.forbid.subbehavior-gates-parked-on-the-sponsor)
#     review-owed       its pull is ready for review: a first pass is owed
#     feedback-unread   its pull has a review item from a reviewer, newer than the
#                       last pulse read (bots and the logins in env
#                       SHEPHERD_CREW_LOGINS, a comma list, are skipped)
#     merge-unread      its pull merged and it is not yet released: read the last
#                       head and its review threads
#
#   a task that is stuck
#     route-blocked     its route or seat line says blocked
#     route-idle        on origin, no push for --idle-days; with no buffer left,
#                       by noon of the day after its last push
#     checks-red        its pull has a red check
#     slugs-retired     its route still cites a slug the roadmap retired
#     upstream-stalled  a task other tasks wait on is blocked, mid-rebase, red,
#                       or idle: it alarms again each day it stands
#     merge-premature   it is ready for review before a task it builds on merged
#
#   a phase that slipped, as roadmap.progress.get flags it
#     start-late · shippable-late · release-late
#
# guarantee:
#   - reads trees at the git server: one ls-remote and one pull list per
#     repo; a head unmoved since the last pulse is never fetched again
#   - posts a new version when a route or pull moved, else once a day;
#     renders the newest if its page is absent; overwrites naught. a
#     repo's first render also writes its default brand file
#   - a failed render, a kept read, an unread seat line or review is named (🟡)
#     and silences no other alarm, so an outage never quiets a late task
#   - needs `rhx` on the PATH, for the render
#   - sends naught: each alarm names the act, the shepherd sends it
#   - the alarm keys of each pulse are kept in the os temp dir, so an
#     unchanged alarm alarms once; a stall or a slip alarms again each
#     day it stands; --all keeps none
#   - exit 0 = no new alarm · exit 2 = a new alarm, or bad input ·
#     exit 1 = a read malfunction
######################################################################
set -euo pipefail

CLONES="$HOME/git"
ALL="false"
IDLE_DAYS="2"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --) shift ;;
    --skill|--role|--repo) shift 2 ;;
    --clones|--idle-days)
      if [[ $# -lt 2 ]]; then
        echo "✋ ConstraintError: $1 lacks its value" >&2
        echo "   └─ fix: rhx roadmap.pulse --help" >&2
        exit 2
      fi
      if [[ "$1" == "--clones" ]]; then CLONES="$2"; else IDLE_DAYS="$2"; fi
      shift 2 ;;
    --all) ALL="true"; shift ;;
    --help|-h) awk 'NR > 2 && /^#####/ { exit } NR > 2 { sub(/^# ?/, ""); print }' "$0"; exit 0 ;;
    *) echo "✋ ConstraintError: unknown option: $1" >&2; echo "   └─ fix: rhx roadmap.pulse --help" >&2; exit 2 ;;
  esac
done

SKILL_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(git rev-parse --show-toplevel)"

node - "$SKILL_DIR" "$REPO_ROOT" "$CLONES" "$ALL" "$IDLE_DAYS" <<'NODE'
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const [skillDir, repoRoot, clones, all, idleDaysArg] = process.argv.slice(2);
const { getPulseAlarms, asAlarmsRanked, asRetiredSlugMap, asNewAlarms, asReviewFeedback, getReviewFeedbackAlarms } = require(path.join(skillDir, 'roadmap.pulse.alarm.js'));
const fail = (msg, fix) => {
  process.stderr.write(`✋ ConstraintError: ${msg}\n${fix ? `   └─ fix: ${fix}\n` : ''}`);
  process.exit(2);
};
const asMalfunction = (msg) => {
  process.stderr.write(`💥 MalfunctionError: ${msg}\n`);
  process.exit(1);
};
// a throw not named above reaches a human with a class, never as a raw stack
process.on('uncaughtException', (e) => asMalfunction(String((e && e.message) || e).split('\n')[0]));

const idleDays = Number(idleDaysArg);
if (!Number.isFinite(idleDays) || idleDays <= 0) fail(`--idle-days must be a positive number, got: ${idleDaysArg}`, 'rhx roadmap.pulse --idle-days 2');

// the newest roadmap content of the one route that has any
const { getNewestContent, asPageOfContent } = require(path.join(skillDir, '../roadmap.content.js'));
const findContent = () => {
  const { newest, routes } = getNewestContent({ repoRoot });
  if (routes.length === 0) fail('no roadmap.content.<version>.json found in any route appendix', 'write the first one; its shape is in howto.render-a-roadmap (role shepherd)');
  if (routes.length > 1) fail(`roadmap content found in ${routes.length} routes: ${routes.join(', ')}`, 'keep roadmap content in one route per repo');
  return newest;
};

// 1. pull: post a new version if a route or pull moved
const before = findContent();
const pull = spawnSync('bash', [path.join(skillDir, '../progress/roadmap.progress.set.sh'), '--mode', 'apply', '--clones', clones]);
if (pull.error || pull.status === null) asMalfunction(`the pull did not run to an exit: ${(pull.error && pull.error.message) || `signal ${pull.signal}`}`);
if (pull.status !== 0) {
  process.stderr.write(String(pull.stderr) || String(pull.stdout));
  process.exit(pull.status === 2 ? 2 : 1);
}
// whether a version was posted is said once, on the content line
const pullLines = String(pull.stdout).split('\n');
const pullSummary = pullLines.filter((l) => /^🌱/.test(l));
// a read the pull kept from its prior record is named in the output, never read as a quiet fleet: its line, then the child that says why
const asBare = (line) => String(line || '').replace(/^[\s│]*[├└]─ /, '').trim();
const pullFaults = pullLines.reduce((acc, l, i) => (/: read faulted/.test(l) ? [...acc, { head: asBare(l), child: asBare(pullLines[i + 1]) }] : acc), []);
const after = findContent();

// 2. render: the newest version, beside its content, whenever its page is absent
// keyed on the page, never on a moved version, so a render that failed once is retried by the next pulse
let rendered = null;
let brandNew = null;
let renderFault = null;
const page = asPageOfContent({ content: after });
if (!fs.existsSync(page)) {
  const render = spawnSync('rhx', ['roadmap.render.set', '--content', after.file, '--into', page]);
  // a page that fails to draw is named in the output and costs no alarm: the page is derived, the alarms are not
  const asRenderFault = () => {
    if (render.error || render.status === null) return { head: `render did not run to an exit: ${(render.error && render.error.message) || `signal ${render.signal}`}`, child: 'fix: put rhx on the PATH of the process that runs the pulse' };
    // the render's own words: what it refused, and the fix it named
    const words = String(render.stderr || render.stdout).replace(/\u001b\[[0-9;]*m/g, '').split('\n');
    const why = (words.find((l) => /Error: /.test(l)) || '').replace(/^.*?Error: /, '').trim() || `it exited ${render.status}`;
    const again = `fix: rhx roadmap.render.set --content ${path.relative(repoRoot, after.file)} --into ${path.relative(repoRoot, page)}`;
    return { head: `render ${render.status === 2 ? 'refused' : 'failed'}: ${why}`, child: asBare(words.find((l) => /[├└]─ fix: /.test(l))) || again };
  };
  if (render.status === 0) rendered = path.relative(repoRoot, page);
  // the first render in a repo writes its default brand, and says so on a line with a child: relayed here
  const said = String(render.stdout).replace(/\u001b\[[0-9;]*m/g, '').split('\n');
  const brandAt = said.findIndex((l) => /brand: ✨/.test(l));
  if (render.status === 0 && brandAt >= 0) brandNew = { head: asBare(said[brandAt]), child: asBare(said[brandAt + 1]) };
  if (render.status !== 0) renderFault = asRenderFault();
}

// 3. alarms: the route and pull reads, plus the check's behind flags
// the read and the parse are apart, so a read fault is never named as bad json
let contentText;
try { contentText = fs.readFileSync(after.file, 'utf8'); } catch (e) { asMalfunction(`content file unreadable: ${path.relative(repoRoot, after.file)} (${e.code || e.message})`); }
let content;
try { content = JSON.parse(contentText); } catch (e) { fail(`content is not json: ${e.message}`, `repair ${path.relative(repoRoot, after.file)}; its shape is in howto.render-a-roadmap (role shepherd)`); }
const { getProgressFlags, getContentFault, asNowDay } = require(path.join(skillDir, '../progress/roadmap.progress.get.js'));
// the one boundary every shepherd skill shares: the same file draws the same refusal from each
const contentFault = getContentFault({ content, at: path.relative(repoRoot, after.file) });
if (contentFault) fail(contentFault.msg, contentFault.fix);
// a stone at its approval is told by the seat line alone, so a task whose line went unread is named, never read as quiet
const seatFaults = content.tasks.reduce((acc, task) => {
  const route = (task.progress || {}).route || {};
  if (!route.lineWhy || !route.stone || (task.progress || {}).released) return acc;
  return [...acc, { head: `${task.slug}: its seat line went unread, so a stone that waits at its approval raises no alarm`, child: String(route.lineWhy).replace(/^status line unread:? /, '') }];
}, []);
const nowDay = asNowDay({ day0: content.meta.day0, at: new Date() });
let flags;
let bufferLeft;
try { ({ flags, bufferLeft } = getProgressFlags({ content, nowDay })); } catch (e) {
  // a content fault the caller fixes (a wait out of order) is a constraint; any other throw is ours
  if (e && e.name === 'ConstraintError') fail(e.message, e.fix);
  process.stderr.write(`💥 MalfunctionError: ${String((e && e.message) || e).split('\n')[0]}\n`);
  process.exit(1);
}
// the roadmap beside the content lists each retired slug and the slug that now names its work. the
// table's old title never reaches here: the set in step 1 refuses it, and this pulse exits with it
const roadmapPath = path.join(path.dirname(path.dirname(after.file)), '4.1.roadmap.yield.md');
const retiredMap = fs.existsSync(roadmapPath) ? asRetiredSlugMap({ roadmapText: String(fs.readFileSync(roadmapPath)) }) : {};
// the review feedback on each task's pull: its review comments, reviews, and pull comments
// (rule.require.absorb-each-review-lesson-into-the-blueprint); a read that fails is named, never a silent
// zero, and costs no other alarm: a github outage leaves the late tasks late
const crewLogins = String(process.env.SHEPHERD_CREW_LOGINS || '').split(',').reduce((acc, s) => (s.trim() ? [...acc, s.trim()] : acc), []);
const ghPages = (route) => {
  const res = spawnSync('gh', ['api', '--method', 'GET', route, '--paginate', '--jq', '.[] | @json'], { maxBuffer: 64 * 1024 * 1024 });
  if (res.error || res.status !== 0) return { fault: String((res.error && res.error.message) || res.stderr).trim().split('\n')[0] || `gh exited ${res.status}`, items: [] };
  return { fault: null, items: String(res.stdout).split('\n').filter((l) => l.trim()).reduce((acc, l) => [...acc, JSON.parse(l)], []) };
};
const { feedbackByTask, reviewFaults } = content.tasks.reduce((acc, task) => {
  const repo = (task.tree || {}).repo;
  const pull = (task.progress || {}).pull || {};
  if (!repo || !pull.number || pull.status === 'closed' || (task.progress || {}).released) return acc;
  const comments = ghPages(`repos/${repo}/pulls/${pull.number}/comments`);
  const reviews = ghPages(`repos/${repo}/pulls/${pull.number}/reviews`);
  const words = ghPages(`repos/${repo}/issues/${pull.number}/comments`);
  const fault = comments.fault || reviews.fault || words.fault;
  if (fault) return { ...acc, reviewFaults: [...acc.reviewFaults, { slug: task.slug, number: pull.number, why: fault }] };
  const items = [
    ...comments.items.reduce((a, c) => [...a, { exid: `c${c.id}`, user: c.user && c.user.login, at: c.created_at, body: c.body }], []),
    // the github field that names a review's verdict is its external name
    ...reviews.items.reduce((a, r) => [...a, { exid: `r${r.id}`, user: r.user && r.user.login, at: r.submitted_at, body: r.body, verdict: r.state }], []),
    ...words.items.reduce((a, c) => [...a, { exid: `i${c.id}`, user: c.user && c.user.login, at: c.created_at, body: c.body }], []),
  ];
  return { ...acc, feedbackByTask: { ...acc.feedbackByTask, [task.slug]: asReviewFeedback({ items, crewLogins }) } };
}, { feedbackByTask: {}, reviewFaults: [] });
const alarms = asAlarmsRanked({ alarms: [...getPulseAlarms({ content, nowDay, flags, idleDays, retiredMap, bufferLeft }), ...getReviewFeedbackAlarms({ content, feedbackByTask })], bufferLeft });

// 4. dedupe: only a key unseen last pulse is new
// one keys file per repo root, so two repos on one host never share alarm keys
const repoSlug = require('crypto').createHash('sha256').update(repoRoot).digest('hex').slice(0, 12);
const keysFile = path.join(os.tmpdir(), 'roadmap.pulse', `alarms.${repoSlug}.json`);
// a corrupt keys file is a cache fault, not a verdict: the alarms are re-raised once, and rewritten below
let priorKeys = [];
if (fs.existsSync(keysFile)) {
  try { priorKeys = JSON.parse(fs.readFileSync(keysFile, 'utf8')); } catch (e) { if (!(e instanceof SyntaxError)) throw e; }
  if (!Array.isArray(priorKeys)) priorKeys = [];
}
const fresh = asNewAlarms({ alarms, priorKeys });
// a task whose reviews went unread keeps its feedback keys, so old feedback never alarms twice over an outage
const keysKept = priorKeys.filter((key) => reviewFaults.some((f) => String(key).startsWith(`${f.slug}:feedback-unread:`)));
// --all is a read: it keeps no keys, so a human's look between two ticks never marks an alarm as seen
if (all !== 'true') {
  fs.mkdirSync(path.dirname(keysFile), { recursive: true });
  // written to a file of its own, then renamed in: a concurrent pulse never reads half a file
  const keysTmp = `${keysFile}.${process.pid}.tmp`;
  fs.writeFileSync(keysTmp, JSON.stringify(alarms.reduce((acc, a) => [...acc, a.key], keysKept)));
  fs.renameSync(keysTmp, keysFile);
}

// the output
const shown = all === 'true' ? alarms : fresh;
const lines = [fresh.length ? '🦫 tail slap' : '🦫 dam fine', '', `🏮 roadmap.pulse${all === 'true' ? ' --all' : ''}`];
lines.push(`   ├─ content: ${path.relative(repoRoot, after.file)}${after.version !== before.version ? ` (new, was ${before.version})` : ' (unchanged)'}`);
if (rendered) lines.push(`   ├─ rendered: ${rendered}`);
if (brandNew) lines.push(`   ├─ ${brandNew.head}`, `   │  └─ ${brandNew.child}`);
// each fault: what went unread, then why on a child of its own
const faults = [
  ...(renderFault ? [renderFault] : []),
  ...pullFaults,
  ...seatFaults,
  ...reviewFaults.reduce((acc, f) => [...acc, { head: `${f.slug}: the reviews of pull #${f.number} went unread, and the next pulse reads them`, child: f.why }], []),
];
faults.forEach((f) => lines.push(`   ├─ 🟡 ${f.head}`, `   │  └─ ${f.child}`));
pullSummary.forEach((l) => lines.push(`   ├─ ${l.replace(/^🌱 /, '')}`));
// the alarms, each under the label that counts them, with its act as its child
const isPartRead = pullFaults.length + seatFaults.length + reviewFaults.length > 0;
const quietText = all === 'true' ? 'none' : isPartRead ? 'naught new in what could be read' : 'naught new: no act owed this pulse';
const seenBefore = alarms.length - shown.length;
const branches = [
  ...shown.reduce((acc, a) => [...acc, { head: `${a.slug} ${a.kind}${all === 'true' && fresh.includes(a) ? ' ✨ new' : ''}: ${a.why}`, child: `act: ${a.act}` }], []),
  ...(shown.length ? [] : [{ head: quietText, child: null }]),
  ...(seenBefore ? [{ head: `${seenBefore} seen before: rhx roadmap.pulse --all`, child: null }] : []),
];
lines.push(`   └─ alarms: ${alarms.length} in all, ${fresh.length} new`);
branches.forEach((b, i) => {
  const last = i === branches.length - 1;
  lines.push(`      ${last ? '└─' : '├─'} ${b.head}`);
  if (b.child) lines.push(`      ${last ? ' ' : '│'}  └─ ${b.child}`);
});
console.log(lines.join('\n'));
process.exit(fresh.length ? 2 : 0);
NODE
