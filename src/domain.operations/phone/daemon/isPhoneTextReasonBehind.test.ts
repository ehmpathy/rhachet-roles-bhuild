import { given, then, when } from 'test-fns';

import { asPhoneTextAlias } from '../text/asPhoneTextAlias';
import { asPhoneTextMarkOfHead } from './asPhoneTextMarkOfHead';
import { isPhoneTextReasonBehind } from './isPhoneTextReasonBehind';

const TEST_CASES = [
  {
    description: 'the mark its writer gives a trail behind a stalled head',
    reason: asPhoneTextMarkOfHead({
      head: {
        alias: asPhoneTextAlias({
          uuid: '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77',
        }),
        stalled: true,
      },
    }).reason,
    expect: true,
  },
  {
    description: 'the mark of a head with a wider alias',
    reason: asPhoneTextMarkOfHead({
      head: { alias: '7f3e9a02-41c6', stalled: true },
    }).reason,
    expect: true,
  },
  {
    description: 'the mark its writer gives behind a head not stalled',
    reason: asPhoneTextMarkOfHead({
      head: { alias: '7f3e9a02', stalled: false },
    }).reason,
    expect: false,
  },
  {
    description: "a head's own stall reason",
    reason: 'withheld 10m+: peer input box reads as typed text; check: x',
    expect: false,
  },
  {
    description: 'a reason that only mentions behind past its start',
    reason: 'peer at a modal; behind 7f3e9a02',
    expect: false,
  },
];

describe('isPhoneTextReasonBehind', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] the reason is read', () => {
        then(`it reads ${thisCase.expect}`, () => {
          expect(isPhoneTextReasonBehind({ reason: thisCase.reason })).toEqual(
            thisCase.expect,
          );
        });
      });
    }),
  );
});
