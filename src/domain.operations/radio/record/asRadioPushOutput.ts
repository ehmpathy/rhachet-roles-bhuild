import type { RadioTaskRecord } from '@src/domain.objects/RadioTaskRecord';
import { asAuthSourceShown } from '@src/domain.operations/radio/auth/asAuthSourceShown';
import { asTaskDetailOutput } from '@src/domain.operations/radio/cli/asTaskDetailOutput';

import { isRadioPromiseOwedByRecord } from '../promise/isRadioPromiseOwedByRecord';
import { asRadioAuthShown } from './asRadioAuthShown';
import { asRadioAwaitPromiseCountLine } from './asRadioAwaitPromiseCountLine';
import { asRadioBacklogBranch } from './asRadioBacklogBranch';
import { asRadioDeliveredExid } from './asRadioDeliveredExid';
import { asRadioDeliveredLine } from './asRadioDeliveredLine';
import { asRadioDeliveredRow } from './asRadioDeliveredRow';
import { asRadioDrainSections } from './asRadioDrainSections';
import { asRadioErrorHeadline } from './asRadioErrorHeadline';
import { asRadioErrorHintLines } from './asRadioErrorHintLines';
import { asRadioLineWithoutClassHeader } from './asRadioLineWithoutClassHeader';
import { asRadioQueueFixLines } from './asRadioQueueFixLines';
import { asRadioReasonBehindOnIssue } from './asRadioReasonBehindOnIssue';
import { asRadioRefusalText } from './asRadioRefusalText';
import { asRadioReplayWarnLines } from './asRadioReplayWarnLines';
import { asRadioTaskRecordLabel } from './asRadioTaskRecordLabel';
import { asRadioTaskRecordPath } from './asRadioTaskRecordPath';
import { asRadioTaskRepoSlug } from './asRadioTaskRepoSlug';
import { asRadioTreeLines } from './asRadioTreeLines';
import { getAllRadioFatesAwaitPromise } from './getAllRadioFatesAwaitPromise';
import { isRadioFateBehindHalt } from './isRadioFateBehindHalt';
import type { RadioTaskRecordFate } from './RadioTaskRecordFate';

type RadioTreeBranch = { line: string; children: string[] };

/**
 * .what = where a push was recorded, as the human reads it
 * .why = a push with no single bound route must say where its record went, and why
 */
const asHomeLine = (input: {
  home: {
    dir: string;
    place: 'route' | 'unbound' | 'multibound';
    binds: string[];
  };
}): string => {
  const dir = `${input.home.dir}/`;
  if (input.home.place === 'unbound')
    return `held at = ${dir} (no route bound to this branch)`;
  if (input.home.place === 'multibound')
    return `held at = ${dir} (branch bound to ${input.home.binds.length} routes: ${input.home.binds.join(', ')})`;
  return `held at = ${dir}`;
};

/**
 * .what = a record's target as owner/name
 * .why = one read for every line that names a target
 */
const asTarget = (input: { record: RadioTaskRecord }): string =>
  asRadioTaskRepoSlug({ repo: input.record.repo });

/**
 * .what = the reason a held push shows beside QUEUED
 * .why = a wait behind an earlier update to the same issue reads as a wait, not a code
 */
const asStatusReason = (input: { record: RadioTaskRecord }): string => {
  const behind = asRadioReasonBehindOnIssue({ reason: input.record.reason });
  if (behind)
    return `waits behind ${behind.aheadKey}, same issue #${behind.exid}`;
  return input.record.reason ?? 'not reached';
};

/**
 * .what = the header of a delivered push that rode a drain
 * .why = the one line a human skims must agree with the tail: "the backlog is delivered"
 *        only when naught is left held; a partial drain says part of it went
 */
const asDrainHeader = (input: {
  others: RadioTaskRecordFate[];
  backlog: number;
}): string => {
  const isAnyDrained = input.others.some((fate) => fate.fate === 'delivered');
  if (!isAnyDrained) return '🦫 onto the pile!';
  if (input.backlog > 0)
    return '🦫 back in the river! part of the backlog is delivered';
  return '🦫 back in the river! the backlog is delivered';
};

/**
 * .what = the final branches of a held push: who lifts the gate, or what to fix
 * .why = a gate names its lift command; a fault names its headline and hint lines; a record
 *        behind a halt met no wall itself, so it names the wait, never the wall's raw fault;
 *        a record behind an earlier update to the same issue has no fix of its own, so it
 *        points to the record ahead and promises no delivery the next push cannot make
 */
const asHeldFixBranches = (input: {
  held: Extract<RadioTaskRecordFate, { fate: 'held' }>;
  others: RadioTaskRecordFate[];
}): RadioTreeBranch[] => [
  asHeldFixBranch(input),
  ...asHeldAmendBranches(input),
];

/**
 * .what = the amend branch of a held push whose stored auth no drain replays
 * .why = the amend is its own act, beside the lift, never a step of it; the auth it fixes rides
 *        beneath it, masked as the held list shows it, and states once that it will not replay
 */
const asHeldAmendBranches = (input: {
  held: Extract<RadioTaskRecordFate, { fate: 'held' }>;
}): RadioTreeBranch[] => {
  const { lift, record } = input.held;
  if (!lift) return [];
  return asRadioReplayWarnLines({ record }).map((line) => ({
    line,
    children: [`auth: ${asRadioAuthShown({ auth: record.auth })}`],
  }));
};

/**
 * .what = the first fix branch of a held push
 * .why = see asHeldFixBranches
 */
const asHeldFixBranch = (input: {
  held: Extract<RadioTaskRecordFate, { fate: 'held' }>;
  others: RadioTaskRecordFate[];
}): RadioTreeBranch => {
  const { lift, detail, record } = input.held;
  // a backlog record that awaits a promise is not sent by a plain push; count those apart
  const awaits = getAllRadioFatesAwaitPromise({ fates: input.others });
  const next = awaits.length
    ? `then the next push delivers the rest of the backlog first; ${asRadioAwaitPromiseCountLine({ count: awaits.length })}`
    : 'then the next push delivers the backlog first';
  const queue = asRadioQueueFixLines({
    record,
    recordPath: asRadioTaskRecordPath(
      { dir: input.held.dir, key: record.key },
      { cwd: process.cwd() }, // cwd is the repo root, by contract (rule.forbid.cwd-override)
    ),
    authOverride: null,
    detail,
  });
  const behind = asRadioReasonBehindOnIssue({ reason: record.reason });
  // a stored auth no drain replays needs an amend too; "the next push delivers it" would
  // contradict it, since that push faults the record as upstream:auth until the auth is amended
  const isReplayable = asRadioReplayWarnLines({ record }).length === 0;
  // a text push held at a shut gate may meet the promise gate once lifted; say so now, so the
  // caller does not pay two lifts to learn it
  const owesPromiseIfPublic = isRadioPromiseOwedByRecord({
    record,
    promiseOverride: null,
  })
    ? ['a public repo will owe --promise; pass it now if so']
    : [];
  if (lift)
    return {
      line: `lift it (human): ${lift}`,
      children: [...(isReplayable ? [next] : []), ...owesPromiseIfPublic],
    };
  if (isRadioFateBehindHalt({ fate: input.held }))
    return {
      line: `waits behind the halt (${record.reason}): unsent, still in line`,
      // the `wait, then: … drain` move already sits on its still-held row; said once
      children: [
        'naught to fix on this one; the next drain sends it once the halt clears',
      ],
    };
  // the status line already names the wait; this branch names the move, by key
  if (behind)
    return {
      line: `fix the earlier update first: --uuid ${behind.aheadKey}`,
      children: [
        'see its fix: rhx radio.task.queue get',
        'this one sends on the next drain once that one lands or is dropped',
      ],
    };
  // no fault on record: naught to fix, it waits only for its turn
  if (!detail && !record.reason)
    return { line: 'naught to fix: no fault on record', children: [next] };
  if (!detail)
    return { line: `fix it: ${record.reason}`, children: [...queue, next] };
  return {
    line: `fix it: ${asRadioLineWithoutClassHeader({ line: asRadioErrorHeadline({ message: detail }) })}`,
    children: [...asRadioErrorHintLines({ message: detail }), ...queue, next],
  };
};

/**
 * .what = the full stdout of a radio.task.push, from the fate of its record
 * .why = held reads as held (never lost), a drain lists what went, and the quiet
 *        common path stays today's output plus where it was recorded
 */
export const asRadioPushOutput = (input: {
  pushed: RadioTaskRecordFate | { fate: 'landed'; record: RadioTaskRecord };
  others: RadioTaskRecordFate[];
  home: {
    dir: string;
    place: 'route' | 'unbound' | 'multibound';
    binds: string[];
  };
  backlog: number;
}): string => {
  const { pushed, others, home, backlog } = input;
  const othersSections = asRadioDrainSections({
    fates: others,
    authOverride: null,
  });
  const othersAll = [...othersSections.drained, ...othersSections.closedOrHeld];
  const facts = [
    { line: `task    = ${asRadioTaskRecordLabel(pushed)}`, children: [] },
    { line: `into    = ${asTarget(pushed)}`, children: [] },
  ];

  // already delivered: the local mark answers, naught is sent for it (C3); any backlog
  // the push carried out through an open gate is listed beside it (C6)
  if (pushed.fate === 'landed')
    return [
      '🦫 already delivered',
      ...asRadioTreeLines({
        branches: [
          ...facts,
          { line: `exid    = #${asRadioDeliveredExid(pushed)}`, children: [] },
          ...othersAll,
          ...(othersAll.length ? [asRadioBacklogBranch({ backlog })] : []),
        ],
      }),
    ].join('\n');

  // held: say so first, with why, where, how many, and who lifts it
  if (pushed.fate === 'held')
    return [
      '🦫 held for the radio',
      ...asRadioTreeLines({
        branches: [
          ...facts,
          {
            line: `status  = QUEUED (${asStatusReason({ record: pushed.record })})`,
            children: [],
          },
          { line: asHomeLine({ home }), children: [] },
          ...othersAll,
          asRadioBacklogBranch({ backlog }),
          ...asHeldFixBranches({ held: pushed, others }),
        ],
      }),
    ].join('\n');

  // refused: upstream will never take this replay; closed, loud
  if (pushed.fate === 'refused')
    return [
      '🦫 refused upstream',
      ...asRadioTreeLines({
        branches: [
          ...facts,
          {
            line: `status  = REFUSED (${asRadioRefusalText({ detail: pushed.detail })}) — closed, never retried`,
            children: [],
          },
          ...othersAll,
          asRadioBacklogBranch({ backlog }),
        ],
      }),
    ].join('\n');

  // delivered, alone: today's output, plus where it was recorded
  if (othersAll.length === 0)
    return [
      '🦫 onto the pile!',
      '',
      asTaskDetailOutput({
        task: pushed.task,
        via: pushed.record.via,
        outcome: pushed.outcome,
        cached: null,
        recorded: `${home.dir}/`,
        auth: asAuthSourceShown({ authSource: pushed.authSource }),
      }),
    ].join('\n');

  // delivered, with the backlog it carried out; a partial drain never claims the whole
  return [
    asDrainHeader({ others, backlog }),
    ...asRadioTreeLines({
      branches: [
        ...othersSections.drained,
        {
          line: 'pushed',
          children: [
            asRadioDeliveredRow({
              line: `${asRadioDeliveredLine(pushed)} (${pushed.outcome})`,
              authSource: pushed.authSource,
            }),
          ],
        },
        ...othersSections.closedOrHeld,
        asRadioBacklogBranch({ backlog }),
      ],
    }),
  ].join('\n');
};
