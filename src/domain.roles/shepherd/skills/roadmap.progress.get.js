/**
 * .what = the progress check: read a roadmap and its posted progress, flag each task that runs behind
 * .why = a shepherd chases what runs behind; the eye on a view misses a stale post and a task
 *        with no buffer, so the check is computed, never eyeballed
 * .note = the schedule is the same one roadmap.template.html derives: code
 *         starts at the latest end of its build waits; its release at the later of its code's end
 *         and the latest end of its prove waits. the tests clamp the two to one answer
 */
const DAY_MS = 86400000;

// a caller-fixable defect in the roadmap content; the cli prints it as a ConstraintError and exits 2
class ConstraintError extends Error {
  constructor(message, { fix = null } = {}) {
    super(message);
    this.name = 'ConstraintError';
    this.fix = fix;
  }
}

/**
 * .what = the fault of a task that waits on a ref not laid before it, as { msg, fix }
 * .why = a ref the roadmap lacks and a ref out of order read alike to the walk, yet no reorder repairs the first
 */
const getWaitFault = ({ tasks, slug, ref }) => (tasks.some((t) => t.slug === ref)
  ? { msg: `${slug} waits on ${ref}, which is no earlier task`, fix: 'order the tasks so each follows every task it waits on; a wait points only at a lower number' }
  : { msg: `${slug} waits on ${ref}, a task the roadmap lacks`, fix: 'correct the slug, or drop the wait' });

// the utc midnight of an iso date, in ms
const asUtcMsOfIso = (iso) => {
  const [y, m, d] = iso.split('-');
  return Date.UTC(Number(y), Number(m) - 1, Number(d));
};

// day n of a roadmap, from an iso date, against day 0
const asDayOfIso = ({ iso, day0 }) => Math.round((asUtcMsOfIso(iso) - asUtcMsOfIso(day0)) / DAY_MS);

// now, as a fractional day from day 0 at local midnight (the same clock the view's now line reads)
const asDayOffset = ({ at, day0 }) => {
  const [y0, m0, d0] = day0.split('-');
  return (at.getTime() - new Date(Number(y0), Number(m0) - 1, Number(d0)).getTime()) / DAY_MS;
};

/**
 * .what = the instant a --now arg names: a bare yyyy-mm-dd is local midnight; any other form, as Date reads it
 * .why = Date reads a bare date as utc midnight, which west of utc is the day before, local; asDayOffset
 *        measures from local midnight, so a bare `--now` date would print the day before
 */
const asNowOfArg = ({ arg }) => {
  const bare = /^(\d{4})-(\d{2})-(\d{2})$/.exec(arg);
  if (bare) return new Date(Number(bare[1]), Number(bare[2]) - 1, Number(bare[3]));
  return new Date(arg);
};

// the days a task has run since its posted start, to one decimal; null when no start is posted
const getOneTaskProgressSpent = ({ task, nowDay, day0 }) => {
  const started = ((task || {}).progress || {}).started;
  if (!started) return null;
  return (nowDay - asDayOfIso({ iso: started, day0 })).toFixed(1);
};

// the day n a task may start no earlier than: its add day (addedAt) or its re-lay day (relaidAt), the later
const asDayNotBefore = ({ task, day0 }) => {
  if (!day0) return 0;
  return [task.addedAt, task.relaidAt].filter(Boolean).reduce((best, iso) => Math.max(best, asDayOfIso({ iso, day0 })), 0);
};

// the laid schedule of each task, forward from day 0; a task added (addedAt) or re-laid (relaidAt) in delivery starts no earlier than that day
const getRoadmapLaid = ({ tasks, day0 = null }) => {
  const laid = {};
  const latestEnd = (waits, kind) => waits
    .filter(([, k]) => k === kind)
    .reduce((best, [ref]) => (laid[ref].end > best[1] ? [ref, laid[ref].end] : best), [null, 0]);
  for (const task of tasks) {
    // a wait on a task not laid before it is a defect of the tasktree: refuse it by name, as the render does
    const [refUnlaid] = task.waits.find(([ref]) => !laid[ref]) || [];
    if (refUnlaid) {
      const { msg, fix } = getWaitFault({ tasks, slug: task.slug, ref: refUnlaid });
      throw new ConstraintError(msg, { fix });
    }
    const [code, release] = task.size;
    const added = asDayNotBefore({ task, day0 });
    const start = Math.max(latestEnd(task.waits, 'build')[1], added);
    const codeEnd = start + code;
    const relStart = Math.max(codeEnd, latestEnd(task.waits, 'prove')[1]);
    laid[task.slug] = { start: code === 0 ? relStart : start, codeEnd: code === 0 ? relStart : codeEnd, relStart, end: relStart + release };
  }
  return laid;
};

// buffer to the live day: a backward pass from the cutover, over the tasks the cutover waits on; null off that path
const getBufferToLive = ({ tasks, laid, cutover }) => {
  const feeds = new Set([cutover]);
  for (let i = tasks.length - 1; i >= 0; i--) {
    const task = tasks[i];
    if (feeds.has(task.slug)) for (const [ref] of task.waits) feeds.add(ref);
  }
  const lateFinish = { [cutover]: laid[cutover].end };
  for (let i = tasks.length - 1; i >= 0; i--) {
    const task = tasks[i];
    if (!feeds.has(task.slug) || lateFinish[task.slug] === undefined) continue;
    const lateRelStart = lateFinish[task.slug] - task.size[1];
    const lateStart = lateRelStart - task.size[0];
    for (const [ref, kind] of task.waits) {
      if (!feeds.has(ref)) continue;
      const bound = kind === 'build' ? lateStart : lateRelStart;
      lateFinish[ref] = lateFinish[ref] === undefined ? bound : Math.min(lateFinish[ref], bound);
    }
  }
  const buffer = {};
  for (const task of tasks) buffer[task.slug] = feeds.has(task.slug) && lateFinish[task.slug] !== undefined ? lateFinish[task.slug] - laid[task.slug].end : null;
  return buffer;
};

/**
 * .what = whether a task has begun: a typed start date, or pulled evidence of work
 * .why = the set posts a route and a pull, never a start date; a task with a pull open or a route
 *        past its first stone has begun, whatever the date field says
 */
const isTaskBegun = (task) => {
  const p = task.progress || {};
  if (p.started) return true;
  if ((p.pull || {}).number) return true;
  const route = p.route || {};
  return Number(route.passed) > 0 || /^(arrived|blocked|approved)/.test(String(route.status || ''));
};

/**
 * .what = whether a task is shippable: a typed date, its route complete, or its pull merged
 * .why = the set posts a pull status and a route status, never a shippable date; a complete route is
 *        shippable while its pull waits on review, and a merged pull is shippable though its release may be owed
 */
const isShippable = (task) => {
  const p = task.progress || {};
  if (p.shippable) return true;
  if ((p.route || {}).status === 'route complete') return true;
  return (p.pull || {}).status === 'merged';
};

/**
 * .what = the status of a task, one of a fixed set: queued, started, shippable, released
 * .why = it is computed from the task's progress, never typed, so it cannot say one phase while the dates
 *        say another
 */
const getTaskStatus = (task) => {
  if ((task.progress || {}).released) return 'released';
  if (isShippable(task)) return 'shippable';
  return isTaskBegun(task) ? 'started' : 'queued';
};

/**
 * .what = whether a task's pull waits on review, unmerged: it is ready for review, or the task is shippable
 * .why = a task in review runs behind on its reviewer, never on its code alone, so its ask must name the
 *        review. the pulse calls a ready pull review-owed, and the check must name the same move
 */
const isInReview = (task) => {
  const pull = (task.progress || {}).pull || {};
  if (!pull.number || pull.status === 'merged') return false;
  return isShippable(task) || pull.status === 'ready for review';
};

// the review a late task waits on: its pull, and the stone its route is still at where the task is not yet shippable
const asReviewOwed = (task) => {
  const { pull, route } = task.progress;
  return { pull: pull.number, shippable: isShippable(task), stone: (route || {}).stone || null };
};

// whether a task sits under a major marked directional: it anchors where the work goes next, and is never dispatched
const isDirectional = ({ content, slug }) => (content.majors || []).some((m) => m.slug === slug.split('.')[0] && m.directional === true);

/**
 * .what = the buffer each task has left at a moment: its laid buffer, less the days its earliest
 *         possible end now sits past its laid end; null off the live day's path
 * .why = a slip is ranked by what it has left, never by what it was given: a task laid with 4 days
 *        of buffer that runs 4 days late is as critical as one laid with none
 * .note = counted in whole days, so today is spent only once it has passed. code that runs late
 *         while its release waits on another task costs no buffer
 */
const getBufferLeft = ({ tasks, laid, buffer, nowDay }) => {
  const today = Math.floor(nowDay);
  return tasks.reduce((acc, task) => {
    const given = buffer[task.slug];
    if (given === null) return { ...acc, [task.slug]: null };
    if (getTaskStatus(task) === 'released') return { ...acc, [task.slug]: given };
    const [code, release] = task.size;
    const { relStart, end } = laid[task.slug];
    const isCodeOwed = code > 0 && !isShippable(task);
    // the best its end can still be: all of its code if unbegun, else its code today at best
    const endUnbegun = Math.max(today + code, relStart) + release;
    const endCodeOwed = Math.max(today, relStart) + release;
    const endBest = !isTaskBegun(task) ? endUnbegun : isCodeOwed ? endCodeOwed : today;
    return { ...acc, [task.slug]: given - Math.max(0, endBest - end) };
  }, {});
};

/**
 * .what = the whole days the live day has slipped past its laid day, at best; 0 while each task on its
 *         path has buffer left
 * .why = buffer left below zero is days the live day has already lost, so a check that prints the laid day
 *        alone tells the sponsor a date it knows is gone (rule.forbid.silent-slips)
 */
const getLiveSlip = ({ bufferLeft }) => Object.values(bufferLeft).reduce((most, left) => (left === null ? most : Math.max(most, -left)), 0);

/**
 * .what = the task the live day ends on: the cutover, or, in a sliced rollout (cutover null), the first
 *         dispatched task to end on the last dispatched day
 * .why = the same end the template's critical path walks back from, so buffer reads the same live day the page draws
 */
const getCutover = ({ content, laid }) => {
  if (content.meta.rollout.cutover) return content.meta.rollout.cutover;
  const dispatched = content.tasks.filter((t) => !isDirectional({ content, slug: t.slug }));
  const lastEnd = dispatched.reduce((best, t) => Math.max(best, laid[t.slug].end), 0);
  return (dispatched.find((t) => laid[t.slug].end === lastEnd) || content.tasks[0]).slug;
};

/**
 * .what = the flags of a roadmap at a moment
 * .why = one pure answer the cli, the hook, and the tests all read
 */
const getProgressFlags = ({ content, nowDay }) => {
  const { meta, tasks } = content;
  const laid = getRoadmapLaid({ tasks, day0: meta.day0 });
  const cutover = getCutover({ content, laid });
  const buffer = getBufferToLive({ tasks, laid, cutover });
  const bufferLeft = getBufferLeft({ tasks, laid, buffer, nowDay });
  // a live day already reached slips no more, whatever an open task beside it does
  const isLive = tasks.some((t) => t.slug === cutover && getTaskStatus(t) === 'released');
  const liveSlip = isLive ? 0 : getLiveSlip({ bufferLeft });
  const flags = [];
  const asOfDay = meta.asOf ? asDayOfIso({ iso: meta.asOf, day0: meta.day0 }) : null;
  const staleDays = asOfDay === null ? null : Math.floor(nowDay) - asOfDay;
  for (const task of tasks) {
    const p = task.progress || {};
    const l = laid[task.slug];
    const base = { slug: task.slug, title: task.title, laid: l, buffer: buffer[task.slug], bufferLeft: bufferLeft[task.slug], note: p.note || null, review: isInReview(task) ? asReviewOwed(task) : null };
    // released or directional work is no chase: directional work is never dispatched
    if (getTaskStatus(task) === 'released' || isDirectional({ content, slug: task.slug })) continue;
    const latestStart = l.relStart - task.size[0];
    if (!isTaskBegun(task)) {
      // the whole of its latest start day is on time: late only once that day has passed
      if (Math.floor(nowDay) > latestStart) flags.push({ ...base, kind: 'start-late', by: nowDay - latestStart, due: latestStart });
      continue;
    }
    if (nowDay > l.end) {
      flags.push({ ...base, kind: 'release-late', by: nowDay - l.end, due: l.end });
      continue;
    }
    if (!isShippable(task) && task.size[0] > 0 && nowDay > l.codeEnd) flags.push({ ...base, kind: 'shippable-late', by: nowDay - l.codeEnd, due: l.codeEnd });
  }
  // the order of the chase: the least buffer left first, then off the live day's path
  const rank = (f) => (f.bufferLeft === null ? 1e6 : f.bufferLeft);
  flags.sort((a, b) => rank(a) - rank(b) || b.by - a.by);
  return { laid, buffer, bufferLeft, liveSlip, flags, asOf: meta.asOf || null, staleDays, stale: staleDays === null || staleDays >= 1 };
};

/**
 * .what = the first key a content file names by an old name, or that a read now computes, as { msg, fix }, or null
 * .why = content written for an older template is refused with its fix named; read as is, it would draw as
 *        undefined, or type a fact the roadmap derives
 */
const getOldKeyFault = ({ content }) => {
  const asRenamed = ({ at, was, now }) => ({ msg: `${at} names ${was}, which is now ${now}`, fix: `rename ${was} to ${now} across the content file` });
  for (const list of ['decisions', 'majors', 'minors', 'tasks']) for (const entry of content[list] || []) {
    const at = `content.${list} ${entry.slug || entry.id}`;
    if ('id' in entry && !('slug' in entry)) return asRenamed({ at, was: 'id', now: 'slug' });
    if (list === 'decisions' && 'state' in entry && !('status' in entry)) return asRenamed({ at, was: 'state', now: 'status' });
    if (list !== 'tasks') continue;
    const typed = ['state', 'status'].find((key) => key in entry);
    if (typed) return { msg: `${at} types its ${typed}, which is now computed from its progress`, fix: `drop ${typed} from each task; words of its own go in note` };
    if ('done' in entry) return { msg: `${at} names done, which is now progress.released`, fix: 'drop done from each task, and set progress.released to the day it released' };
    if ('planned' in entry) return asRenamed({ at, was: 'planned', now: 'laid' });
    const progress = entry.progress || {};
    if ('codeDone' in progress) return asRenamed({ at: `${at} progress`, was: 'codeDone', now: 'shippable' });
    if ('verdict' in (progress.pull || {})) return asRenamed({ at: `${at} progress.pull`, was: 'verdict', now: 'status' });
  }
  return null;
};

/**
 * .what = the first fault in the shape of a roadmap content file, as { msg, fix }, or null when it is whole
 * .why = every shepherd skill reads the same file, so one boundary names each fault the same way
 *        for each of them: a stale schema is a refusal with a fix, never a raw stack
 */
const getContentFault = ({ content, at = 'the content file' }) => {
  // `at` is the path the caller read: each skill picks the newest version itself, so the human must be told which
  // the pulse prints this fix too, and takes no --content, so it names the repair and no flag
  const FIX = `repair ${at}; its shape is in howto.render-a-roadmap (role shepherd)`;
  if (!content || typeof content !== 'object') return { msg: 'content is no object', fix: FIX };
  for (const key of ['meta', 'tasks']) if (!(key in content)) return { msg: `content lacks key: ${key}`, fix: FIX };
  if (typeof content.meta.day0 !== 'string') return { msg: 'content.meta.day0 is absent or no string', fix: FIX };
  // a sliced rollout names no cutover (null); an absent or typed-wrong one is a fault
  if (!content.meta.rollout || !('cutover' in content.meta.rollout) || (content.meta.rollout.cutover !== null && typeof content.meta.rollout.cutover !== 'string')) return { msg: 'content.meta.rollout.cutover is absent', fix: FIX };
  if (!Array.isArray(content.tasks)) return { msg: 'content.tasks is no array', fix: FIX };
  const oldKeyFault = getOldKeyFault({ content });
  if (oldKeyFault) return oldKeyFault;
  for (const task of content.tasks) {
    if (!task || !Array.isArray(task.waits) || !Array.isArray(task.size)) return { msg: `${task && task.slug} lacks waits or size`, fix: 'give each task waits: [] and size: [code days, release days]' };
  }
  if (content.meta.rollout.cutover !== null && !content.tasks.some((t) => t.slug === content.meta.rollout.cutover)) return { msg: `meta.rollout.cutover names a task the roadmap lacks: ${content.meta.rollout.cutover}`, fix: 'set meta.rollout.cutover to a task slug in content.tasks' };
  return null;
};

// now, as a fractional day from day 0 at local midnight: the one clock the check and the pulse both read
const asNowDay = ({ day0, at }) => {
  const [y, m, d] = day0.split('-').reduce((acc, s) => [...acc, Number(s)], []);
  return (at.getTime() - new Date(y, m - 1, d).getTime()) / DAY_MS;
};

/**
 * .what = the first task on the critical path not yet released: zero buffer, earliest end
 * .why = the head of the path is where each slipped day moves the live day; computed from buffer, it
 *        follows every recut with no hand edit
 */
const getCritHead = ({ tasks, laid, buffer }) => {
  const open = tasks.filter((t) => buffer[t.slug] === 0 && !(t.progress || {}).released);
  const first = [...open].sort((a, b) => laid[a.slug].end - laid[b.slug].end || laid[a.slug].start - laid[b.slug].start)[0];
  return first ? first.slug : null;
};

/**
 * .what = the coordinator's phone address: the seat the charter names, at the clone that last texted from it
 * .why = a charter names a seat (grove + tree); its clone serial rotates with each reboot of the seat,
 *        so a clone serial read from the charter goes stale, and the chase texts a clone no one answers.
 *        the newest inbound text from that seat carries its live clone
 */
const getCoordinatorAddress = ({ charterAddress, inbound }) => {
  if (!charterAddress) return null;
  const asSeat = (address) => address.replace(/\/clone=[^/]*$/, '');
  const seat = asSeat(charterAddress);
  const fromSeat = inbound.filter((t) => typeof t.from === 'string' && asSeat(t.from) === seat);
  const newest = [...fromSeat].sort((a, b) => b.at - a.at)[0];
  return newest ? newest.from : charterAddress;
};

module.exports = { ConstraintError, getWaitFault, getOldKeyFault, getContentFault, asNowDay, asDayOfIso, asDayOffset, asNowOfArg, getOneTaskProgressSpent, getRoadmapLaid, getBufferToLive, getBufferLeft, getLiveSlip, getProgressFlags, getCutover, isDirectional, isTaskBegun, isShippable, getTaskStatus, isInReview, getCritHead, getCoordinatorAddress };
