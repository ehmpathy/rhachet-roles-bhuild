import { given, then, when } from 'test-fns';

import { asPhoneTextReasonWithFix } from './asPhoneTextReasonWithFix';

const TEST_CASES = [
  {
    description: '[case1] a reason and a fix',
    given: { reason: 'slack said x', fix: 'invite the app' },
    expect: { output: 'slack said x; fix: invite the app' },
  },
  {
    description: '[case2] a reason that already contains the separator',
    given: { reason: 'slack said a; fix: b', fix: 'rerun' },
    expect: { output: 'slack said a; fix: b; fix: rerun' },
  },
];

describe('asPhoneTextReasonWithFix', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the reason is joined with its fix', () => {
        then('the reason comes first, then the separator, then the fix', () => {
          expect(asPhoneTextReasonWithFix(thisCase.given)).toEqual(
            thisCase.expect.output,
          );
        });
      });
    }),
  );
});
