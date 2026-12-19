import type { RhachetCloneSayRaw } from '@src/access/sdks/sdkRhachetClone';
import type { PhoneTextStatus } from '@src/domain.objects/phone/PhoneTextStatus';

import { asPhoneReasonOfPeerReach } from './asPhoneReasonOfPeerReach';
import { asPhoneSayRecord } from './asPhoneSayRecord';

/**
 * .what = the wait reason of a say withheld at a screen rhachet could not read
 * .note = rhachet reads a pane mid-turn as an unrecognized screen; the reason names both, so a
 *         sender does not read a busy peer as a broken one
 */
const PHONE_REASON_OF_FOCUS_UNRECOGNIZED =
  'peer not at its prompt (mid-turn, or an unrecognized screen)';

/**
 * .note = the keys are rhachet's own reason slugs
 */
const REASON_OF_WITHHELD: Record<string, string> = {
  'modal-holds-focus': 'peer at a modal',
  'input-region-dirty': 'peer input box holds typed text',
  'focus-unrecognized': PHONE_REASON_OF_FOCUS_UNRECOGNIZED,
};

/**
 * .what = reads one raw `clone say` result into a phone status
 * .why = rhachet reports a say in two channels and many verdicts; the phone has five statuses.
 *        the table is the vision's: a sure delivery is DELIVERED, a wait the peer can lift stays
 *        QUEUED, and an unconfirmed say is FAULTED, never retried, since a resend could say it
 *        twice
 *
 * .note = a say's absent clone, dead clone, and `withheld` all exit 2; the class is read from the
 *         stderr json, never from the exit code (Q10)
 * .note = a peer that does not exist never reaches a say: the daemon refuses it from the roster
 *         first. a clone that vanishes between the roster read and the say lands FAULTED here
 * .note = an `absent` or `unreadable` FAULTED is not yet final: the daemon reads the receiver's
 *         story for proof before it settles (`getOnePhoneSayOutcomeChecked`)
 */
export const asPhoneSayOutcome = (input: {
  raw: RhachetCloneSayRaw;
}): ReturnType<typeof asPhoneSayOutcomeOfRecord> =>
  asPhoneSayOutcomeOfRecord({ record: asPhoneSayRecord(input) });

/**
 * .what = reads one parsed say record into a phone status
 * .why = a caller that already parsed the say (to read its verdict) derives the status from that
 *        same parse, so the raw shape has one owner
 */
export const asPhoneSayOutcomeOfRecord = (input: {
  record: ReturnType<typeof asPhoneSayRecord>;
}):
  | { status: Extract<PhoneTextStatus, 'DELIVERED'>; reason: null }
  | {
      status: Extract<PhoneTextStatus, 'QUEUED' | 'FAULTED'>;
      reason: string;
    } => {
  const { record } = input;

  // success: the record rides stdout; a blank verdict still names that it said naught
  if (record.isExitClean) {
    if (record.verdict === 'released' || record.verdict === 'enqueued')
      return { status: 'DELIVERED', reason: null };
    return {
      status: 'FAULTED',
      reason:
        [record.verdict ?? 'unreadable', record.reason]
          .filter(Boolean)
          .join(': ') || 'say returned no verdict',
    };
  }

  // failure: the error rides stderr; one that does not parse proves naught
  if (!record.isReadable)
    return {
      status: 'FAULTED',
      reason: 'say failed; its output was unreadable',
    };

  // a dead or deaf clone may come back; the text waits, its reach and rhachet's cause named
  if (record.reachState === 'DEAD' || record.reachState === 'DEAF')
    return {
      status: 'QUEUED',
      reason: asPhoneReasonOfPeerReach({
        reachState: record.reachState,
        reachCause: record.reachCause,
      }),
    };

  // a withheld say waits for the peer's screen to clear; never forced
  if (record.verdict === 'withheld')
    return {
      status: 'QUEUED',
      reason:
        REASON_OF_WITHHELD[record.reason ?? ''] ??
        `peer withheld it (${record.reason ?? 'no reason'})`,
    };

  // all else could not be confirmed; a resend could duplicate, so the sender decides
  return {
    status: 'FAULTED',
    reason:
      [record.verdict, record.reason].filter(Boolean).join(': ') ||
      record.message ||
      'say failed',
  };
};
