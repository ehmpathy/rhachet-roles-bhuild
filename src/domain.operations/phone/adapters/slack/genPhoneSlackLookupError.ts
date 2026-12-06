import type { SdkSlackOutcome } from '@src/access/sdks/sdkSlack';
import { genPhoneMalfunction } from '@src/domain.operations/phone/render/genPhoneMalfunction';
import { genPhoneRefusal } from '@src/domain.operations/phone/render/genPhoneRefusal';

import type { PhoneLookupKind } from '../PhoneAdapter';
import { asPhoneSlackFaultOfError } from './asPhoneSlackFaultOfError';
import { asPhoneSlackFixOfError } from './asPhoneSlackFixOfError';
import { PHONE_SLACK_KEYS } from './PHONE_SLACK_KEYS';
import { PHONE_SLACK_LIMITS } from './PHONE_SLACK_LIMITS';

/**
 * .what = the scope the app needs to list each kind
 */
const SCOPE_OF_KIND: Record<PhoneLookupKind, string> = {
  members: 'users:read',
  channels: 'channels:read',
};

/**
 * .what = casts one lookup answer that is not OK onto the error the lookup throws
 * .why = only slack's own no is a verdict a human fixes (a refusal, exit 2); a down, slow, or
 *        limited slack gave no verdict, so it is a malfunction (exit 1) with the rerun that is safe
 *
 * .note = `missing_scope` names the read scope of the kind: the send's fix names chat:write, which
 *         is not what a lookup lacks
 */
export const genPhoneSlackLookupError = (input: {
  outcome: Exclude<SdkSlackOutcome<unknown>, { kind: 'OK' }>;
  kind: PhoneLookupKind;
  reach: string;
  workspace: string;
}) => {
  const { outcome } = input;
  const rerun = `rhx phone.contacts get --reach ${input.reach} --${input.kind}`;
  const notRead = `the ${input.kind} of ${input.reach} were not read`;

  if (outcome.kind === 'NOT_OK') {
    // slack's own trouble word is no verdict on the token
    const fault = asPhoneSlackFaultOfError({ error: outcome.error });
    if (fault)
      return genPhoneMalfunction({
        vibe: 'bummer, slack gave no list',
        headline: `slack said ${outcome.error}; ${notRead}`,
        nodes: [
          {
            text:
              fault.waitS === null
                ? `safe to rerun once slack answers: ${rerun}`
                : `wait ${fault.waitS} s, then rerun: ${rerun}`,
          },
        ],
      });
    return genPhoneRefusal({
      vibe: 'bummer, slack refused the list',
      headline: `slack did not list the ${input.kind} of ${input.reach}: ${outcome.error}`,
      nodes: [
        {
          text:
            outcome.error === 'missing_scope'
              ? `the app lacks a scope; add ${SCOPE_OF_KIND[input.kind]} under oauth & permissions, then reinstall the app`
              : asPhoneSlackFixOfError({
                  error: outcome.error,
                  workspace: input.workspace,
                  key: PHONE_SLACK_KEYS.token,
                }),
        },
        { text: `then rerun: ${rerun}` },
      ],
    });
  }
  if (outcome.kind === 'LIMITED')
    return genPhoneMalfunction({
      vibe: 'bummer, slack asked for a pause',
      headline: `slack rate limit; ${notRead}`,
      nodes: [{ text: `wait ${outcome.retryAfterS} s, then rerun: ${rerun}` }],
    });
  if (outcome.kind === 'UNREACHABLE')
    return genPhoneMalfunction({
      vibe: 'bummer, slack is out of reach',
      headline: `slack unreachable (${outcome.reason}); ${notRead}`,
      nodes: [{ text: `safe to rerun once slack answers: ${rerun}` }],
    });
  if (outcome.kind === 'TIMEOUT')
    return genPhoneMalfunction({
      vibe: 'bummer, slack did not answer',
      headline: `no answer from slack in ${PHONE_SLACK_LIMITS.callTimeoutMs / 1000} s; ${notRead}`,
      nodes: [{ text: `safe to rerun once slack answers: ${rerun}` }],
    });
  return genPhoneMalfunction({
    vibe: 'bummer, slack gave no list',
    headline: `slack answered http ${outcome.status}; ${notRead}`,
    nodes: [{ text: `safe to rerun once slack answers: ${rerun}` }],
  });
};
