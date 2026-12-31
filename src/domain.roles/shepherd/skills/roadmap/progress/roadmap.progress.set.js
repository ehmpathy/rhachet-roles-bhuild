/**
 * .what = read where each task's route stands, from its tree, with no brain
 * .why = a shepherd reads each task at its source; a hand read per tree per pulse is the step a
 *        tool owes. the route records its own progress:
 *        the bind flag names the route, its *.stone files list the stones, and its passage.jsonl
 *        records each stone's status
 * .note = the tree is read from a local worktree or mirror where one exists (the freshest), else
 *         from the branch on origin, through github's read-only api. it writes to no other repo
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { asContentVersion } = require(path.join(__dirname, '../roadmap.content.js'));

// the bind flag a branch leaves in its bound route: `/` in the branch reads as `.`
const asBindFlagName = (branch) => `.bind.${branch.split('/').join('.')}.flag`;

// the passage statuses that move a stone; all others are review events
const STONE_MOVES = ['arrived', 'blocked', 'passed'];

// a fault this file names itself: its string code tells it from a defect
const asCodedFault = (code, msg) => Object.assign(new Error(msg), { code });

/**
 * .what = one line of a passage record, as its entry
 * .why = a torn line (a rebase cut short leaves its conflict marker) makes the record a part read: a stone
 *        it named would post as not passed. so it throws, and the caller keeps the prior read
 */
const asPassageEntry = ({ line, lineNumber, passageAt }) => {
  let entry = null;
  try { entry = JSON.parse(line); } catch (e) { if (!(e instanceof SyntaxError)) throw e; }
  if (entry && typeof entry === 'object') return entry;
  throw asCodedFault('PASSAGE_TORN', `line ${lineNumber} of ${passageAt} is torn. fix: ask its crew to repair it`);
};

// the route's status, from its file list and its passage record
const asRouteStatus = ({ files, readFile, branch }) => {
  // the route: its bind flag in either shape (<route>/.route/.bind.<b>.flag or <route>/.bind/<b>.flag),
  // else the one route dir named for the branch slug (a bind flag may be gitignored)
  const flag = asBindFlagName(branch);
  const flagBare = flag.slice('.bind.'.length);
  const bind = files.find((f) => /^\.behavior\/[^/]+\/(\.route\/|\.bind\/)/.test(f) && (f.endsWith(`/.route/${flag}`) || f.endsWith(`/.bind/${flagBare}`)));
  const slug = branch.split('/').slice(-1)[0];
  const named = [...new Set(files.reduce((acc, f) => [...acc, f.split('/').slice(0, 2).join('/')], []))]
    .filter((d) => d.startsWith('.behavior/') && d.endsWith(`.${slug}`));
  if (!bind && named.length !== 1) return { found: false, why: `no route bound to ${branch} (no ${flag}, and ${named.length} route dirs end in .${slug})` };
  const route = bind ? bind.split('/').slice(0, 2).join('/') : named[0];
  const stones = files.filter((f) => f.startsWith(`${route}/`) && f.split('/').length === 3 && f.endsWith('.stone'))
    .reduce((acc, f) => [...acc, path.basename(f, '.stone')], []).sort();
  // only a stone's own moves set its status; review events (promised, conceded, absorbed, ...) ride beside them
  // a record the list lacks is a route not begun; one it lists and readFile cannot read throws, so a failed read never reads as "not begun"
  const passageAt = `${route}/.route/passage.jsonl`;
  const passageText = files.includes(passageAt) ? readFile(passageAt) || '' : '';
  const latest = {};
  let last = null;
  for (const [i, line] of passageText.split('\n').entries()) {
    if (!line.trim()) continue;
    const entry = asPassageEntry({ line, lineNumber: i + 1, passageAt });
    if (!entry.stone || !STONE_MOVES.includes(entry.status)) continue;
    latest[entry.stone] = entry;
    last = entry;
  }
  const passed = stones.filter((s) => (latest[s] || {}).status === 'passed').length;
  const current = stones.find((s) => (latest[s] || {}).status !== 'passed') || null;

  // the status of the stone at: a stamp beside it is its approval, which the passage does not record
  const asStatus = (s) => {
    const entry = latest[s];
    if (files.includes(`${route}/${s}.stamp`)) return 'approved, not yet passed';
    if (!entry) return 'not begun';
    if (entry.status === 'blocked' && entry.reason) return `blocked: ${entry.reason}`;
    return entry.status;
  };
  return {
    found: true,
    route: route.split('/')[1],
    stone: current,
    // a route with no stone yet has passed naught, so it never reads as complete
    status: current ? asStatus(current) : stones.length ? 'route complete' : 'no stone in its route yet',
    passed,
    total: stones.length,
    lastEvent: last ? `${last.stone}: ${last.status}` : null,
  };
};

/**
 * .what = whether a refused origin read is a transient fault, never a fact about the branch
 * .why = a 404 says the branch is gone, which is progress to post; a timeout, a reset, or a 5xx
 *        says naught of the branch, so a pull that posted it would overwrite a true read with noise
 */
const isTransientReadFault = (errText) => !/not found|http 404/i.test(String(errText || ''));

const run = (cmd, args) => String(execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 256 * 1024 * 1024 }));
const asErrorText = (e) => (String((e && e.stderr) || '').trim() || String((e && e.message) || e).trim()).split('\n')[0];
// whether a throw came from a child call or the system (it carries an exit status, a signal, or a code); any other is a defect of ours
const isChildFault = (e) => Boolean(e && (typeof e.status === 'number' || e.signal || typeof e.code === 'string'));

/**
 * .what = whether a throw from the seat line render says one crew's route could not be read
 * .why = a torn record costs that crew its own seat line; were it thrown on, it would end the pull, and
 *        no other task would alarm until that crew's file was repaired
 * .note = an allowlist: a child or system fault, a line that is not json, and the error bhrain throws by
 *         design (helpful-errors keeps its first words at `original.message`). any other throw is a defect
 */
const isSeatLineFault = (e) => isChildFault(e) || e instanceof SyntaxError || typeof ((e && e.original) || {}).message === 'string';

// a seat line fault in words: what went unread, where in the crew's tree, and the fix
const asSeatLineFault = ({ e, dir }) => {
  const { message, metadata } = (e && e.original) || {};
  if (!message) return asErrorText(e).split(`${dir}/`).join('');
  const { passagePath, lineNumber } = metadata || {};
  if (!passagePath) return `${message}. fix: ask its crew to repair the route's record`;
  return `${message}. fix: ask its crew to repair line ${lineNumber} of ${path.relative(dir, passagePath)}`;
};

// a local worktree of the branch, if any: a clone at <clones>/<org>/<repo> lists its worktrees and mirrors
const getLocalWorktree = ({ clones, repo, branch }) => {
  const clone = path.join(clones, repo);
  if (!fs.existsSync(path.join(clone, '.git'))) return null;
  let at = null;
  for (const line of run('git', ['-C', clone, 'worktree', 'list', '--porcelain']).split('\n')) {
    if (line.startsWith('worktree ')) at = line.slice('worktree '.length);
    if (line === `branch refs/heads/${branch}`) return at;
  }
  return null;
};

// every file under .behavior/ of a local worktree
// .note = lstat, never stat: git tracks a symlink as one entry, and a dream link whose target is
//         gone must read as one file, never crash the pulse
const getLocalFiles = (root) => {
  const out = [];
  const walk = (rel) => {
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) return;
    for (const name of fs.readdirSync(abs)) {
      const child = `${rel}/${name}`;
      const isDir = fs.lstatSync(path.join(root, child)).isDirectory();
      if (isDir) walk(child);
      if (!isDir) out.push(child);
    }
  };
  walk('.behavior');
  return out;
};

/**
 * .what = every branch head of one repo, from the git server, in one call
 * .why = a pulse that reads each branch through the github api pays a dozen calls per tree; one
 *        ls-remote per repo says which heads moved, so an unmoved tree costs naught to re-read
 */
const asHeadsFromLsRemote = (text) => String(text || '').split('\n').reduce((acc, line) => {
  const m = /^([0-9a-f]{40})\s+refs\/heads\/(.+)$/.exec(line.trim());
  return m ? { ...acc, [m[2]]: m[1] } : acc;
}, {});
// git's network calls authenticate with gh's own login, so a private repo reads as a public one does
const GIT_VIA_GH = ['-c', 'credential.helper=', '-c', 'credential.helper=!gh auth git-credential'];
const getRepoHeads = ({ repo }) => {
  try { return { heads: asHeadsFromLsRemote(run('git', [...GIT_VIA_GH, 'ls-remote', '--heads', `https://github.com/${repo}.git`])) }; } catch (e) {
    return { heads: null, fault: asErrorText(e) };
  }
};

/**
 * .what = one blobless cache of a repo, beside the os temp dir, that fetches one commit at a time
 * .why = the route files of a moved branch are read from its commit with git ls-tree and git show;
 *        blobs arrive on demand, so a large app repo costs only the route files it shows
 */
const getRepoCache = ({ repo }) => {
  const dir = path.join(require('os').tmpdir(), 'roadmap.progress.set', `${repo}.git`);
  if (!fs.existsSync(path.join(dir, 'HEAD'))) {
    fs.mkdirSync(dir, { recursive: true });
    run('git', ['init', '--bare', '--quiet', dir]);
    run('git', ['-C', dir, 'remote', 'add', 'origin', `https://github.com/${repo}.git`]);
    run('git', ['-C', dir, 'config', 'remote.origin.promisor', 'true']);
    run('git', ['-C', dir, 'config', 'remote.origin.partialclonefilter', 'blob:none']);
  }
  return dir;
};
const getOriginCommit = ({ repo, branch, sha }) => {
  const dir = getRepoCache({ repo });
  run('git', [...GIT_VIA_GH, '-C', dir, 'fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', `refs/heads/${branch}`]);
  const files = run('git', ['-C', dir, 'ls-tree', '-r', '--name-only', sha, '--', '.behavior/']).split('\n').filter(Boolean);
  // each show of a blob not yet here is a network call: a refusal throws, and the caller keeps the prior read
  const readFile = (rel) => run('git', [...GIT_VIA_GH, '-C', dir, 'show', `${sha}:${rel}`]);
  const pushedAt = run('git', ['-C', dir, 'log', '-1', '--format=%cI', sha]).trim();
  return { dir, files, readFile, pushedAt };
};

/**
 * .what = the retired slugs a route still cites: every slug the roadmap retired, and the whole T scheme
 * .why = a recut renames a task in the roadmap alone; each crew's route copied the old slug into its
 *        wish, vision, yields, and fulcrums, and naught else ever told it. the read finds each one
 * .note = whole words only, so a word that ends in a T and digits never reads as a T slug
 */
const asRetiredSlugPattern = ({ retiredSlugs }) => [...retiredSlugs.filter((slug) => !/^T\d+$/.test(slug)).reduce((acc, slug) => [...acc, slug.split('.').join('\\.')], []), 'T[0-9]{2,3}'].join('|');
const asRetiredCites = ({ text, retiredSlugs }) => {
  const re = new RegExp(`(?<![\\w.])(${asRetiredSlugPattern({ retiredSlugs })})(?![\\w])`, 'g');
  return [...new Set(String(text || '').match(re) || [])].sort();
};
const getOriginRetiredCites = ({ dir, sha, route, retiredSlugs }) => {
  try {
    const out = run('git', [...GIT_VIA_GH, '-C', dir, 'grep', '-h', '-E', '-w', asRetiredSlugPattern({ retiredSlugs }), sha, '--', `.behavior/${route}`]);
    return asRetiredCites({ text: out, retiredSlugs });
  } catch (e) {
    // git grep exits 1 with no word of a fault when naught matches; any other exit is a search that failed, never a zero
    if (e && e.status === 1 && !/^(fatal|error):/m.test(String(e.stderr || ''))) return [];
    throw e;
  }
};
const getLocalRetiredCites = ({ root, files, route, retiredSlugs }) => {
  // a dream link whose target is gone has no words to search
  const isLinkGone = (f) => fs.lstatSync(path.join(root, f)).isSymbolicLink() && !fs.existsSync(path.join(root, f));
  const searched = files.filter((f) => f.startsWith(`.behavior/${route}/`) && /\.(md|yml|yaml|json|jsonl)$/.test(f) && !isLinkGone(f));
  return asRetiredCites({ text: searched.reduce((acc, f) => `${acc}\n${fs.readFileSync(path.join(root, f), 'utf8')}`, ''), retiredSlugs });
};

// the route status of the local tree of a branch, or null where no local tree has its route
const getLocalRouteStatus = ({ clones, repo, branch, retiredSlugs }) => {
  const root = getLocalWorktree({ clones, repo, branch });
  if (!root) return null;
  const files = getLocalFiles(root);
  const status = asRouteStatus({ files, readFile: (rel) => fs.readFileSync(path.join(root, rel), 'utf8'), branch });
  if (!status.found) return null;
  return { source: 'local', dir: root, retiredCites: getLocalRetiredCites({ root, files, route: status.route, retiredSlugs }), ...status };
};

/**
 * .what = the route status of one task's tree
 * .why = one answer per task, whichever source could be read
 * .note = origin is read only where the branch head moved since the last read (`prior.sha`); an
 *         unmoved head keeps the prior read whole. a head absent from origin reads as deleted on
 *         merge where its pull merged, else as not yet pushed
 * .note = a fault in one crew's tree, local or on origin, is `transient` and named: it never throws, for
 *         a throw would end the pull, and no other task would alarm until that crew's tree was repaired
 */
const getTreeRouteStatus = ({ clones, repo, branch, heads, headsFault, prior, pullStatus, retiredSlugs = [] }) => {
  // a local tree first: it is the freshest, when it has the route
  try {
    const fromLocal = getLocalRouteStatus({ clones, repo, branch, retiredSlugs });
    if (fromLocal) return fromLocal;
  } catch (e) {
    if (!isChildFault(e)) throw e;
    return { source: 'none', found: false, transient: true, why: `${branch}: its local tree went unread, ${asErrorText(e).split(`${clones}/`).join('')}` };
  }

  // else the branch on origin, by its head on the git server
  if (!heads) return { source: 'none', found: false, transient: true, why: `${branch}: origin heads unread, ${headsFault || 'no cause given'}` };
  const sha = heads[branch] || null;
  if (!sha) {
    const gone = pullStatus === 'merged' || pullStatus === 'closed';
    return { source: 'none', found: false, sha: null, why: gone ? `${branch}: deleted on ${pullStatus === 'merged' ? 'merge' : 'close'}` : `${branch}: not yet pushed to origin` };
  }
  if (prior && prior.sha === sha && prior.source === 'origin') return { ...prior, unmoved: true };
  let commit;
  try { commit = getOriginCommit({ repo, branch, sha }); } catch (e) {
    return { source: 'none', found: false, transient: isTransientReadFault(asErrorText(e)), why: `${branch}: origin fetch refused, ${asErrorText(e)}` };
  }
  // the route's files arrive one by one, so any of them can fail alone: a part read is no read, and is never posted or kept
  try {
    const status = asRouteStatus({ files: commit.files, readFile: commit.readFile, branch });
    const retiredCites = status.found ? getOriginRetiredCites({ dir: commit.dir, sha, route: status.route, retiredSlugs }) : [];
    const dir = status.found ? getRouteCheckout({ cacheDir: commit.dir, branch, route: status.route, sha }) : null;
    return { source: 'origin', sha, pushedAtIso: commit.pushedAt, dir, retiredCites, ...status };
  } catch (e) {
    if (!isChildFault(e)) throw e;
    return { source: 'none', found: false, transient: true, why: `${branch}: a route file went unread on origin, ${asErrorText(e)}` };
  }
};

/**
 * .what = the exact status line the crew's seat shows for its route: bhrain's own render, run on
 *         the tree's route dir
 * .why = a paraphrase of the stone drifts from what the crew sees; the line the seat prints is the
 *        one fact both the crew and the sponsor read
 * .note = `dir` is the tree the status itself was read from (getTreeRouteStatus): a local worktree, or
 *         the route dir of the origin commit under the os temp dir. it writes to no crew's tree
 * .note = bhrain's render loads by its absolute path under this repo's node_modules: the package's
 *         export list names only its cli entries
 */
const getTreeStatusLine = async ({ repoRoot, dir, route, source, pushedAtIso }) => {
  const renderAt = path.join(repoRoot, 'node_modules/rhachet-roles-bhrain/dist/domain.operations/route/stepRouteStatusLine.js');
  if (!fs.existsSync(renderAt)) throw asCodedFault('SEAT_LINE_RENDER_ABSENT', 'this repo has no rhachet-roles-bhrain that renders one. fix: add its latest version to devDependencies, and install');
  const { stepRouteStatusLine } = require(renderAt);
  const rendered = await stepRouteStatusLine({ route: path.join(dir, '.behavior', route) });
  if (!rendered.line) throw asCodedFault('SEAT_LINE_BLANK', `bhrain rendered a blank line for .behavior/${route}. fix: ask its crew to run rhx route.drive there, and repair what it names`);
  // the date of the commit the line was read at: a crew pushes only at its gates, so origin can lag its tree by days
  const pushedAt = source === 'local' ? null : String(pushedAtIso || '').slice(0, 10) || null;
  return { line: rendered.line, pushedAt };
};

// the route dir of one origin commit, checked out of the repo cache into its own dir; reused across runs
const getRouteCheckout = ({ cacheDir, branch, route, sha }) => {
  const dir = path.join(path.dirname(cacheDir), `${path.basename(cacheDir, '.git')}.trees`, branch.split('/').join('.'));
  const rel = `.behavior/${route}`;
  fs.rmSync(path.join(dir, rel), { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  run('git', [...GIT_VIA_GH, '--git-dir', cacheDir, '--work-tree', dir, 'checkout', sha, '--', rel]);
  return dir;
};

// the check conclusions that read red, and the ones still out
const CHECKS_RED = ['FAILURE', 'ERROR', 'TIMED_OUT', 'CANCELLED', 'ACTION_REQUIRED', 'STARTUP_FAILURE'];
const CHECKS_OUT = ['QUEUED', 'IN_PROGRESS', 'PENDING', 'WAITING', 'EXPECTED', 'REQUESTED'];

/**
 * .what = one pull's status, read one way: whose move it is
 * .why = a sponsor scans the gantt for "ready for review"; a raw review decision plus a check
 *        rollup must be decoded first, so the decode lives here, once
 * .note = the order is the order of who acts: a closed or merged pull needs no one; a draft or a red
 *         check is the crew's; a changes-asked review is the crew's until it re-asks; else review
 */
/**
 * .what = the newest run of each check, by workflow and name
 * .why = the rollup lists every run of a check a pull ever had; a run a newer one superseded (a title
 *        lint red before a retitle) is history, never the status
 */
const asLatestChecks = ({ rollup }) => {
  const asKey = (c) => `${c.workflowName || ''}/${c.name || c.context || ''}`;
  const asAt = (c) => String(c.startedAt || c.completedAt || '');
  const newest = rollup.reduce((acc, c) => {
    const prior = acc[asKey(c)];
    return !prior || asAt(c) >= asAt(prior) ? { ...acc, [asKey(c)]: c } : acc;
  }, {});
  return Object.values(newest);
};

const asPullStatus = ({ pull }) => {
  if (!pull) return null;
  const checks = asLatestChecks({ rollup: pull.statusCheckRollup || [] }).reduce((acc, c) => [...acc, String(c.conclusion || c.status || c.state || '').toUpperCase()], []);
  const red = checks.filter((c) => CHECKS_RED.includes(c)).length;
  const out = checks.filter((c) => CHECKS_OUT.includes(c) || c === '').length;
  const asStatusText = () => {
    if (pull.state === 'MERGED') return 'merged';
    if (pull.state === 'CLOSED') return 'closed';
    if (pull.isDraft) return 'draft';
    if (red) return `checks red (${red} of ${checks.length})`;
    if (out) return `checks run (${out} of ${checks.length} out)`;
    if (pull.reviewDecision === 'CHANGES_REQUESTED') return 'changes asked';
    if (pull.reviewDecision === 'APPROVED') return 'approved';
    return 'ready for review';
  };
  return { number: pull.number, url: pull.url, head: String(pull.headRefOid || '').slice(0, 7) || null, status: asStatusText() };
};

/**
 * .what = every recent pull of one repo, via github's read-only api, in one call
 * .why = git has no pull statuses, so github is read for them alone: once per repo, never per tree
 */
const getRepoPulls = ({ repo }) => {
  try {
    return { pulls: JSON.parse(run('gh', ['pr', 'list', '--repo', repo, '--state', 'all', '--limit', '100', '--json', 'number,url,state,isDraft,reviewDecision,statusCheckRollup,createdAt,headRefName,headRefOid'])) };
  } catch (e) {
    return { pulls: null, fault: asErrorText(e) };
  }
};

/**
 * .what = the pull of one task's tree, from its repo's pull list
 * .why = a pulse reads the pull beside the route, never by hand
 * .note = of several pulls on one branch, an open one wins, else the newest
 */
const getTreePullStatus = ({ repoPulls, branch }) => {
  // a refused pull read says naught of the pull: the caller keeps the prior read, as for a route read fault
  if (!repoPulls.pulls) return { found: false, refused: true, why: `pull read refused, ${repoPulls.fault}` };
  const pulls = repoPulls.pulls.filter((p) => p.headRefName === branch);
  if (!pulls.length) return { found: false, why: 'no pull yet' };
  const open = pulls.filter((p) => p.state === 'OPEN');
  const pick = (open.length ? open : pulls).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
  return { found: true, ...asPullStatus({ pull: pick }) };
};

/**
 * .what = the meta of a posted content version: its own version, and the day its progress reads true
 * .why = a pull reads every tree on the day it runs, so the post it writes is as of that day; a meta
 *        that kept the prior asOf reads stale to roadmap.progress.get the moment it is written
 */
const asMetaPosted = ({ meta, iteration, today }) => ({ ...meta, version: asContentVersion({ day: today, iteration }), asOf: today });

/**
 * .what = whether a read with no move still owes a post: the first whole read of a new day
 * .why = a fleet read today and found the same is not a fleet left unread; with no post, its asOf stays on
 *        the day of the last move, and roadmap.progress.get calls a true record stale, with no act to clear it
 * .note = a fault leaves the prior day in place, so a stale post always means a read that did not land
 */
const isDayPostDue = ({ meta, results, today }) => Boolean(meta.asOf) && meta.asOf < today && results.some((r) => r.route) && !results.some((r) => r.fault);

module.exports = { isChildFault, isSeatLineFault, asSeatLineFault, isTransientReadFault, isDayPostDue, asMetaPosted, asBindFlagName, asRouteStatus, asHeadsFromLsRemote, asRetiredCites, getRepoHeads, getRepoPulls, getTreeRouteStatus, getTreeStatusLine, asPullStatus, getTreePullStatus };
