import { given, then, when } from 'test-fns';

import { asPhoneTextMarkOfHead } from './asPhoneTextMarkOfHead';

const TEST_CASES = [
  {
    description: 'a stalled head',
    head: { alias: '7f3e9a02', stalled: true },
    expect: { stalled: true, reason: 'behind 7f3e9a02' },
  },
  {
    description: 'a head that is not stalled',
    head: { alias: '7f3e9a02', stalled: false },
    expect: { stalled: false, reason: null },
  },
];

describe('asPhoneTextMarkOfHead', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] a text behind ${thisCase.description}`, () => {
      when('[t0] its mark is read', () => {
        then('it owes the mark its head names', () => {
          expect(asPhoneTextMarkOfHead({ head: thisCase.head })).toEqual(
            thisCase.expect,
          );
        });
      });
    }),
  );
});
