import { given, then, when } from 'test-fns';

import { asPhoneSecondsUntilFree } from './asPhoneSecondsUntilFree';

describe('asPhoneSecondsUntilFree', () => {
  given('[case1] sends in the window, each by its age', () => {
    const nowMs = 100_000;
    const cases = [
      { name: 'oldest 30 s ago', agesMs: [30_000, 10_000], expected: 30 },
      { name: 'rounds up', agesMs: [59_500], expected: 1 },
      { name: 'never says 0 s', agesMs: [60_000], expected: 1 },
      { name: 'just sent', agesMs: [0], expected: 60 },
    ];
    when('[t0] the seconds until free are asked', () => {
      cases.forEach((one) =>
        then(`${one.name}: ${one.expected} s`, () => {
          expect(
            asPhoneSecondsUntilFree({
              sends: one.agesMs.map((age) => ({ atMs: nowMs - age })),
              nowMs,
            }),
          ).toEqual(one.expected);
        }),
      );
    });
  });
});
