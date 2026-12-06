import { given, then, when } from 'test-fns';

import { asPhoneSlackEmitOutcome } from './asPhoneSlackEmitOutcome';

const TEST_CASES = [
  {
    description: 'an ok post is DELIVERED with its ts as the exid',
    given: { outcome: { kind: 'OK' as const, ts: '1764446400.123456' } },
    expect: { fate: 'DELIVERED', exid: '1764446400.123456' },
  },
  {
    description: 'slack ok:false is REFUSED with the fix for its word',
    given: { outcome: { kind: 'NOT_OK' as const, error: 'not_in_channel' } },
    expect: { fate: 'REFUSED', fixContains: '/invite', isIdWrong: false },
  },
  {
    description: 'a typo id is REFUSED, and marks the id wrong',
    given: { outcome: { kind: 'NOT_OK' as const, error: 'channel_not_found' } },
    expect: { fate: 'REFUSED', fixContains: 'recheck the id', isIdWrong: true },
  },
  {
    description: 'an unknown slack word is still REFUSED, and names the word',
    given: { outcome: { kind: 'NOT_OK' as const, error: 'brand_new_error' } },
    expect: {
      fate: 'REFUSED',
      fixContains: 'brand_new_error',
      isIdWrong: false,
    },
  },
  {
    description:
      'a deactivated member is REFUSED, the id is kept, the fix drops the contact',
    given: { outcome: { kind: 'NOT_OK' as const, error: 'user_disabled' } },
    expect: {
      fate: 'REFUSED',
      fixContains:
        'rhx phone.contacts del --address phone://slack=sandpine/member=bert --for @:<clone>',
      isIdWrong: false,
    },
  },
  {
    description: 'slack internal_error is FAULTED, and slack may have it',
    given: { outcome: { kind: 'NOT_OK' as const, error: 'internal_error' } },
    expect: {
      fate: 'FAULTED',
      mayHaveLanded: true,
      reasonContains: 'slack said internal_error; slack may have it',
    },
  },
  {
    description: 'slack fatal_error is FAULTED, and slack may have it',
    given: { outcome: { kind: 'NOT_OK' as const, error: 'fatal_error' } },
    expect: {
      fate: 'FAULTED',
      mayHaveLanded: true,
      reasonContains: 'slack said fatal_error; slack may have it',
    },
  },
  {
    description: 'slack service_unavailable is FAULTED, safe to resend',
    given: {
      outcome: { kind: 'NOT_OK' as const, error: 'service_unavailable' },
    },
    expect: {
      fate: 'FAULTED',
      mayHaveLanded: false,
      reasonContains: 'slack said service_unavailable; safe to send again',
    },
  },
  {
    description:
      'slack ratelimited as ok:false is FAULTED, safe, and names a wait',
    given: { outcome: { kind: 'NOT_OK' as const, error: 'ratelimited' } },
    expect: {
      fate: 'FAULTED',
      mayHaveLanded: false,
      reasonContains: 'slack rate limit; safe to send again in 30 s',
    },
  },
  {
    description: 'an ok post with no ts is FAULTED, and slack may have it',
    given: { outcome: { kind: 'OK' as const, ts: '' } },
    expect: {
      fate: 'FAULTED',
      mayHaveLanded: true,
      reasonContains: 'named no message id; slack may have it',
    },
  },
  {
    description: 'a 429 is FAULTED, safe to resend after the wait',
    given: { outcome: { kind: 'LIMITED' as const, retryAfterS: 30 } },
    expect: { fate: 'FAULTED', mayHaveLanded: false, reasonContains: '30 s' },
  },
  {
    description: 'an unreachable slack is FAULTED, safe to resend',
    given: {
      outcome: { kind: 'UNREACHABLE' as const, reason: 'network: ENOTFOUND' },
    },
    expect: { fate: 'FAULTED', mayHaveLanded: false, reasonContains: 'safe' },
  },
  {
    description: 'a timeout is FAULTED, and slack may have it',
    given: { outcome: { kind: 'TIMEOUT' as const } },
    expect: {
      fate: 'FAULTED',
      mayHaveLanded: true,
      reasonContains: 'no answer from slack in 10 s; slack may have it',
    },
  },
  {
    description: 'a 5xx is FAULTED, and slack may have it',
    given: { outcome: { kind: 'HTTP' as const, status: 503 } },
    expect: {
      fate: 'FAULTED',
      mayHaveLanded: true,
      reasonContains: 'may have it',
    },
  },
  {
    description: 'a 4xx is FAULTED, safe to resend',
    given: { outcome: { kind: 'HTTP' as const, status: 400 } },
    expect: { fate: 'FAULTED', mayHaveLanded: false, reasonContains: 'safe' },
  },
];

describe('asPhoneSlackEmitOutcome', () => {
  given('[case1] each answer slack can give a post', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the fate matches', () => {
          const result = asPhoneSlackEmitOutcome({
            outcome: thisCase.given.outcome,
            workspace: 'sandpine',
            address: 'phone://slack=sandpine/member=bert',
          });
          expect(result.fate).toEqual(thisCase.expect.fate);
          if (result.fate === 'DELIVERED')
            expect(result.exid).toEqual(thisCase.expect.exid);
          if (result.fate === 'REFUSED') {
            expect(result.fix).toContain(thisCase.expect.fixContains);
            expect(result.isIdWrong).toEqual(thisCase.expect.isIdWrong);
          }
          if (result.fate === 'FAULTED') {
            expect(result.mayHaveLanded).toEqual(thisCase.expect.mayHaveLanded);
            expect(result.reason).toContain(thisCase.expect.reasonContains);
          }
        });
      }),
    );
  });
});
