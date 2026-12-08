import { given, then, when } from 'test-fns';

import { isPhoneTextStallNewlyMarked } from './isPhoneTextStallNewlyMarked';

const TEST_CASES = [
  { before: false, after: true, expect: true },
  { before: true, after: true, expect: false },
  { before: false, after: false, expect: false },
  { before: true, after: false, expect: false },
];

describe('isPhoneTextStallNewlyMarked', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(
      `[case${index + 1}] a text stalled =${thisCase.before} before the write, ${thisCase.after} after`,
      () => {
        when('[t0] the edge is checked', () => {
          then(`newly marked = ${thisCase.expect}`, () => {
            expect(
              isPhoneTextStallNewlyMarked({
                before: { stalled: thisCase.before },
                after: { stalled: thisCase.after },
              }),
            ).toEqual(thisCase.expect);
          });
        });
      },
    ),
  );
});
