import { addDuration, type IsoTimeStamp, toMilliseconds } from 'iso-time';

import {
  RADIO_HELD_BOUND,
  RADIO_HELD_BOUND_TEXT,
} from '@src/domain.objects/RadioHeldBound';
import type { RadioTaskRecord } from '@src/domain.objects/RadioTaskRecord';

import { asRadioAgeText } from './asRadioAgeText';
import type {
  RadioTaskRecordAge,
  RadioTaskRecordAgeBy,
} from './asRadioTaskRecordAge';
import { asRadioTaskRepoSlug } from './asRadioTaskRepoSlug';
import { isRadioAskWhole } from './isRadioAskWhole';

/**
 * .what = a queued record beside its age and the command that lifts its gate: the shape the
 *         verdict judges
 * .note = lift is null when the record's gate is open
 */
export type AgedRecord = {
  record: RadioTaskRecord;
  lift: string | null;
} & RadioTaskRecordAge;

/**
 * .what = is the record's age past the bound (not at it)
 */
const isRadioAgePastBound = (input: { aged: AgedRecord }): boolean =>
  toMilliseconds(input.aged.age) > toMilliseconds(RADIO_HELD_BOUND);

/**
 * .what = the age source in the words a seat reads: the stamp the first push wrote, or the file's
 *         last write
 * .why = `heldAt` names a field of the age file, which no seat has seen; the label names the fact
 */
const AGE_BY_TEXT: Record<RadioTaskRecordAgeBy, string> = {
  heldAt: 'push stamp',
  'file mtime': 'file mtime',
};

/**
 * .what = one record's facts on one line: its age, its age source, and its owner
 */
const asRadioAgeOwnerText = (input: { aged: AgedRecord }): string =>
  `held ${asRadioAgeText({ age: input.aged.age })} (by ${AGE_BY_TEXT[input.aged.ageBy]}) · owner ${input.aged.record.ownerSeat ?? 'none recorded'}`;

/**
 * .what = the acts one blocked record offers, in the order they unblock it
 * .why = a drain delivers only a record whose gate is open, so a record at a shut gate names the
 *        human's lift first; else drain is the first act
 */
const asRadioStopBlockActs = (input: { aged: AgedRecord }): string[] => {
  const key = input.aged.record.key;
  const deliver = input.aged.lift
    ? [
        `   │  ├─ its gate is shut; lift it (a human's act): ${input.aged.lift}`,
        '   │  ├─ then deliver it: rhx radio.task.queue drain',
      ]
    : ['   │  ├─ deliver it: rhx radio.task.queue drain'];
  return [
    ...deliver,
    `   │  ├─ or drop it: rhx radio.task.queue del --uuid ${key} --why "<why>"`,
    "   │  └─ if its next act is a human's, ask them, then record the ask:",
    `   │     rhx radio.task.queue set --uuid ${key} --awaiting-human <who> --ask <ref>`,
  ];
};

/**
 * .what = the stderr block of a blocked stop: a ConstraintError header, then each record past the
 *         bound with the acts this seat can run on it
 */
const asRadioStopBlockText = (input: { blocks: AgedRecord[] }): string => {
  const count = input.blocks.length;
  const header =
    count === 1
      ? `✋ ConstraintError: 1 held radio record is past the ${RADIO_HELD_BOUND_TEXT} bound, and you can move it; the stop waits until you do`
      : `✋ ConstraintError: ${count} held radio records are past the ${RADIO_HELD_BOUND_TEXT} bound, and you can move them; the stop waits until each moves`;
  const branches = input.blocks.flatMap((aged) => [
    `   ├─ ${aged.record.key} → ${asRadioTaskRepoSlug({ repo: aged.record.repo })} · ${asRadioAgeOwnerText({ aged })} · why queued: ${aged.record.reason ?? 'none recorded'}`,
    ...asRadioStopBlockActs({ aged }),
  ]);
  return [
    header,
    ...branches,
    '   └─ a record that waits on a human, with its ask recorded, never blocks the stop',
  ].join('\n');
};

/**
 * .what = the systemMessage: the stock line, plus each record that waits on a human
 */
const asRadioReminderMessage = (input: {
  stockLine: string | null;
  waits: AgedRecord[];
}): string | null => {
  // no queued record: naught to say
  if (input.stockLine === null) return null;

  // none waits on a human: the stock line alone
  if (!input.waits.length) return input.stockLine;

  // else the stock line, then which of its records wait on a human: the human once, each fact
  // behind its label. "of these" marks the waits as a subset of the stock count, not a second set
  const waitText = input.waits
    .map(
      (aged) =>
        `waits on ${aged.record.awaitingHuman}: uuid ${aged.record.key} · held ${asRadioAgeText({ age: aged.age })} · owner ${aged.record.ownerSeat ?? 'none recorded'} · ask ${aged.record.askRef}`,
    )
    .join(' · ');
  return `${input.stockLine} · of these, ${waitText}`;
};

/**
 * .what = the instant a record under the bound crosses it: one second past the bound
 */
const asRadioBoundCrossAt = (input: { aged: AgedRecord }): IsoTimeStamp =>
  addDuration(input.aged.since, { ...RADIO_HELD_BOUND, seconds: 1 });

/**
 * .what = the instant a shown age's text next changes: its next whole minute
 * .why = the age text reads in whole minutes, so a kept verdict that shows an age goes stale at the
 *        next minute, or it would show `held 5m` for hours
 */
const asRadioAgeTextNextAt = (input: { aged: AgedRecord }): IsoTimeStamp =>
  addDuration(input.aged.since, {
    minutes: Math.floor(toMilliseconds(input.aged.age) / 60_000) + 1,
  });

/**
 * .what = the instant the verdict goes stale: the earliest of each under-bound record's cross, and
 *         each shown age's next minute
 * .why = a kept verdict replays until a clock could change it; null when none can
 */
const asRadioReminderStaleAt = (input: {
  under: AgedRecord[];
  shown: AgedRecord[];
}): IsoTimeStamp | null => {
  // every instant a clock alone could change the verdict
  const instants = [
    ...input.under.map((aged) => asRadioBoundCrossAt({ aged })),
    ...input.shown.map((aged) => asRadioAgeTextNextAt({ aged })),
  ];

  // none: no clock can change the verdict
  if (!instants.length) return null;

  // else the earliest
  return instants.reduce((a, b) => (Date.parse(a) <= Date.parse(b) ? a : b));
};

/**
 * .what = the stop reminder's verdict over the queued records: the stock line (plus each record that
 *         waits on a human), and a block when a record this worktree can move is past the bound
 * .why = a stale record must stop the seat that owns it, and a record that waits on a human with the
 *        ask on file must never block a seat on the human's inaction
 */
export const asRadioHeldReminderVerdict = (input: {
  stockLine: string | null;
  aged: AgedRecord[];
}): {
  stdout: string | null;
  stderr: string | null;
  exitCode: 0 | 2;
  staleAt: IsoTimeStamp | null;
} => {
  // sort each record by the act it owes
  // only a whole ask lets a stale record pass: the seat did its part, the rest is the human's
  const waits = input.aged.filter((aged) => isRadioAskWhole(aged.record));
  const ours = input.aged.filter((aged) => !isRadioAskWhole(aged.record));
  const blocks = ours.filter((aged) => isRadioAgePastBound({ aged }));
  const under = ours.filter((aged) => !isRadioAgePastBound({ aged }));

  // the message, the block, and when the verdict goes stale
  const message = asRadioReminderMessage({ stockLine: input.stockLine, waits });
  return {
    stdout:
      message === null ? null : JSON.stringify({ systemMessage: message }),
    stderr: blocks.length ? asRadioStopBlockText({ blocks }) : null,
    exitCode: blocks.length ? 2 : 0,
    staleAt: asRadioReminderStaleAt({ under, shown: [...waits, ...blocks] }),
  };
};
