import { given, then, when } from 'test-fns';

import { asPhoneTextStatusLabel } from './asPhoneTextStatusLabel';

const TEST_CASES = [
  { given: { status: 'QUEUED', stalled: true }, expect: 'STALLED' },
  { given: { status: 'QUEUED', stalled: false }, expect: 'QUEUED' },
  { given: { status: 'DELIVERED', stalled: false }, expect: 'DELIVERED' },
  // a settled text never reads STALLED, even if a stale mark rode along
  { given: { status: 'WITHDRAWN', stalled: true }, expect: 'WITHDRAWN' },
] as const;

describe('asPhoneTextStatusLabel', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(
      `[case${index + 1}] a ${thisCase.given.status} text, stalled = ${thisCase.given.stalled}`,
      () => {
        when('[t0] its label is read', () => {
          then(`it reads ${thisCase.expect}`, () => {
            expect(asPhoneTextStatusLabel({ record: thisCase.given })).toEqual(
              thisCase.expect,
            );
          });
        });
      },
    ),
  );
});
