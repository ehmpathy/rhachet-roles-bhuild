import { ConstraintError } from 'helpful-errors';

import type { SdkSlackOutcome } from '@src/access/sdks/sdkSlack';
import { asPhoneAuthGenCommand } from '@src/domain.operations/phone/auth/asPhoneAuthGenCommand';
import { genPhoneMalfunction } from '@src/domain.operations/phone/render/genPhoneMalfunction';

import { asPhoneSlackFaultOfError } from './asPhoneSlackFaultOfError';
import { asPhoneSlackFixOfError } from './asPhoneSlackFixOfError';
import { PHONE_SLACK_LIMITS } from './PHONE_SLACK_LIMITS';

/**
 * .what = casts one auth.test answer that is not OK onto the error `phone.auth gen` throws
 * .why = only slack's own no is a verdict on the token (a ConstraintError, exit 2, the fix is a
 *        human's); a down, slow, or limited slack gave no verdict, so it is a MalfunctionError
 *        (exit 1) in human words, with the rerun that is safe once slack answers
 *
 * .note = the words match what `phone.text` says of the same faults, so a human reads one voice
 * .note = `key` is the token the call proved (the bot token for auth.test, the app token for a
 *         socket open), so a rejection names the one key to rotate
 */
export const genPhoneSlackAuthError = (input: {
  outcome: Exclude<
    SdkSlackOutcome<{ team: string; url: string }>,
    { kind: 'OK' }
  >;
  reach: string;
  workspace: string;
  key: string;
}) => {
  const { outcome, reach } = input;
  const rerun = asPhoneAuthGenCommand({ reach, vault: null });
  const notJudged = `the token for ${reach} was not judged`;

  // slack's own trouble word (internal_error, ratelimited, ...) is no verdict on the token
  const fault =
    outcome.kind === 'NOT_OK'
      ? asPhoneSlackFaultOfError({ error: outcome.error })
      : null;
  if (outcome.kind === 'NOT_OK' && fault)
    return genPhoneMalfunction({
      vibe: 'bummer, slack gave no verdict',
      headline: `slack said ${outcome.error}; ${notJudged}`,
      nodes: [
        {
          text:
            fault.waitS === null
              ? `safe to rerun once slack answers: ${rerun}`
              : `wait ${fault.waitS} s, then rerun: ${rerun}`,
        },
      ],
    });

  // slack's verdict on the token: a real rejection, fixed by a human
  if (outcome.kind === 'NOT_OK')
    return new ConstraintError(
      `slack did not accept the token for ${reach}: ${outcome.error}`,
      {
        hint: asPhoneSlackFixOfError({
          error: outcome.error,
          workspace: input.workspace,
          key: input.key,
        }),
      },
    );

  // every other answer gave no verdict; the token is kept, so the rerun asks for no paste
  if (outcome.kind === 'LIMITED')
    return genPhoneMalfunction({
      vibe: 'bummer, slack asked for a pause',
      headline: `slack rate limit; ${notJudged}`,
      nodes: [{ text: `wait ${outcome.retryAfterS} s, then rerun: ${rerun}` }],
    });
  if (outcome.kind === 'UNREACHABLE')
    return genPhoneMalfunction({
      vibe: 'bummer, slack is out of reach',
      headline: `slack unreachable (${outcome.reason}); ${notJudged}`,
      nodes: [{ text: `safe to rerun once slack answers: ${rerun}` }],
    });
  if (outcome.kind === 'TIMEOUT')
    return genPhoneMalfunction({
      vibe: 'bummer, slack did not answer',
      headline: `no answer from slack in ${PHONE_SLACK_LIMITS.callTimeoutMs / 1000} s; ${notJudged}`,
      nodes: [{ text: `safe to rerun once slack answers: ${rerun}` }],
    });
  return genPhoneMalfunction({
    vibe: 'bummer, slack gave no verdict',
    headline: `slack answered http ${outcome.status}; ${notJudged}`,
    nodes: [{ text: `safe to rerun once slack answers: ${rerun}` }],
  });
};
