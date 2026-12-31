/**
 * .what = the alarms a shepherd must act on, from a pulled roadmap content version, with no brain
 * .why = a shepherd that reads every task each pulse to find what needs it pays a full read for a
 *        quiet fleet; the alarms name only the tasks that owe an act, and each carries the act
 * .note = pure: the content, now, and the behind flags in; the alarms out
 */
const { ConstraintError, getTaskStatus } = require('../progress/roadmap.progress.get.js');

// a fractional day count from day 0 for an iso date, at local midnight (the check's clock)
const asDayOfDate = ({ iso, day0 }) => {
  const [y0, m0, d0] = day0.split('-').reduce((acc, s) => [...acc, Number(s)], []);
  const [y, m, d] = String(iso).slice(0, 10).split('-').reduce((acc, s) => [...acc, Number(s)], []);
  return (new Date(y, m - 1, d).getTime() - new Date(y0, m0 - 1, d0).getTime()) / 86400000;
};

// no crew owes a task more work once its pull merged, or it released
const isTaskSettled = (task) => getTaskStatus(task) === 'released' || ((task.progress || {}).pull || {}).status === 'merged';

// whether a task has spent its buffer; an unknown buffer, or a task off the live day's path, has not
const isBufferSpent = ({ bufferLeft }) => typeof bufferLeft === 'number' && bufferLeft <= 0;

/**
 * .what = the days with no push that read as idle, for a task with this much buffer left
 * .why = with no buffer left each quiet day moves the live day, so the limit tightens
 *        (rule.require.rank-a-slip-by-the-buffer-left)
 * .note = a push date carries no hour, so 1.5 days past its midnight is noon of the next day: at
 *         least half a day quiet. at 1, a push made last evening would read idle at breakfast
 */
const BUFFER_SPENT_IDLE_DAYS = 1.5;
const asIdleLimit = ({ bufferLeft, idleDays }) => (isBufferSpent({ bufferLeft }) ? Math.min(BUFFER_SPENT_IDLE_DAYS, idleDays) : idleDays);

// the buffer a task has left, in words, as a tail to an alarm's reason; empty where it is unknown
const asBufferTail = ({ bufferLeft }) => {
  if (bufferLeft === undefined) return '';
  if (bufferLeft === null) return '; off the live day path';
  return isBufferSpent({ bufferLeft }) ? '; no buffer left' : `; ${bufferLeft}d of buffer left`;
};

/**
 * .what = why a task is stalled, read from its pulled route and pull; null when it moves
 * .why = a stall upstream of other tasks blocks them all; it is read from the source, never from
 *        the hand-written status line, which can say "only the review stands" over a frozen rebase
 */
const getStallReason = ({ task, nowDay, day0, idleDays }) => {
  if (isTaskSettled(task)) return null;
  const p = task.progress || {};
  const route = p.route || {};
  const pull = p.pull || {};
  if (/^blocked/.test(String(route.status || ''))) return String(route.status);
  if (/✋/.test(String(route.line || ''))) return String(route.line);
  if (/rebase|conflict/i.test(`${route.status || ''} ${route.line || ''} ${pull.status || ''}`)) return `mid-rebase or in conflict: ${pull.status || route.status}`;
  if (/^checks red/.test(String(pull.status || ''))) return `pull #${pull.number} ${pull.status}`;
  if (route.pushedAt && route.status !== 'route complete') {
    const age = nowDay - asDayOfDate({ iso: route.pushedAt, day0 });
    if (age >= idleDays) return `no push since ${route.pushedAt}`;
  }
  return null;
};

/**
 * .what = the alarms the waits raise: a stalled task that blocks its dependents, and a
 *         dependent ready for review before the task it builds on has merged
 * .why = a pulse that reads each task alone lets one sit frozen mid-rebase for days while a task
 *        that builds on it sits at the top of the sponsor's queue as ready. a stall that blocks others
 *        re-alarms each day it stands, so one chase that went unanswered never goes quiet
 * .note = it alarms with buffer to spare too, and names what is left: the jam is seen days ahead,
 *         while there is still buffer to clear it in
 */
const getDependencyAlarms = ({ content, nowDay, idleDays, bufferLeft = {} }) => {
  const bySlug = content.tasks.reduce((acc, t) => ({ ...acc, [t.slug]: t }), {});
  const dependentsOf = (slug) => content.tasks.filter((t) => !isTaskSettled(t) && (t.waits || []).some((w) => w[0] === slug));
  const day = Math.floor(nowDay);
  const stalls = content.tasks.reduce((acc, task) => {
    const dependents = dependentsOf(task.slug);
    if (!dependents.length) return acc;
    const reason = getStallReason({ task, nowDay, day0: content.meta.day0, idleDays: asIdleLimit({ bufferLeft: bufferLeft[task.slug], idleDays }) });
    if (!reason) return acc;
    const blocked = dependents.reduce((a, t) => [...a, t.slug], []).join(', ');
    return [...acc, {
      key: `${task.slug}:upstream-stalled:day${day}`,
      slug: task.slug,
      kind: 'upstream-stalled',
      why: `${reason}; it blocks ${blocked}${asBufferTail({ bufferLeft: bufferLeft[task.slug] })}`,
      act: `text the coordinator this pulse: ${task.slug} stalls and blocks ${blocked}; name what unblocks it and ask that the sponsor be pestered for it; again each day it stands (rule.require.chase-a-stalled-upstream-task-each-pulse)`,
    }];
  }, []);
  const premature = content.tasks.reduce((acc, task) => {
    if (isTaskSettled(task)) return acc;
    const pull = (task.progress || {}).pull || {};
    if (!/^(ready for review|approved)/.test(String(pull.status || ''))) return acc;
    const open = (task.waits || []).filter((w) => w[1] === 'build' && bySlug[w[0]] && !isTaskSettled(bySlug[w[0]]));
    return [...acc, ...open.reduce((a, w) => [...a, {
      key: `${task.slug}:merge-premature:${w[0]}`,
      slug: task.slug,
      kind: 'merge-premature',
      why: `pull #${pull.number} is ${pull.status}, but it builds on ${w[0]}, not yet merged`,
      act: `tell the coordinator: ${task.slug} cannot merge before ${w[0]}; the sponsor's queue reads ${w[0]} first, and ${task.slug} rebases onto it after`,
    }], [])];
  }, []);
  return [...stalls, ...premature];
};

/**
 * .what = every alarm for one roadmap content version
 * .why = each kind names a move the shepherd owes; the key lets a pulse alarm only what is new
 * .note = each kind is one noun and its status:
 *         - the shepherd's own move: approval-owed, review-owed, feedback-unread, merge-unread
 *         - a task that is stuck: route-blocked, route-idle, checks-red, slugs-retired, upstream-stalled, merge-premature
 *         - a phase that slipped: start-late, shippable-late, release-late
 */
const getPulseAlarms = ({ content, nowDay, flags = [], idleDays = 2, retiredMap = {}, bufferLeft = {} }) => {
  const alarms = [];
  const push = (task, kind, why, act) => alarms.push({ key: `${task.slug}:${kind}:${why}`, slug: task.slug, kind, why, act });
  // a stall or a slip carries the day in its key: it alarms again each day it stands, whatever its buffer
  const pushDaily = (task, kind, why, act) => alarms.push({ key: `${task.slug}:${kind}:${why}:day${Math.floor(nowDay)}`, slug: task.slug, kind, why, act });
  for (const task of content.tasks) {
    const p = task.progress || {};
    const route = p.route || {};
    const pull = p.pull || {};

    // a merge the shepherd has not read: its last head may carry review answers the blueprint owes
    if (pull.status === 'merged' && !p.released) {
      push(task, 'merge-unread', pull.head ? `pull #${pull.number} at ${pull.head}` : `pull #${pull.number}`, 'read its last head and its review threads; absorb what touches the blueprint, and carry it to each task it touches; post the merge on its line');
    }
    if (isTaskSettled(task)) continue;

    // any stone at its approved? judge: a subbehavior's gates are the shepherd's up to the shipgate (rule.forbid.subbehavior-gates-parked-on-the-sponsor)
    if (/approved\?/.test(String(route.line || ''))) {
      push(task, 'approval-owed', `${route.stone}, as pushed ${route.pushedAt || 'locally'}`, 'read the stone against the surbehavior; approve it through the coordinator, or name the drift and its fix');
    }
    // blocked: the crew names a reason, or its seat line shows the hand
    const isStatusBlocked = /^blocked/.test(String(route.status || ''));
    if (isStatusBlocked || /✋/.test(String(route.line || ''))) {
      pushDaily(task, 'route-blocked', isStatusBlocked ? String(route.status) : String(route.line), 'read the block; cure it from the surbehavior, or chase its owner through the coordinator');
    }
    // idle: inflight on origin, no push for days (a crew that pushes only at its gates reads idle too: ask)
    if (route.source === 'origin' && route.pushedAt && pull.status !== 'merged') {
      const age = nowDay - asDayOfDate({ iso: route.pushedAt, day0: content.meta.day0 });
      if (age >= asIdleLimit({ bufferLeft: bufferLeft[task.slug], idleDays }) && route.status !== 'route complete') pushDaily(task, 'route-idle', `no push since ${route.pushedAt}${asBufferTail({ bufferLeft: bufferLeft[task.slug] })}`, 'ask the coordinator: is the crew at work, and will it push its tree?');
    }
    // a pull whose next move is the shepherd's first pass, then the sponsor's review
    // (keyed on its head: each new push owes a new first pass)
    if (pull.status === 'ready for review') {
      push(task, 'review-owed', pull.head ? `pull #${pull.number} at ${pull.head}` : `pull #${pull.number}`,'first-pass the pull against its task and seams; then it is the sponsor\'s');
    }
    // red checks: the crew's move, chased
    if (/^checks red/.test(String(pull.status || ''))) {
      pushDaily(task, 'checks-red', `pull #${pull.number} ${pull.status}`, 'chase the crew through the coordinator');
    }
    // records that cite a retired slug (the pull counts them per route)
    if ((route.retiredCites || []).length) {
      const unmapped = route.retiredCites.filter((slug) => !retiredMap[slug]);
      const why = route.retiredCites.reduce((acc, slug) => [...acc, retiredMap[slug] ? `${slug} → ${retiredMap[slug]}` : `${slug} → unmapped`], []).join(', ');
      push(task, 'slugs-retired', why, unmapped.length
        ? `first add ${unmapped.join(', ')} to the roadmap's retired slugs table, from the old cut; then the crew swaps each (rule.require.sweep-old-slugs-on-a-recut)`
        : 'sweep: the crew swaps each for its new slug (rule.require.sweep-old-slugs-on-a-recut)');
    }
  }
  // the waits: a stalled task that blocks others, and a task ready before the one it builds on
  alarms.push(...getDependencyAlarms({ content, nowDay, idleDays, bufferLeft }));

  // behind its laid days: the check's flags, one alarm each
  for (const f of flags) {
    const task = content.tasks.find((t) => t.slug === f.slug);
    if (task) pushDaily(task, f.kind, asBufferTail({ bufferLeft: f.bufferLeft }).replace(/^; /, ''), 'run `rhx roadmap.progress.get`, and send its ask');
  }
  return alarms;
};

/**
 * .what = the alarms in the order to act on them: least buffer left first, then off path or unknown
 * .why = the first line a shepherd reads is the one that moves the live day soonest
 */
const asAlarmsRanked = ({ alarms, bufferLeft }) => {
  const rank = (a) => (typeof bufferLeft[a.slug] === 'number' ? bufferLeft[a.slug] : 1e6);
  return [...alarms].sort((a, b) => rank(a) - rank(b));
};

/**
 * .what = the review feedback items of one pull, from its review comments, reviews, and pull comments
 * .why = a reviewer's word on a task may change the blueprint; the crew's own replies never count
 * .note = pure: the raw items in (each { exid, user, at, body, verdict? }, verdict a review's
 *         APPROVED or CHANGES_REQUESTED); the feedback out, newest last. a bot login ends in [bot];
 *         crewLogins names the humans-by-proxy that speak for a crew
 */
const asReviewFeedback = ({ items, crewLogins = [] }) => items
  .filter((i) => !/\[bot\]$/.test(String(i.user)) && !crewLogins.includes(i.user))
  .filter((i) => String(i.body || '').trim().length || (i.verdict && i.verdict !== 'COMMENTED'))
  .sort((a, b) => String(a.at).localeCompare(String(b.at)));

/**
 * .what = one alarm per task whose pull carries review feedback the shepherd has not yet absorbed
 * .why = a review comment that reaches only its pull thread drifts from the blueprint
 *        (rule.require.absorb-each-review-lesson-into-the-blueprint); keyed on the newest
 *        item, so each new item alarms once
 */
const getReviewFeedbackAlarms = ({ content, feedbackByTask }) => content.tasks.reduce((acc, task) => {
  const feedback = feedbackByTask[task.slug] || [];
  if (!feedback.length) return acc;
  const newest = feedback[feedback.length - 1];
  const authors = [...new Set(feedback.reduce((a, i) => [...a, i.user], []))].join(', ');
  const pull = (task.progress || {}).pull || {};
  return [...acc, {
    key: `${task.slug}:feedback-unread:${newest.exid}`,
    slug: task.slug,
    kind: 'feedback-unread',
    why: `pull #${pull.number}: ${feedback.length} item${feedback.length === 1 ? '' : 's'} from ${authors}, newest ${String(newest.at).slice(0, 10)}`,
    act: 'read each item since the last pulse and the crew answer on its thread; converge with the crew, or contrast it with the defect named; absorb what touches the blueprint into it and the roadmap at once, then carry it to each task it touches; lost on either leg, it is a rugloss (rule.forbid.ruglosses)',
  }];
}, []);

// the `## retired slugs` section of a roadmap's text. its old title is refused: read as absent, it
// would drop the whole table, and a route that cites an old slug would raise no alarm
const asRetiredSection = ({ roadmapText }) => {
  const text = String(roadmapText || '');
  if (/^## retired ids\s*$/m.test(text)) throw new ConstraintError('the roadmap titles its retired table `## retired ids`, which is now `## retired slugs`');
  return (text.split(/(?:^|\n)## retired slugs\n/)[1] || '').split(/\n## /)[0];
};

/**
 * .what = each retired slug of a roadmap, to the slug that now names its work
 * .why = a sweep owes the new slug, never just the old one
 */
const asRetiredSlugMap = ({ roadmapText }) => asRetiredSection({ roadmapText }).split('\n').reduce((acc, line) => {
  const m = /^\| (M\d+\.\d+\.\d+[FB]|T\d+) \|[^|]*\| (M\d+\.\d+\.\d+[FB]) \|/.exec(line);
  return m ? { ...acc, [m[1]]: m[2] } : acc;
}, {});

/**
 * .what = the retired slugs of a roadmap, from its `## retired slugs` table
 * .why = a sweep needs the list the recut retired; the roadmap is its one home
 */
const asRetiredSlugs = ({ roadmapText }) => {
  const section = asRetiredSection({ roadmapText });
  return [...new Set(section.split('\n').reduce((acc, line) => {
    const m = /^\| (M\d+\.\d+\.\d+[FB]|T\d+) \|/.exec(line);
    return m ? [...acc, m[1]] : acc;
  }, []))];
};

/**
 * .what = which alarms are new since the last pulse
 * .why = a pulse that alarms on every unchanged alarm each time trains its reader to skim; only a
 *        new key, or one whose cause changed, earns the act
 */
const asNewAlarms = ({ alarms, priorKeys }) => alarms.filter((a) => !priorKeys.includes(a.key));

module.exports = { getPulseAlarms, asAlarmsRanked, getDependencyAlarms, getStallReason, asRetiredSlugs, asRetiredSlugMap, asNewAlarms, asDayOfDate, asReviewFeedback, getReviewFeedbackAlarms };
