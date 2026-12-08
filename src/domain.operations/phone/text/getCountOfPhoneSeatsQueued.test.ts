import { given, then, when } from 'test-fns';

import { getCountOfPhoneSeatsQueued } from './getCountOfPhoneSeatsQueued';

const UNREADABLE = {
  path: '/git/svc-lessons/mailbox/text.0009.in.json',
  reason: 'phone text record has an unknown shape',
  way: 'in' as const,
};

const SEAT_EMPTY = { entries: [], unreadable: [] };
const SEAT_ONE_UNREADABLE = { entries: [], unreadable: [UNREADABLE] };
const SEAT_TWO_UNREADABLE = {
  entries: [],
  unreadable: [UNREADABLE, UNREADABLE],
};

const TEST_CASES = [
  {
    description: 'no seats',
    given: { seats: [] },
    expect: { count: 0 },
  },
  {
    description: 'a seat with naught that waits',
    given: { seats: [SEAT_EMPTY] },
    expect: { count: 0 },
  },
  {
    description: 'an unreadable record counts as one that may wait',
    given: { seats: [SEAT_ONE_UNREADABLE] },
    expect: { count: 1 },
  },
  {
    description: 'counts sum across seats',
    given: { seats: [SEAT_ONE_UNREADABLE, SEAT_EMPTY, SEAT_TWO_UNREADABLE] },
    expect: { count: 3 },
  },
];

describe('getCountOfPhoneSeatsQueued', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] it is counted', () => {
        then('the count is as expected', () => {
          expect(getCountOfPhoneSeatsQueued(thisCase.given)).toEqual(
            thisCase.expect.count,
          );
        });
      });
    }),
  );
});
