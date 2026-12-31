#!/usr/bin/env bash
######################################################################
# .what = get a roadmap's progress: each task that runs behind its laid
#         days, with the ask a shepherd sends its coordinator
#
# .why  = a shepherd chases what runs behind; the eye on a roadmap page
#         misses a stale post and a task with no buffer, so the check is
#         computed, never eyeballed
#
# usage:
#   rhx roadmap.progress.get                          # the newest content, of the one route with any
#   rhx roadmap.progress.get --content <roadmap.content.vN.json>
#   rhx roadmap.progress.get --now 2026-12-03   # pin now; default: this clock
#   rhx roadmap.progress.get --as checkin             # one phone-ready check-in for the coordinator
#   rhx roadmap.progress.get --when hook.onStop       # a one-line reminder; never blocks
#
# flags, per task not yet released:
#   start-late      not begun, past the last day its code could begin and
#                   still release on time
#   shippable-late  past its code days, not yet shippable
#   release-late    past its end, not released
#
# and one, for the whole file:
#   stale           the progress post (meta.asOf) is a day or more old
#
# guarantee:
#   - reads only
#   - the schedule matches roadmap.template.html
#   - a slipped live day prints as the best day left, with the days lost
#   - exit 0 = on time · exit 2 = a flag to chase, or a stale post, or bad
#     input · --when hook.onStop always exits 0
#   - --as checkin exits 0 even with a flag: read its text for what is behind
######################################################################
set -euo pipefail

CONTENT=""
NOW=""
WHEN=""
AS="treestruct"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --) shift ;;
    --skill|--role|--repo) shift 2 ;;
    --content|--now|--when|--as)
      if [[ $# -lt 2 ]]; then
        echo "✋ ConstraintError: $1 lacks its value" >&2
        echo "   └─ fix: rhx roadmap.progress.get --help" >&2
        exit 2
      fi
      case "$1" in
        --content) CONTENT="$2" ;;
        --now) NOW="$2" ;;
        --when) WHEN="$2" ;;
        --as) AS="$2" ;;
      esac
      shift 2 ;;
    --help|-h) awk 'NR > 2 && /^#####/ { exit } NR > 2 { sub(/^# ?/, ""); print }' "$0"; exit 0 ;;
    *) echo "✋ ConstraintError: unknown option: $1" >&2; echo "   └─ fix: rhx roadmap.progress.get --help" >&2; exit 2 ;;
  esac
done

if [[ "$AS" != "treestruct" && "$AS" != "checkin" ]]; then
  echo "✋ ConstraintError: --as must be treestruct or checkin, got: $AS" >&2
  echo "   └─ fix: rhx roadmap.progress.get --as treestruct  (or --as checkin)" >&2
  exit 2
fi
if [[ -n "$WHEN" && "$WHEN" != "hook.onStop" ]]; then
  echo "✋ ConstraintError: --when must be hook.onStop, got: $WHEN" >&2
  echo "   └─ fix: rhx roadmap.progress.get --when hook.onStop" >&2
  exit 2
fi

SKILL_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(git rev-parse --show-toplevel)"

node - "$SKILL_DIR" "$REPO_ROOT" "$CONTENT" "$NOW" "$WHEN" "$AS" <<'NODE'
const fs = require('fs');
const path = require('path');
const [skillDir, repoRoot, contentArg, nowArg, when, asMode] = process.argv.slice(2);
const { getProgressFlags, asDayOfIso, getContentFault, asNowDay, isTaskBegun } = require(path.join(skillDir, 'roadmap.progress.get.js'));
const hook = when === 'hook.onStop';
const fail = (msg, fix) => {
  if (hook) process.exit(0);
  process.stderr.write(`✋ ConstraintError: ${msg}\n${fix ? `   └─ fix: ${fix}\n` : ''}`);
  process.exit(2);
};
// a throw not named above reaches a human with a class, never as a raw stack; the stop hook never blocks
process.on('uncaughtException', (e) => {
  if (hook) process.exit(0);
  process.stderr.write(`💥 MalfunctionError: ${String((e && e.message) || e).split('\n')[0]}\n`);
  process.exit(1);
});
const asAbsolute = (p) => (path.isAbsolute(p) ? p : path.join(process.cwd(), p));

// the content: given, or the newest roadmap content of the one route that has any
const findContent = () => {
  if (contentArg) return asAbsolute(contentArg);
  const behaviorDir = path.join(repoRoot, '.behavior');
  const found = [];
  for (const route of fs.existsSync(behaviorDir) ? fs.readdirSync(behaviorDir) : []) {
    const appendix = path.join(behaviorDir, route, 'appendix');
    if (!fs.existsSync(appendix)) continue;
    for (const name of fs.readdirSync(appendix)) {
      const m = /^roadmap\.content\.v(\d+)\.json$/.exec(name);
      if (m) found.push({ route, version: Number(m[1]), file: path.join(appendix, name) });
    }
  }
  const routes = new Set(found.reduce((acc, f) => [...acc, f.route], []));
  if (routes.size === 0) fail('no roadmap.content.v*.json found under .behavior/*/appendix/', 'write the first one; its shape is in howto.render-a-roadmap (role shepherd). or pass --content <file>');
  if (routes.size > 1) fail(`roadmap content found in ${routes.size} routes: ${[...routes].join(', ')}`, 'pass --content <file>');
  return found.sort((a, b) => b.version - a.version)[0].file;
};
const contentPath = findContent();
if (!fs.existsSync(contentPath)) fail(`content file not found: ${path.relative(repoRoot, contentPath)}`, 'pass --content <roadmap.content.vN.json>');
// the read and the parse are apart, so a read fault is never named as bad json
let contentText;
try { contentText = fs.readFileSync(contentPath, 'utf8'); } catch (e) { fail(`content file unreadable: ${contentPath} (${e.code || e.message})`, 'check the file is a readable file'); }
let content;
try { content = JSON.parse(contentText); } catch (e) { fail(`content is not json: ${e.message}`, `repair ${path.relative(repoRoot, contentPath)}; its shape is in howto.render-a-roadmap (role shepherd)`); }
// the one boundary every shepherd skill shares: a stale schema is a refusal (and a quiet stop hook), never a raw stack
const contentFault = getContentFault({ content, at: path.relative(repoRoot, contentPath) });
if (contentFault) fail(contentFault.msg, contentFault.fix);

// now, as a fractional day from day 0 at local midnight (the same clock the view's now line reads)
// a pinned --now is local midnight, so both sides of the subtraction read one clock, on every host zone
const { asNowOfArg, getOneTaskProgressSpent, getCutover, getCritHead, getCoordinatorAddress } = require(path.join(skillDir, 'roadmap.progress.get.js'));
const at = nowArg ? asNowOfArg({ arg: nowArg }) : new Date();
if (Number.isNaN(at.getTime())) fail(`--now is no date: ${nowArg}`, 'rhx roadmap.progress.get --now 2026-12-03');
const [y0, m0, d0] = content.meta.day0.split('-');
const nowDay = asNowDay({ day0: content.meta.day0, at });

let out;
try { out = getProgressFlags({ content, nowDay }); } catch (e) {
  if (e && e.name === 'ConstraintError') fail(e.message, e.fix);
  throw e;
}

// the coordinator's address: the seat the route's granted charter names, at the clone that last texted from it
const routeDir = path.dirname(path.dirname(contentPath));
const charter = path.join(routeDir, 'charter.granted.shepherd.md');
const charterAddress = fs.existsSync(charter) ? (/phone:\/\/[^\s`)]+/.exec(fs.readFileSync(charter, 'utf8')) || [null])[0] : null;
const phoneDir = path.join(process.cwd(), '.agent/.cache/repo=bhuild/role=dispatcher/skill=phone.text');
// one inbound text's sender and time; a file gone since the dir read is skipped, any other fault is loud
const asInboundText = (file) => {
  let raw; // .note = deliberate mutation: set across a try/catch boundary
  try { raw = fs.readFileSync(file, 'utf8'); } catch (e) {
    if (e && e.code === 'ENOENT') return null;
    process.stderr.write(`💥 MalfunctionError: cannot read phone text ${file}: ${e.message}\n`);
    process.exit(1);
  }
  try { return { from: JSON.parse(raw).from, at: fs.statSync(file).mtimeMs }; } catch (e) {
    process.stderr.write(`💥 MalfunctionError: phone text is not json: ${file}: ${e.message}\n   └─ fix: inspect or remove the file, then rerun\n`);
    process.exit(1);
  }
};
const inbound = (fs.existsSync(phoneDir) ? fs.readdirSync(phoneDir) : []).reduce((acc, clone) => {
  const dir = path.join(phoneDir, clone);
  if (!fs.statSync(dir).isDirectory()) return acc;
  const texts = fs.readdirSync(dir).filter((n) => n.endsWith('.in.json')).reduce((got, n) => {
    const text = asInboundText(path.join(dir, n));
    return text ? [...got, text] : got;
  }, []);
  return [...acc, ...texts];
}, []);
const coordinator = getCoordinatorAddress({ charterAddress, inbound });

// words
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const asDayLabel = (n) => {
  const d = new Date(Date.UTC(Number(y0), Number(m0) - 1, Number(d0)) + n * 86400000);
  return `day ${n}, ${WEEKDAYS[d.getUTCDay()]} ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
};
const asBufferText = (f) => (f.bufferLeft === null ? 'off the live day path' : f.bufferLeft <= 0 ? 'no buffer: each day it slips moves the live day' : `${f.bufferLeft}d of buffer left to the live day`);
const asKindText = (f) => ({
  'release-late': `${f.by.toFixed(1)}d past its end (${asDayLabel(f.due)})`,
  'shippable-late': `its code ran past its code days (to ${asDayLabel(f.due)}), not yet shippable`,
  'start-late': `not begun, ${f.by.toFixed(1)}d past the last day its code could begin and still release on time (${asDayLabel(f.due)})`,
})[f.kind];
// a task in review waits on its reviewer, so its ask names the review
// a pull can be ready while its route is not done: the ask then names both, since each has its own owner
const asAskEnd = ({ review }) => {
  if (!review) return 'what blocks it, and when does it land?';
  if (review.shippable) return `it is shippable, and its pull #${review.pull} waits on review. who reviews it, and by when?`;
  return `its pull #${review.pull} is ready for review, yet its route is ${review.stone ? `at ${review.stone}` : 'not done'}. who reviews it, and what does its route still owe?`;
};
const asAsk = (f) => `${f.slug} ${f.title} runs behind: ${asKindText(f)}; ${asBufferText(f)}. ${asAskEnd(f)}`;
// the cutover, or, in a sliced rollout, the last dispatched release
const cutover = getCutover({ content, laid: out.laid });
const live = out.laid[cutover].end;
// the live day as it can still be: the laid one, or, once its path has slipped, the best day left
const liveBest = live + out.liveSlip;
const nowFloor = Math.floor(Math.max(0, nowDay));
// truncate, never round: at 12.99 a round reads day 13.0 beside the day the floor names
const nowLabel = `day ${(Math.floor(Math.max(0, nowDay) * 10) / 10).toFixed(1)}, ${asDayLabel(nowFloor).split(', ')[1]}`;

// the check-in: one phone-ready text for the coordinator, sent every pulse, flagged or not
if (asMode === 'checkin') {
  // the head of the critical path is computed from buffer, never read from meta.critPath: a typed list
  // goes stale at the first recut
  const crit = getCritHead({ tasks: content.tasks, laid: out.laid, buffer: out.buffer });
  const critTask = crit ? content.tasks.find((t) => t.slug === crit) : null;
  const critSpent = critTask ? getOneTaskProgressSpent({ task: critTask, nowDay, day0: content.meta.day0 }) : null;
  // with no start date posted, a pulled pull or route still shows the work begun (isTaskBegun); say what was read
  const critPull = critTask && ((critTask.progress || {}).pull || {});
  const critBegun = critTask && isTaskBegun(critTask) ? (critPull.number ? `, begun: pull #${critPull.number} ${critPull.status}` : ', begun') : ', not yet begun';
  const critText = critTask ? `the critical path is at ${crit}${critSpent ? `, ${critSpent}d spent of its ${out.laid[crit].end - out.laid[crit].start}d` : critBegun}` : 'the critical path is released';
  const asks = out.flags.reduce((acc, f) => [...acc, `${f.slug} ${f.kind}${f.review ? `, in review (pull #${f.review.pull})` : ''} (${asBufferText(f)})`], []);
  const liveText = out.liveSlip ? `live day slipped ${out.liveSlip}d: laid ${asDayLabel(live)}, now ${asDayLabel(liveBest)} at best` : `live day still ${asDayLabel(live)}`;
  const text = `shepherd check-in, ${nowLabel}: ${liveText}. ${critText}. progress posted ${out.asOf || 'never'}${out.stale ? ' (stale)' : ''}. behind: ${asks.length ? asks.join('; ') : 'none'}. ask: any task status or blocker since my last check-in that I lack?`;
  console.log(text);
  process.exit(0);
}

// the hook: one line, never blocks
if (hook) {
  if (!out.flags.length && !out.stale) process.exit(0);
  const parts = [];
  if (out.stale) parts.push(`progress posted ${out.asOf || 'never'}, post it first`);
  if (out.flags.length) parts.push(`${out.flags.length} behind: ${out.flags.reduce((acc, f) => [...acc, `${f.slug} ${f.kind}`], []).join(', ')}`);
  console.log(`🏮 roadmap.progress.get: ${parts.join('; ')}. chase each with the coordinator: rhx roadmap.progress.get`);
  process.exit(0);
}

// the output
const lines = [];
lines.push(out.flags.length || out.stale ? '🦫 tail slap' : '🦫 dam fine');
lines.push('');
lines.push(`🏮 roadmap.progress.get --content ${path.relative(repoRoot, contentPath)}`);
lines.push(`   ├─ now: ${nowLabel}`);
lines.push(`   ├─ posted: ${out.asOf || 'never'}${out.stale ? ' (stale: post progress before you trust these flags)' : ''}`);
lines.push(`   ├─ live: ${asDayLabel(liveBest)}${out.liveSlip ? ' at best' : ''}, at the end of ${cutover}`);
if (out.liveSlip) lines.push(`   │  └─ slipped ${out.liveSlip}d from ${asDayLabel(live)} as laid: a re-cut is owed`);
if (!out.flags.length) lines.push('   └─ behind: none');
if (out.flags.length) {
  lines.push(`   ├─ behind: ${out.flags.length}`);
  out.flags.forEach((f, i) => {
    const last = i === out.flags.length - 1;
    const stem = last ? '   │     ' : '   │  │  ';
    lines.push(`   │  ${last ? '└─' : '├─'} ${f.slug} ${f.kind}${f.review ? `, in review (pull #${f.review.pull})` : ''}, ${asBufferText(f)}`);
    lines.push(`${stem}├─ laid: ${asDayLabel(f.laid.start)} to ${asDayLabel(f.laid.end)}`);
    if (f.note) lines.push(`${stem}├─ posted: ${f.note}`);
    lines.push(`${stem}└─ ask: ${asAsk(f)}`);
  });
  lines.push('   │');
  lines.push('   └─ chase: one text per ask, to the coordinator');
  if (coordinator) lines.push(`      └─ rhx phone.text set --into ${coordinator} --what '<ask>'`);
  // a down dependency: no address to text, so name the fix
  if (!coordinator) {
    const routeRel = path.relative(repoRoot, routeDir);
    const why = fs.existsSync(charter) ? 'charter.granted.shepherd.md names no phone address' : `charter.granted.shepherd.md is absent from ${routeRel}/`;
    lines.push(`      └─ ✋ no coordinator address: ${why}`);
    lines.push('         └─ fix: ask the sponsor to grant the charter, from charter.outline (role shepherd)');
  }
}
console.log(lines.join('\n'));
process.exit(out.flags.length || out.stale ? 2 : 0);
NODE
