import { asLoginOfRobot, asPullAbsentFromGhError } from './getShipVerdict';

describe('asLoginOfRobot', () => {
  const CASES = [
    { login: 'seaturtle[bot]', expected: true },
    { login: 'ehm-seaturtle', expected: true },
    { login: 'ehm-a-seaturtle', expected: true },
    { login: 'bert', expected: false },
    { login: 'seaturtle-fan', expected: false },
  ];
  CASES.forEach((thisCase) =>
    test(`${thisCase.login} -> ${thisCase.expected}`, () => {
      expect(asLoginOfRobot({ login: thisCase.login })).toEqual(
        thisCase.expected,
      );
    }),
  );
});

describe('asPullAbsentFromGhError', () => {
  test('a branch with no pull reads as absent', () => {
    expect(
      asPullAbsentFromGhError({
        err: 'no pull requests found for branch "beav/feat-x"',
      }),
    ).toEqual(true);
  });
  test('a stale login reads as a fault, not as absent', () => {
    expect(
      asPullAbsentFromGhError({ err: 'HTTP 401: Bad credentials' }),
    ).toEqual(false);
  });
});
