import type { SdkSlackOutcome } from '@src/access/sdks/sdkSlack';
import type { PhoneEmitOutcome } from '@src/domain.objects/phone/PhoneEmitOutcome';

import { asPhoneSlackFaultOfError } from './asPhoneSlackFaultOfError';
import { asPhoneSlackFixOfError } from './asPhoneSlackFixOfError';
import { PHONE_SLACK_KEYS } from './PHONE_SLACK_KEYS';
import { PHONE_SLACK_LIMITS } from './PHONE_SLACK_LIMITS';

/**
 * .what = the slack words that say no member or channel has the stored id
 */
const ERRORS_OF_WRONG_ID = [
  'channel_not_found',
  'user_not_found',
  'cannot_dm_bot',
];

/**
 * .what = casts one chat.postMessage answer onto a fate
 * .why = the whole fate table lives here: slack's no is REFUSED (the fix is a human's), and a
 *        fault is FAULTED with whether slack may have the text, so a resend never doubles a buzz
 *        on a human's phone unseen. slack's own trouble words (internal_error, ratelimited, ...)
 *        are faults too, though slack sends them as ok:false; see PHONE_SLACK_LIMITS.errorsOfFault
 */
export const asPhoneSlackEmitOutcome = (input: {
  outcome: SdkSlackOutcome<{ ts: string }>;
  workspace: string;
  address: string;
}): PhoneEmitOutcome => {
  const outcome = input.outcome;
  if (outcome.kind === 'OK') {
    // an ok with no message id names no thread for a reply, and slack may have the post
    if (!outcome.ts)
      return {
        fate: 'FAULTED',
        reason:
          'slack said ok but named no message id; slack may have it, so check slack before a resend',
        mayHaveLanded: true,
      };
    return { fate: 'DELIVERED', exid: outcome.ts };
  }
  if (outcome.kind === 'NOT_OK') {
    // slack's own trouble rides in ok:false too; it is no verdict, so it is a fault, not a refusal
    const fault = asPhoneSlackFaultOfError({ error: outcome.error });
    if (fault)
      return {
        fate: 'FAULTED',
        reason: fault.reason,
        mayHaveLanded: fault.mayHaveLanded,
      };
    return {
      fate: 'REFUSED',
      reason: `slack said ${outcome.error}`,
      fix: asPhoneSlackFixOfError({
        error: outcome.error,
        workspace: input.workspace,
        key: PHONE_SLACK_KEYS.token,
        address: input.address,
      }),
      isIdWrong: ERRORS_OF_WRONG_ID.includes(outcome.error),
    };
  }
  if (outcome.kind === 'LIMITED')
    return {
      fate: 'FAULTED',
      reason: `slack rate limit; safe to send again in ${outcome.retryAfterS} s`,
      mayHaveLanded: false,
    };
  if (outcome.kind === 'UNREACHABLE')
    return {
      fate: 'FAULTED',
      reason: `slack unreachable (${outcome.reason}); safe to send again`,
      mayHaveLanded: false,
    };
  if (outcome.kind === 'TIMEOUT')
    return {
      fate: 'FAULTED',
      reason: `no answer from slack in ${PHONE_SLACK_LIMITS.callTimeoutMs / 1000} s; slack may have it, so check slack before a resend`,
      mayHaveLanded: true,
    };
  // a 5xx may follow a post slack kept; a 4xx other than 429 is refused before any post
  const isServerSide = outcome.status >= 500;
  return {
    fate: 'FAULTED',
    reason: isServerSide
      ? `slack answered http ${outcome.status}; slack may have it, so check slack before a resend`
      : `slack answered http ${outcome.status}; safe to send again`,
    mayHaveLanded: isServerSide,
  };
};
