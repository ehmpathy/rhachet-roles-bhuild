/**
 * .what = one receiver the grove daemon started: how to stop it, and whether it ended
 * .why = the host reads each one per pass; defect = a throw the receiver ended on that no bulkhead
 *        may absorb, so the next pass throws it; rest = why it ended, for the status a human reads
 */
export interface PhoneReceiverOne {
  stop: () => Promise<void>;
  isEnded: boolean;
  defect: unknown;
  rest: { why: string; fix: string | null } | null;
}

/**
 * .what = the receivers this grove daemon runs, in its memory: each one live, and each one's rest
 * .note = deliberate mutation: the run loop owns one of these for its life, and each pass updates
 *         it; it is never written to disk, since a receiver is a live socket, not a record
 */
export interface PhoneReceiversLive {
  byKey: Record<string, PhoneReceiverOne | undefined>;
  rests: Record<string, { faults: number; untilMs: number } | undefined>;
}

/**
 * .what = an empty set of live receivers, for a daemon that just began
 * .why = the run loop owns one for its life; each pass of setPhoneReceiversOfGrove updates it
 */
export const genPhoneReceiversLive = (): PhoneReceiversLive => ({
  byKey: {},
  rests: {},
});
