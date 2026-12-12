import type { HeldEntry, HeldState } from './asHeldStates';
import { asRadioReasonBehindOnIssue } from './asRadioReasonBehindOnIssue';

/**
 * .what = the state of the record this one waits behind on its issue, or null when none is held
 * .why = a wait behind a record with no fault owes no fix; the row must say so
 */
export const asStateAhead = (input: {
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
