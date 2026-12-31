#!/usr/bin/env bash
######################################################################
# .what = set the roadmap's progress from its source: read each task's tree
#         and pull, with no brain, and post what moved as a new roadmap content
#         version
#
# .why  = a shepherd reads each task at its source; the stone each route
#         is at sits in that route's own files, so the read is a tool,
#         never a hand read per tree
#
# usage:
#   rhx roadmap.progress.set --from trees        # plan: print each task's stone
#   rhx roadmap.progress.set --from trees --mode apply   # write vN+1 if a stone moved
#   rhx roadmap.progress.set --content <roadmap.content.vN.json>
#   rhx roadmap.progress.set --clones ~/git      # where local clones live
#
# per task with a `tree: { repo, branch }`:
#   - a local worktree or mirror of the branch, under <clones>/<org>/<repo>,
#     is read first (freshest); else the branch on origin, via git
#   - its bound route is found by the bind flag; its stones by *.stone;
#     the stone it is at is the first one passage.jsonl has not passed
#   - its seat line is bhrain's own route status line render, run on the
#     route dir (a local worktree, else a sparse shallow fetch of the
#     branch into the os temp dir): the exact line the crew's seat shows
#   - its pull is the open one on the branch, else the newest; its status
#     says whose move it is: ready for review · changes asked · approved ·
#     checks red · checks run · draft · merged · closed · no pull yet
#
# guarantee:
#   - --from trees is the default, and the only source so far
#   - reads trees only; writes naught outside this repo
#   - plan by default; apply writes a new content version when a task
#     moved, else once a day, and never overwrites one
#   - a read that faults, even in part, is named, never posted, and retried
#   - exit 0 = read ok · exit 2 = bad input
######################################################################
set -euo pipefail

CONTENT=""
FROM="trees"
MODE="plan"
CLONES="$HOME/git"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --) shift ;;
    --skill|--role|--repo) shift 2 ;;
    --content|--from|--mode|--clones)
      if [[ $# -lt 2 ]]; then
        echo "✋ ConstraintError: $1 lacks its value" >&2
        echo "   └─ fix: rhx roadmap.progress.set --help" >&2
        exit 2
      fi
      case "$1" in
        --content) CONTENT="$2" ;;
        --from) FROM="$2" ;;
        --mode) MODE="$2" ;;
        --clones) CLONES="$2" ;;
      esac
      shift 2 ;;
    --help|-h) awk 'NR > 2 && /^#####/ { exit } NR > 2 { sub(/^# ?/, ""); print }' "$0"; exit 0 ;;
    *) echo "✋ ConstraintError: unknown option: $1" >&2; echo "   └─ fix: rhx roadmap.progress.set --help" >&2; exit 2 ;;
  esac
done

if [[ "$FROM" != "trees" ]]; then
  echo "✋ ConstraintError: --from must be trees, got: $FROM" >&2
  echo "   └─ fix: rhx roadmap.progress.set --from trees" >&2
  exit 2
fi
if [[ "$MODE" != "plan" &&"$MODE" != "apply" ]]; then
  echo "✋ ConstraintError: --mode must be plan or apply, got: $MODE" >&2
  echo "   └─ fix: rhx roadmap.progress.set --mode plan  (or --mode apply)" >&2
  exit 2
fi

SKILL_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(git rev-parse --show-toplevel)"

node - "$SKILL_DIR" "$REPO_ROOT" "$CONTENT" "$MODE" "$CLONES" <<'NODE'
const fs = require('fs');
const path = require('path');
const [skillDir, repoRoot, contentArg, mode, clones] = process.argv.slice(2);
const { asMetaPosted, isDayPostDue, isSeatLineFault, asSeatLineFault, getRepoHeads, getRepoPulls, getTreeRouteStatus, getTreeStatusLine, getTreePullStatus } = require(path.join(skillDir, 'roadmap.progress.set.js'));
const asErrorLine = (e) => (String((e && e.stderr) || '').trim() || String((e && e.message) || e).trim()).split('\n')[0];
(async () => {
const fail = (msg, fix) => {
  process.stderr.write(`✋ ConstraintError: ${msg}\n${fix ? `   └─ fix: ${fix}\n` : ''}`);
  process.exit(2);
};

// the content: given, or the newest roadmap content of the one route that has any
const findContent = () => {
  if (contentArg) return path.isAbsolute(contentArg) ? contentArg : path.join(process.cwd(), contentArg);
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
  if (routes.size === 0) fail('no roadmap.content.vN.json found in any route appendix', 'write the first one; its shape is in howto.render-a-roadmap (role shepherd). or pass --content <file>');
  if (routes.size > 1) fail(`roadmap content found in ${routes.size} routes: ${[...routes].join(', ')}`, 'pass --content <file>');
  return found.sort((a, b) => b.version - a.version)[0].file;
};
const contentPath = findContent();
if (!fs.existsSync(contentPath)) fail(`content file not found: ${path.relative(repoRoot, contentPath)}`, 'pass --content <roadmap.content.vN.json>');
if (mode === 'apply' && !/\.v\d+\.json$/.test(contentPath)) fail(`apply needs a versioned content file, got: ${path.basename(contentPath)}`, 'pass --content <roadmap.content.vN.json>');
const contentText = String(fs.readFileSync(contentPath));
let content;
// roadmap.pulse prints these two as its own, and takes no --content, so neither fix may name that flag
const fixOfContent = `repair ${path.relative(repoRoot, contentPath)}; its shape is in howto.render-a-roadmap (role shepherd)`;
try { content = JSON.parse(contentText); } catch (e) { fail(`content is not json: ${e.message}`, fixOfContent); }
if (!content || !content.meta || !Array.isArray(content.tasks)) fail('content lacks meta or tasks', fixOfContent);

// the slugs the roadmap retired: a route that still cites one owes a sweep
const { asRetiredSlugs } = require(path.join(skillDir, 'roadmap.pulse.alarm.js'));
const roadmapPath = path.join(path.dirname(path.dirname(contentPath)), '4.1.roadmap.yield.md');
let retiredSlugs;
try { retiredSlugs = fs.existsSync(roadmapPath) ? asRetiredSlugs({ roadmapText: String(fs.readFileSync(roadmapPath)) }) : []; } catch (e) {
  if (e && e.name === 'ConstraintError') fail(e.message, `retitle it "## retired slugs" in ${path.relative(repoRoot, roadmapPath)}`);
  throw e;
}
const retiredKey = retiredSlugs.join(',');

// per repo, two reads: every branch head from the git server, every recent pull from github
// a bare repo name draws on the page, but neither git nor gh can be asked of it: it is never read, and its task says why
const isRepoOfOrg = (repo) => /^[^/\s]+\/[^/\s]+$/.test(String(repo));
const repos = [...new Set(content.tasks.filter((t) => t.tree && isRepoOfOrg(t.tree.repo)).reduce((acc, t) => [...acc, t.tree.repo], []))];
const perRepo = repos.reduce((acc, repo) => ({ ...acc, [repo]: { heads: getRepoHeads({ repo }), pulls: getRepoPulls({ repo }) } }), {});

// the last origin read of each branch, kept in the os temp dir: an unmoved head is never read twice
const cacheFile = path.join(require('os').tmpdir(), 'roadmap.progress.set', 'reads.json');
// an advisory cache never takes down a read: a corrupt file costs one extra read
let cache = {};
if (fs.existsSync(cacheFile)) {
  try { cache = JSON.parse(String(fs.readFileSync(cacheFile))); } catch (e) { if (!(e instanceof SyntaxError)) throw e; }
}
const cacheNext = { ...cache };

// read each task's tree
const KEYS = ['stone', 'status', 'passed', 'total', 'source', 'line', 'pushedAt'];
// a new reason for an unread seat line is a move too, so the fix it names is never the last one's
const isRouteMoved = ({ before, route }) => KEYS.some((k) => before[k] !== route[k]) || (before.lineWhy || null) !== (route.lineWhy || null) || JSON.stringify(before.retiredCites || []) !== JSON.stringify(route.retiredCites || []);
const isPullMoved = ({ task, pull }) => ['number', 'head', 'status'].some((k) => ((task.progress && task.progress.pull) || {})[k] !== pull[k]);
const results = [];
let fetched = 0;
for (const task of content.tasks) {
  if (!task.tree) { results.push({ task, skip: 'no tree declared' }); continue; }
  const { repo, branch } = task.tree;
  if (!isRepoOfOrg(repo)) { results.push({ task, fault: `tree.repo ${repo} names no org, so github cannot be asked of it. fix: write it as <org>/<repo> in the roadmap content` }); continue; }
  const before = (task.progress && task.progress.route) || {};
  // the pull beside the route: its number, its link, and whose move it is
  const read = getTreePullStatus({ repoPulls: perRepo[repo].pulls, branch });
  // a pull read that gh refused (logged out, no network, rate limit) overwrites no posted pull record: keep the prior read, name the fault
  if (read.refused) { results.push({ task, fault: read.why }); continue; }
  const pull = read.found ? { number: read.number, url: read.url, head: read.head || null, status: read.status } : { number: null, url: null, status: read.why };
  const key = `${repo}#${branch}`;
  const got = getTreeRouteStatus({ clones, repo, branch, heads: perRepo[repo].heads.heads, headsFault: perRepo[repo].heads.fault, prior: cache[key] && cache[key].retired === retiredKey ? cache[key] : null, pullStatus: pull.status, retiredSlugs });
  // a transient fault says naught of the route: keep its prior read, and name the fault. the pull is a read of its own, so
  // its move still posts: a crew whose route went unread can still owe a review
  if (got.transient) { results.push({ task, fault: got.why, route: task.progress && task.progress.route, pull, moved: isPullMoved({ task, pull }) }); continue; }
  // an unmoved head keeps its prior read whole: route and seat line both
  if (got.unmoved) {
    const route = got.route;
    results.push({ task, route, pull, moved: isRouteMoved({ before, route }) || isPullMoved({ task, pull }), unmoved: true });
    continue;
  }
  if (got.source === 'origin') fetched++;
  // the exact line the crew's seat shows, from bhrain's own render; a fault leaves it null, named
  let line = null;
  let lineWhy = null;
  let pushedAt = null;
  // a route with no stone yet has no line to show, on the seat or here
  if (got.found && got.total > 0) {
    try { const seat = await getTreeStatusLine({ repoRoot, dir: got.dir, route: got.route, source: got.source, pushedAtIso: got.pushedAtIso }); line = seat.line || null; pushedAt = seat.pushedAt || null; } catch (e) {
      // allowlist: a route that could not be read is named and kept to its own task; every other throw is ours and reaches the top-level catch
      if (!isSeatLineFault(e)) throw e;
      lineWhy = `status line unread: ${asSeatLineFault({ e, dir: got.dir })}`;
    }
  }
  const route = got.found ? { stone: got.stone, status: got.status, passed: got.passed, total: got.total, source: got.source, lastEvent: got.lastEvent, line, lineWhy, pushedAt, retiredCites: got.retiredCites || [] } : { stone: null, status: got.why, passed: 0, total: 0, source: got.source, lastEvent: null, line: null, lineWhy: null, pushedAt: null, retiredCites: [] };
  // only a whole read is kept: one whose seat line went unread is read again by the next pull, moved or not
  if (got.source === 'origin' && got.sha && !lineWhy) cacheNext[key] = { source: 'origin', sha: got.sha, route, retired: retiredKey };
  results.push({ task, route, pull, moved: isRouteMoved({ before, route }) || isPullMoved({ task, pull }) });
}

// the output
const lines = [mode === 'apply' && !results.some((r) => r.fault) ? '🦫 dam fine' : '🦫 chew on it', '', `🏮 roadmap.progress.set --mode ${mode} --content ${path.relative(repoRoot, contentPath)}`];
results.forEach((r, i) => {
  const last = i === results.length - 1;
  const head = `   ${last ? '└─' : '├─'} ${r.task.slug}`;
  if (r.skip) { lines.push(`${head}: ${r.skip}`); return; }
  const pull = r.pull && (r.pull.number ? `#${r.pull.number} ${r.pull.status}` : r.pull.status);
  if (r.fault) { lines.push(`${head}: read faulted, prior read kept${r.moved ? `; pull: ${pull} ✨ moved` : ''}`, `   ${last ? ' ' : '│'}  └─ ${r.fault}`); return; }
  const at = r.route.stone ? `stone ${r.route.passed + 1} of ${r.route.total}, ${r.route.stone}, ${r.route.status}` : r.route.status;
  const seat = r.route.line ? `${r.route.line}${r.route.pushedAt ? ` (as pushed ${r.route.pushedAt})` : ''}` : r.route.lineWhy;
  lines.push(`${head}: ${at} (${r.route.source}); pull: ${pull}${r.moved ? ' ✨ moved' : ''}`);
  if (seat) lines.push(`   ${last ? ' ' : '│'}  └─ ${seat}`);
});
const moved = results.filter((r) => r.moved);
fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
// written to a file of its own, then renamed in: a concurrent run never reads half a cache
const cacheTmp = `${cacheFile}.${process.pid}.tmp`;
fs.writeFileSync(cacheTmp, JSON.stringify(cacheNext));
fs.renameSync(cacheTmp, cacheFile);
const unmoved = results.filter((r) => r.unmoved).length;
lines.push('', `🌱 reads: ${repos.length} ${repos.length === 1 ? 'repo' : 'repos'} (one ls-remote and one pull list each); ${fetched} ${fetched === 1 ? 'head' : 'heads'} fetched, ${unmoved} unmoved and kept`);

// the day of this read, by the local clock, the one roadmap.progress.get counts days by
const at = new Date();
const today = [at.getFullYear(), String(at.getMonth() + 1).padStart(2, '0'), String(at.getDate()).padStart(2, '0')].join('-');
const isDayDue = !moved.length && isDayPostDue({ meta: content.meta, results, today });

// apply: a new version when a route or a pull moved, or on the first whole read of a day
if (mode === 'apply' && (moved.length || isDayDue)) {
  const m = /\.v(\d+)\.json$/.exec(contentPath);
  const next = contentPath.replace(/\.v\d+\.json$/, `.v${Number(m[1]) + 1}.json`);
  if (fs.existsSync(next)) fail(`next version already exists: ${path.relative(repoRoot, next)}`, 'pass --content at the newest version');
  const tasks = content.tasks.reduce((acc, t) => {
    const r = results.find((x) => x.task === t);
    if (!r || !r.moved) return [...acc, t];
    return [...acc, { ...t, progress: { ...(t.progress || {}), route: r.route, pull: r.pull } }];
  }, []);
  // the version in the page header follows the file's version; the post is as of the day of the read
  const meta = asMetaPosted({ meta: content.meta, version: Number(m[1]) + 1, today });
  // 'wx' makes the check and the write one step: a concurrent apply that lost the race refuses, and never clobbers
  try { fs.writeFileSync(next, `${JSON.stringify({ ...content, meta, tasks }, null, 2)}\n`, { flag: 'wx' }); } catch (e) {
    if (e && e.code === 'EEXIST') fail(`next version already exists: ${path.relative(repoRoot, next)}`, 'pass --content at the newest version');
    throw e;
  }
  lines.push('', `🌊 posted: ${path.relative(repoRoot, next)} (${moved.length ? `${moved.length} moved` : 'naught moved; the first read of the day'})`);
}
// a tree that went unread may have moved, so "naught moved" is said only when every read landed
if (mode === 'apply' && !moved.length && !isDayDue) lines.push('', results.some((r) => r.fault) ? '🌊 naught new in what could be read; no new version' : '🌊 naught moved; no new version');
// the apply it names reads the same content and the same clones as this plan
const asArg = (value) => (/^[\w@%+=:,./-]+$/.test(value) ? value : `'${value.split(`'`).join(`'\\''`)}'`);
const flagsGiven = `${contentArg ? ` --content ${asArg(contentArg)}` : ''}${clones !== path.join(process.env.HOME || '', 'git') ? ` --clones ${asArg(clones)}` : ''}`;
if (mode === 'plan' && (moved.length || isDayDue)) lines.push('', `🥥 ${moved.length ? `${moved.length} moved` : 'naught moved; the first read of the day'}; to post: rhx roadmap.progress.set${flagsGiven} --mode apply`);
console.log(lines.join('\n'));
})().catch((e) => { process.stderr.write(`💥 MalfunctionError: ${asErrorLine(e)}\n`); process.exit(1); });
NODE
