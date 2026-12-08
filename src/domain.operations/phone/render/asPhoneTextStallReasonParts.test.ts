import { given, then, when } from 'test-fns';

import { asPhoneTextStallReasonParts } from './asPhoneTextStallReasonParts';

const TEST_CASES = [
  {
    description: 'a reason with no labels',
    reason: 'peer input box reads as typed text',
    expect: ['peer input box reads as typed text'],
  },
  {
    description: 'a reason with a suspect, a check, and a cure',
    reason: 'withheld 10m+: peer at a modal; suspect: x; check: y; cure: z',
    expect: [
      'withheld 10m+: peer at a modal',
      'suspect: x',
      'check: y',
      'cure: z',
    ],
  },
  {
    description: 'a part that carries its own `; `',
    reason:
      'withheld 10m+: peer at a modal; cure: an attended seat clears it; a detached seat has none',
    expect: [
      'withheld 10m+: peer at a modal',
      'cure: an attended seat clears it; a detached seat has none',
    ],
  },
  {
    description: 'a text behind a stalled head',
    reason: 'behind 7f3e9a02',
    expect: ['behind 7f3e9a02'],
  },
];

describe('asPhoneTextStallReasonParts', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] it is split', () => {
        then('it splits on the labels alone', () => {
          expect(
            asPhoneTextStallReasonParts({ reason: thisCase.reason }),
          ).toEqual(thisCase.expect);
        });
      });
    }),
  );
});
