import type { RadioTaskRecord } from '@src/domain.objects/RadioTaskRecord';

import { asRadioVouchCommand } from '../promise/asRadioVouchCommand';
import { isRadioPromiseHoldReason } from '../promise/isRadioPromiseHoldReason';
import { RADIO_PROMISE_HOLD_DETAIL } from '../promise/RADIO_PROMISE_HOLD_DETAIL';
import { asRadioAuthShown } from './asRadioAuthShown';
import { asRadioAwaitPromiseCountLine } from './asRadioAwaitPromiseCountLine';
import { asRadioQueueFixLines } from './asRadioQueueFixLines';
import { asRadioReasonBehindOnIssue } from './asRadioReasonBehindOnIssue';
import { asRadioReplayWarnLines } from './asRadioReplayWarnLines';
import { asRadioTaskRecordLabel } from './asRadioTaskRecordLabel';
import { asRadioTaskRecordPath } from './asRadioTaskRecordPath';
import { asRadioTaskRecordState } from './asRadioTaskRecordState';
import { asRadioTaskRepoSlug } from './asRadioTaskRepoSlug';
import { asRadioTreeLines } from './asRadioTreeLines';
import { isRadioTaskRecordTextUnvouched } from './isRadioTaskRecordTextUnvouched';

type HeldEntry = { record: RadioTaskRecord; dir: string; lift: string | null };
type HeldState = ReturnType<typeof asRadioTaskRecordState> | 'behind the halt';

/**
 * .what = the state of each held record, read against the whole backlog, in line order
 * .why = two states turn on the rest of the line, not the record alone:
 *        - a record behind an earlier update waits only while that record is still held; once
 *          it is dropped or delivered, the next drain re-checks it, so a stale `behind:` reason
 *          must not read as a live wait
 *        - the halter and every record behind it carry one halt reason; the first in line with
 *          it met the wall, the rest sat behind it unsent, as the drain's "behind the halt" says
 *
 * .note = `held` is oldest first (getAllRadioTaskRecordsHeld), which is the drain's line order
 */
const asHeldStates = (input: { held: HeldEntry[] }): HeldState[] => {
  const keysHeld = new Set(input.held.map(({ record }) => record.key));
  const states = input.held.map((entry) => asRadioTaskRecordState(entry));
  return states.map((state, index) => {
    const { record } = input.held[index]!;
    const behind = asRadioReasonBehindOnIssue({ reason: record.reason });
    if (state === 'waits behind' && behind && !keysHeld.has(behind.aheadKey))
      return 'not reached';
    const isHalterEarlier = input.held
      .slice(0, index)
      .some(
        (other, indexOther) =>
          states[indexOther] === 'halted' &&
          other.record.reason === record.reason,
      );
    if (state === 'halted' && isHalterEarlier) return 'behind the halt';
    return state;
  });
};

/**
 * .what = the state of the record this one waits behind on its issue, or null when none is held
 * .why = a wait behind a record with no fault owes no fix; the row must say so
 */
const asStateAhead = (input: {
  held: HeldEntry[];
  states: HeldState[];
  entry: HeldEntry;
}): HeldState | null => {
  const behind = asRadioReasonBehindOnIssue({
    reason: input.entry.record.reason,
  });
  if (!behind) return null;
  const indexAhead = input.held.findIndex(
    ({ record }) => record.key === behind.aheadKey,
  );
  return indexAhead < 0 ? null : input.states[indexAhead]!;
};

/**
 * .what = the state lines of one held record: the plain word, the code it rests on, and for a
 *         record behind another, a pointer to the fix that frees it
 * .why = a reader acts on the word (lift, amend, wait); the code is what `asRadioQueueFixLines`
 *        and a search of the logs key on
 */
const asHeldStateLines = (input: {
  entry: HeldEntry;
  state: HeldState;
  stateAhead: HeldState | null;
}): string[] => {
  const { record } = input.entry;
  const { state } = input;
  const behind = asRadioReasonBehindOnIssue({ reason: record.reason });

  // behind an earlier update that carries no fault now (e.g. just amended): naught to fix
  // first, so do not send the reader to fix it again
  if (state === 'waits behind' && behind && input.stateAhead === 'not reached')
    return [
      `state: waits behind ${behind.aheadKey} (same issue #${behind.exid})`,
      `sends right after ${behind.aheadKey} on the next drain`,
    ];

  // in line behind the record that met a wall: unsent, it goes once the halt clears
  if (state === 'behind the halt')
    return [
      `state: behind the halt (${record.reason}): unsent, still in line; the next drain sends it once the halt clears`,
    ];

  // behind an earlier update to the same issue, still held: name it, and point to its fix
  if (state === 'waits behind' && behind)
    return [
      `state: waits behind ${behind.aheadKey} (same issue #${behind.exid})`,
      `fix ${behind.aheadKey} above (amend, lift, or drop it); this one sends on the next drain after`,
    ];

  // behind a record no longer held: the wait is stale, the next drain re-checks it
  if (behind)
    return [
      `state: not reached (was behind ${behind.aheadKey}, no longer held; re-checked on next drain)`,
    ];

  // held for its promise: a drain holds it again until its text is read and vouched for
  if (state === 'awaits promise')
    return [
      `state: awaits promise (${record.reason}): a drain sends it only once vouched for`,
    ];

  // no reason on record: naught holds it but its turn
  if (!record.reason)
    return [`state: ${state} (no fault on record; the next drain sends it)`];

  // a gate reason on a record whose gate has since opened is history, not a cause
  if (state === 'not reached')
    return [`state: not reached (last held: ${record.reason}; since opened)`];

  // a promise hold whose gate has since shut: its claim rides here; the fix lines carry only moves
  if (isRadioPromiseHoldReason(record.reason))
    return [`state: ${state} (${record.reason}): ${RADIO_PROMISE_HOLD_DETAIL}`];
  return [`state: ${state} (${record.reason})`];
};

/**
 * .what = how many held records sit in each state, as stop-line phrases ("2 set aside (upstream:auth)")
 * .why = the stop line is one line; a count per state tells the human which move is owed
 *        before they run `queue get`. a fault code rides beside its count, never as a `fix:`,
 *        since a code is not a move
 */
const asStateCountPhrases = (input: {
  held: HeldEntry[];
  states: HeldState[];
}): string[] => {
  const entries = input.held.map((entry, index) => ({
    entry,
    state: input.states[index],
  }));
  // a phrase reads after its count, so the verb agrees with it ("1 awaits", "2 await")
  const phrases: [HeldState, (count: number) => string, boolean][] = [
    ['held at gate', () => 'at a gate', false],
    ['set aside', () => 'set aside', true],
    ['halted', () => 'halted', true],
    ['behind the halt', () => 'behind the halt', false],
    ['waits behind', () => 'behind an earlier update to the same issue', false],
    [
      'awaits promise',
      (count) => `${count === 1 ? 'awaits' : 'await'} an anonymized promise`,
      true,
    ],
    ['not reached', () => 'not reached', false],
  ];
  return phrases.flatMap(([state, asPhrase, isCodeShown]) => {
    const matched = entries.filter((one) => one.state === state);
    if (!matched.length) return [];
    const phrase = asPhrase(matched.length);
    const codes = [
      ...new Set(matched.flatMap(({ entry }) => entry.record.reason ?? [])),
    ];
    return isCodeShown && codes.length
      ? [`${matched.length} ${phrase} (${codes.join(', ')})`]
      : [`${matched.length} ${phrase}`];
  });
};

/**
 * .what = the last line of the held list: what delivers the backlog
 * .why = a record that awaits a promise is not delivered by the next push or a plain drain, so
 *        the footer counts it apart and names its one move
 * .note = a record held for another reason, whose text goes to gh.issues with no promise, may yet
 *         meet a public repo; the list reads no visibility, so the footer names the vouch it needs
 */
const asFooterLine = (input: {
  held: HeldEntry[];
  states: HeldState[];
  isAnyOwed: boolean;
}): string => {
  const awaits = input.states.filter((state) => state === 'awaits promise');
  if (awaits.length)
    return `the next push, or \`rhx radio.task.queue drain\`, delivers the rest; ${asRadioAwaitPromiseCountLine({ count: awaits.length })}`;
  const hedge = input.held.some(({ record }) =>
    isRadioTaskRecordTextUnvouched({ record }),
  )
    ? `; for a public repo, check each and vouch first: \`${asRadioVouchCommand({ key: null })}\``
    : '';
  return input.isAnyOwed
    ? `then the next push, or \`rhx radio.task.queue drain\`, delivers the backlog${hedge}`
    : `the radio is open, so the next push, or \`rhx radio.task.queue drain\`, delivers the backlog${hedge}`;
};

/**
 * .what = the one line the queue list prints where no task waits
 * .why = the ship judges read the queue by this line, whole; a task titled with the same word
 *        must never read as an empty queue
 */
export const RADIO_QUEUE_EMPTY_LINE = '🦫 naught held for the radio';

/**
 * .what = the held backlog, for a human who asks, or as a one-line stop reminder
 * .why = the clone reminds the human at stop: what waits, and how to free it.
 *        the reminder is one line (token-light) and naught when none is held
 *
 * .note = mode 'list' returns a tree; mode 'hook.onStop' returns one line, or null
 * .note = one row per task, by design. the push output details ONE task (task/into/status/held at);
 *         a backlog may hold many, so the list trades that detail for a row each. the label
 *         pair (`lift it (human):` ↔ `fix it:`) matches the push output on purpose; the one-line
 *         stop reminder keeps its own terse `lift:`
 */
export const asRadioHeldOutput = (input: {
  held: HeldEntry[];
  mode: 'list' | 'hook.onStop';
}): string | null => {
  const { held, mode } = input;
  const count = held.length;
  const noun = count === 1 ? 'task' : 'tasks';
  const them = count === 1 ? 'it' : 'them';
  const states = asHeldStates({ held });
  const lifts = [...new Set(held.flatMap(({ lift }) => (lift ? [lift] : [])))];
  const isAnyOwed = states.some((state) => state !== 'not reached');

  // stop reminder: one line, or naught. a set-aside task re-faults on the next push, and one that
  // awaits a promise is held again, so the line points to their fixes; a halted one waits out
  // its wall; else the next push delivers
  const tail = (() => {
    if (states.includes('set aside') || states.includes('awaits promise'))
      return 'see each fix: rhx radio.task.queue get';
    if (states.includes('halted')) return `the next drain retries ${them}`;
    return `next push delivers ${them}`;
  })();
  if (mode === 'hook.onStop' && count === 0) return null;
  if (mode === 'hook.onStop' && isAnyOwed)
    return `🦫 ${count} ${noun} held for the radio · ${[
      ...asStateCountPhrases({ held, states }),
      ...(lifts.length ? [`lift: ${lifts.join(' + ')}`] : []),
    ].join(' · ')} · ${tail}`;
  if (mode === 'hook.onStop')
    return `🦫 ${count} ${noun} held, the radio is open · next push delivers ${them}`;

  // list: the whole backlog, one row per record with its state, then its lift or its fixes
  if (count === 0) return RADIO_QUEUE_EMPTY_LINE;
  return [
    '🦫 held for the radio',
    ...asRadioTreeLines({
      branches: [
        ...held.map((entry, index) => {
          // every row reads state, then auth, then its moves, so one column scans down the list
          const [lineState, ...linesMove] = asHeldStateLines({
            entry,
            state: states[index]!,
            stateAhead: asStateAhead({ held, states, entry }),
          });
          return {
            line: `${entry.record.key} ${asRadioTaskRecordLabel(entry)} → ${asRadioTaskRepoSlug({ repo: entry.record.repo })}`,
            children: [
              lineState!,
              `auth: ${asRadioAuthShown({ auth: entry.record.auth })}`,
              ...linesMove,
              ...(entry.lift ? [`lift it (human): ${entry.lift}`] : []),
              ...asRadioReplayWarnLines({ record: entry.record }),
              ...asRadioQueueFixLines({
                record: entry.record,
                recordPath: asRadioTaskRecordPath(
                  { dir: entry.dir, key: entry.record.key },
                  { cwd: process.cwd() }, // cwd is the repo root, by contract (rule.forbid.cwd-override)
                ),
                authOverride: null,
                detail: null,
              }),
            ],
          };
        }),
        { line: asFooterLine({ held, states, isAnyOwed }), children: [] },
      ],
    }),
  ].join('\n');
};
