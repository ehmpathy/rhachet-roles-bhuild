import { PHONE_SLACK_LIMITS } from './PHONE_SLACK_LIMITS';

/**
 * .what = the fault slack's ok:false word names, or null when the word is a verdict
 * .why = slack puts its own trouble in the same `ok:false` body as its no; one reader splits the
 *        two, so a post, a hello, and an auth proof all read a transient word as a fault
 */
export const asPhoneSlackFaultOfError = (input: {
  error: string;
}): { reason: string; mayHaveLanded: boolean; waitS: number | null } | null => {
  // an own key only, so a word like `constructor` is never read off the prototype
  if (!Object.keys(PHONE_SLACK_LIMITS.errorsOfFault).includes(input.error))
    return null;
  const fault = PHONE_SLACK_LIMITS.errorsOfFault[input.error];
  if (!fault) return null;
  if (input.error === 'ratelimited')
    return {
      reason: `slack rate limit; safe to send again in ${PHONE_SLACK_LIMITS.ratelimitedWaitS} s`,
      mayHaveLanded: false,
      waitS: PHONE_SLACK_LIMITS.ratelimitedWaitS,
    };
  return {
    reason: fault.mayHaveLanded
      ? `slack said ${input.error}; slack may have it, so check slack before a resend`
      : `slack said ${input.error}; safe to send again`,
    mayHaveLanded: fault.mayHaveLanded,
    waitS: null,
  };
};
