import { asHeldStateLines } from './asHeldStateLines';
import { asHeldStates, type HeldEntry, type HeldState } from './asHeldStates';
import { asRadioAuthShown } from './asRadioAuthShown';
import { asRadioQueueFixLines } from './asRadioQueueFixLines';
import { asRadioReplayWarnLines } from './asRadioReplayWarnLines';
import { asRadioTaskRecordLabel } from './asRadioTaskRecordLabel';
import { asRadioTaskRepoSlug } from './asRadioTaskRepoSlug';
import { asRadioTreeLines } from './asRadioTreeLines';
import { asStateAhead } from './asStateAhead';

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
  const phrases: [HeldState, string, boolean][] = [
    ['held at gate', 'at a gate', false],
    ['set aside', 'set aside', true],
    ['halted', 'halted', true],
    ['behind the halt', 'behind the halt', false],
    ['waits behind', 'behind an earlier update to the same issue', false],
    ['not reached', 'not reached', false],
  ];
  return phrases.flatMap(([state, phrase, isCodeShown]) => {
    const matched = entries.filter((one) => one.state === state);
    if (!matched.length) return [];
    const codes = [
      ...new Set(matched.flatMap(({ entry }) => entry.record.reason ?? [])),
    ];
    return isCodeShown && codes.length
      ? [`${matched.length} ${phrase} (${codes.join(', ')})`]
      : [`${matched.length} ${phrase}`];
  });
};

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

  // stop reminder: one line, or naught. a set-aside task re-faults on the next push, so the
  // line points to its fix; a halted one waits out its wall; else the next push delivers
  const tail = (() => {
    if (states.includes('set aside'))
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
  if (count === 0) return '🦫 naught held for the radio';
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
            lead: 'state',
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
                authOverride: null,
                detail: null,
              }),
            ],
          };
        }),
        {
          line: isAnyOwed
            ? 'then the next push, or `rhx radio.task.queue drain`, delivers the backlog'
            : 'the radio is open, so the next push, or `rhx radio.task.queue drain`, delivers the backlog',
          children: [],
        },
      ],
    }),
  ].join('\n');
};
