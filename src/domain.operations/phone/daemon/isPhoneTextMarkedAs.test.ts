import { given, then, when } from 'test-fns';

import { isPhoneTextMarkedAs } from './isPhoneTextMarkedAs';

const MARK_BEHIND = { stalled: true, reason: 'behind 7f3e9a02' };
const MARK_CLEAR = { stalled: false, reason: null };

const TEST_CASES = [
  {
    description: 'a text that carries the stall mark it owes',
    record: { stalled: true, reason: 'behind 7f3e9a02' },
    mark: MARK_BEHIND,
    expect: true,
  },
  {
    description: 'a text stalled behind another head',
    record: { stalled: true, reason: 'behind 3d9b41e7' },
    mark: MARK_BEHIND,
    expect: false,
  },
  {
    description: 'an unmarked text that owes the stall mark',
    record: { stalled: false, reason: 'peer at a modal' },
    mark: MARK_BEHIND,
    expect: false,
  },
  {
    description: 'an unmarked text that owes no mark, whatever its reason',
    record: { stalled: false, reason: 'peer at a modal' },
    mark: MARK_CLEAR,
    expect: true,
  },
  {
    description: 'a marked text that owes no mark',
    record: { stalled: true, reason: 'behind 7f3e9a02' },
    mark: MARK_CLEAR,
    expect: false,
  },
];

describe('isPhoneTextMarkedAs', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] its mark is checked', () => {
        then(`it reads ${thisCase.expect}`, () => {
          expect(
            isPhoneTextMarkedAs({
              record: thisCase.record,
              mark: thisCase.mark,
            }),
          ).toEqual(thisCase.expect);
        });
      });
    }),
  );
});
