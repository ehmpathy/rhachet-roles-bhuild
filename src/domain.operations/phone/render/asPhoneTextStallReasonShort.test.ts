import { given, then, when } from 'test-fns';

import { asPhoneTextStallReasonShort } from './asPhoneTextStallReasonShort';

const TEST_CASES = [
  {
    description: 'a stall with a suspect',
    reason:
      "withheld 10m+: peer input box reads as typed text; suspect: stale host bundle — the seat spawned before this tree's rhachet 1.54.2; check: x; cure: y",
    expect: 'withheld 10m+; suspect: stale host bundle',
  },
  {
    description: 'a stall with no suspect',
    reason: 'withheld 10m+: peer at a modal; check: x; cure: y',
    expect: 'withheld 10m+',
  },
];

describe('asPhoneTextStallReasonShort', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] its short form is read', () => {
        then('it keeps the bound and the suspect head alone', () => {
          expect(
            asPhoneTextStallReasonShort({ reason: thisCase.reason }),
          ).toEqual(thisCase.expect);
        });
      });
    }),
  );
});
