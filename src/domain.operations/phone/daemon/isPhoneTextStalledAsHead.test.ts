import { given, then, when } from 'test-fns';

import { asPhoneTextMarkOfHead } from './asPhoneTextMarkOfHead';
import { isPhoneTextStalledAsHead } from './isPhoneTextStalledAsHead';

const TEST_CASES = [
  {
    description: 'a text that waits unmarked',
    record: { stalled: false, reason: 'peer input box reads as typed text' },
    expect: false,
  },
  {
    description: 'a text stalled on its own withheld say',
    record: {
      stalled: true,
      reason: 'withheld 10m+: peer input box reads as typed text',
    },
    expect: true,
  },
  {
    description: 'a text marked behind a stalled head',
    record: asPhoneTextMarkOfHead({
      head: { alias: '7f3e9a02', stalled: true },
    }),
    expect: false,
  },
];

describe('isPhoneTextStalledAsHead', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] its stall is read', () => {
        then(`stalled as a head = ${thisCase.expect}`, () => {
          expect(isPhoneTextStalledAsHead({ record: thisCase.record })).toEqual(
            thisCase.expect,
          );
        });
      });
    }),
  );
});
