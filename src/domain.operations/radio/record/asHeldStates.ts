import type { RadioTaskRecord } from '@src/domain.objects/RadioTaskRecord';

import { asRadioReasonBehindOnIssue } from './asRadioReasonBehindOnIssue';
import { asRadioTaskRecordState } from './asRadioTaskRecordState';

export type HeldEntry = { record: RadioTaskRecord; lift: string | null };
export type HeldState =
  | ReturnType<typeof asRadioTaskRecordState>
  | 'behind the halt';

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
export const asHeldStates = (input: { held: HeldEntry[] }): HeldState[] => {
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
