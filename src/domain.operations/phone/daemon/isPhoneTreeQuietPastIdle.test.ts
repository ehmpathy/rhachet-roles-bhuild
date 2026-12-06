import { given, then, when } from 'test-fns';

import { isPhoneTreeQuietPastIdle } from './isPhoneTreeQuietPastIdle';

const TEST_CASES = [
  {
    description: 'a quiet tree past the idle span drops',
    given: { isQuiet: true, busyAtMs: 0, nowMs: 60_000 },
    expect: { output: true },
  },
  {
    description: 'a quiet tree inside the idle span stays',
    given: { isQuiet: true, busyAtMs: 0, nowMs: 59_999 },
    expect: { output: false },
  },
  {
    description: 'a busy tree stays, however long since its mark',
    given: { isQuiet: false, busyAtMs: 0, nowMs: 600_000 },
    expect: { output: false },
  },
  {
    description:
      'an unreadable tree counts as quiet, so it drops past the span',
    given: { isQuiet: null, busyAtMs: 0, nowMs: 60_000 },
    expect: { output: true },
  },
  {
    description: 'an unreadable tree inside the span stays',
    given: { isQuiet: null, busyAtMs: 0, nowMs: 1_000 },
    expect: { output: false },
  },
];

describe('isPhoneTreeQuietPastIdle', () => {
  given('[case1] each tree against a one minute idle span', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the verdict matches', () => {
          expect(
            isPhoneTreeQuietPastIdle({
              ...thisCase.given,
              idleExit: { minutes: 1 },
            }),
          ).toEqual(thisCase.expect.output);
        });
      }),
    );
  });
});
