import { given, then, when } from 'test-fns';

import { asPhoneSlackFaultOfError } from './asPhoneSlackFaultOfError';
import { PHONE_SLACK_LIMITS } from './PHONE_SLACK_LIMITS';

const TEST_CASES = [
  {
    description: 'ratelimited names the wait and says the post never landed',
    given: { error: 'ratelimited' },
    expect: {
      reason: `slack rate limit; safe to send again in ${PHONE_SLACK_LIMITS.ratelimitedWaitS} s`,
      mayHaveLanded: false,
      waitS: PHONE_SLACK_LIMITS.ratelimitedWaitS,
    },
  },
  {
    description: 'internal_error says slack may have the post',
    given: { error: 'internal_error' },
    expect: {
      reason:
        'slack said internal_error; slack may have it, so check slack before a resend',
      mayHaveLanded: true,
      waitS: null,
    },
  },
  {
    description: 'fatal_error says slack may have the post',
    given: { error: 'fatal_error' },
    expect: {
      reason:
        'slack said fatal_error; slack may have it, so check slack before a resend',
      mayHaveLanded: true,
      waitS: null,
    },
  },
  {
    description: 'service_unavailable is safe to send again',
    given: { error: 'service_unavailable' },
    expect: {
      reason: 'slack said service_unavailable; safe to send again',
      mayHaveLanded: false,
      waitS: null,
    },
  },
  {
    description: 'a verdict word is no fault',
    given: { error: 'channel_not_found' },
    expect: null,
  },
  {
    description: 'an empty word is no fault',
    given: { error: '' },
    expect: null,
  },
  {
    description: 'a prototype word is no fault',
    given: { error: 'constructor' },
    expect: null,
  },
];

describe('asPhoneSlackFaultOfError', () => {
  given('[case1] each ok:false word slack may send', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the fault matches', () => {
          expect(asPhoneSlackFaultOfError(thisCase.given)).toEqual(
            thisCase.expect,
          );
        });
      }),
    );
  });
});
