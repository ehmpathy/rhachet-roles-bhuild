import type { HeldEntry, HeldState } from './asHeldStates';
import { asRadioReasonBehindOnIssue } from './asRadioReasonBehindOnIssue';

/**
 * .what = the state lines of one held record: the plain word, the code it rests on, and for a
 *         record behind another, a pointer to the fix that frees it
 * .why = a reader acts on the word (lift, amend, wait); the code is what `asRadioQueueFixLines`
 *        and a search of the logs key on
 *
 * .note = `lead` names the first line: the queue list leads `state`, the release gate leads `waits`
 */
export const asHeldStateLines = (input: {
  entry: HeldEntry;
  state: HeldState;
  stateAhead: HeldState | null;
  lead: 'state' | 'waits';
}): string[] => {
  const { record } = input.entry;
  const { state, lead } = input;
  const behind = asRadioReasonBehindOnIssue({ reason: record.reason });

  // the gate's lead `waits:` already says it, so its line reads `behind`, never `waits: waits behind`
  const waitsBehind = lead === 'waits' ? 'behind' : 'waits behind';

  // behind an earlier update that carries no fault now (e.g. just amended): naught to fix
  // first, so do not send the reader to fix it again
  if (state === 'waits behind' && behind && input.stateAhead === 'not reached')
    return [
      `${lead}: ${waitsBehind} ${behind.aheadKey} (same issue #${behind.exid})`,
      `sends right after ${behind.aheadKey} on the next drain`,
    ];

  // in line behind the record that met a wall: unsent, it goes once the halt clears
  if (state === 'behind the halt')
    return [
      `${lead}: behind the halt (${record.reason}): unsent, still in line; the next drain sends it once the halt clears`,
    ];

  // behind an earlier update to the same issue, still held: name it, and point to its fix
  if (state === 'waits behind' && behind)
    return [
      `${lead}: ${waitsBehind} ${behind.aheadKey} (same issue #${behind.exid})`,
      `fix ${behind.aheadKey} above (amend, lift, or drop it); this one sends on the next drain after`,
    ];

  // behind a record no longer held: the wait is stale, the next drain re-checks it
  if (behind)
    return [
      `${lead}: not reached (was behind ${behind.aheadKey}, no longer held; re-checked on next drain)`,
    ];

  // no reason on record: naught holds it but its turn
  // (the gate leaves out the drain's promise: a shut gate sends naught, and its lift line says so)
  if (!record.reason && lead === 'waits')
    return [`${lead}: ${state} (no fault on record yet)`];
  if (!record.reason)
    return [`${lead}: ${state} (no fault on record; the next drain sends it)`];

  // a gate reason on a record whose gate has since opened is history, not a cause
  if (state === 'not reached')
    return [`${lead}: not reached (last held: ${record.reason}; since opened)`];
  return [`${lead}: ${state} (${record.reason})`];
};
