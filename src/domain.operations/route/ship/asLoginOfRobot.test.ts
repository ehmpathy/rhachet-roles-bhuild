import { given, then, when } from 'test-fns';

import { asLoginOfRobot, asPullAbsentFromGhError } from './getShipVerdict';

describe('asLoginOfRobot', () => {
  const CASES = [
    { login: 'seaturtle[bot]', expected: true },
    { login: 'ehm-seaturtle', expected: true },
    { login: 'ehm-a-seaturtle', expected: true },
    { login: 'bert', expected: false },
    { login: 'seaturtle-fan', expected: false },
  ];

  CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] the login ${thisCase.login}`, () => {
      when('[t0] it is judged', () => {
        then(`it reads as robot: ${thisCase.expected}`, () => {
          expect(asLoginOfRobot({ login: thisCase.login })).toEqual(
            thisCase.expected,
          );
        });
      });
    }),
  );
});

describe('asPullAbsentFromGhError', () => {
  given('[case1] a branch with no pull', () => {
    when('[t0] the gh error is read', () => {
      then('it reads as absent', () => {
        expect(
          asPullAbsentFromGhError({
            err: 'no pull requests found for branch "beav/feat-x"',
          }),
        ).toEqual(true);
      });
    });
  });

  given('[case2] a stale login', () => {
    when('[t0] the gh error is read', () => {
      then('it reads as a fault, not as absent', () => {
        expect(
          asPullAbsentFromGhError({ err: 'HTTP 401: Bad credentials' }),
        ).toEqual(false);
      });
    });
  });
});
