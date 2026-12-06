import { given, then, when } from 'test-fns';

import { getOnePhoneDaemonBackoff } from './getOnePhoneDaemonBackoff';

const TEST_CASES = [
  {
    description: 'no fault, no rest',
    given: { faults: 0 },
    expect: { milliseconds: 0 },
  },
  {
    description: 'the first fault rests 3 s',
    given: { faults: 1 },
    expect: { milliseconds: 3_000 },
  },
  {
    description: 'each fault doubles it',
    given: { faults: 3 },
    expect: { milliseconds: 12_000 },
  },
  {
    description: 'the last fault below the cap',
    given: { faults: 7 },
    expect: { milliseconds: 192_000 },
  },
  {
    description: 'the cap is 5 min',
    given: { faults: 8 },
    expect: { milliseconds: 300_000 },
  },
  {
    description: 'far past the cap stays at the cap',
    given: { faults: 60 },
    expect: { milliseconds: 300_000 },
  },
];

describe('getOnePhoneDaemonBackoff', () => {
  given('[case1] each count of faults', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the backoff matches', () => {
          expect(getOnePhoneDaemonBackoff(thisCase.given)).toEqual(
            thisCase.expect,
          );
        });
      }),
    );
  });
});
