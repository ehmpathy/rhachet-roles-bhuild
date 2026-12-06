import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { given, then, when } from 'test-fns';

import { asPhoneReceiverRestReason } from './asPhoneReceiverRestReason';

const TEST_CASES = [
  {
    description:
      'a constraint with a hint: the bare headline, and the hint as the fix',
    given: {
      error: new ConstraintError(
        'no slack app token for phone://slack=sandpine',
        {
          reason: 'the receiver needs it for socket mode; sends are unharmed',
          hint: 'a human runs: rhx phone.auth gen --reach phone://slack=sandpine',
        },
      ),
    },
    expect: {
      why: 'no slack app token for phone://slack=sandpine',
      fix: 'a human runs: rhx phone.auth gen --reach phone://slack=sandpine',
    },
  },
  {
    description: 'a malfunction with no hint: the bare headline, and no fix',
    given: {
      error: new MalfunctionError('the dm history read failed', {
        kind: 'LIMITED',
      }),
    },
    expect: { why: 'the dm history read failed', fix: null },
  },
  {
    description: 'a plain error: its message, and no fix',
    given: { error: new Error('socket hang up') },
    expect: { why: 'socket hang up', fix: null },
  },
  {
    description: 'a thrown non-error: its text, and no fix',
    given: { error: 'ECONNRESET' },
    expect: { why: 'ECONNRESET', fix: null },
  },
];

describe('asPhoneReceiverRestReason', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] the reason is cast', () => {
        then('it names the headline and the fix', () => {
          expect(asPhoneReceiverRestReason(thisCase.given)).toEqual(
            thisCase.expect,
          );
        });
      });
    }),
  );
});
