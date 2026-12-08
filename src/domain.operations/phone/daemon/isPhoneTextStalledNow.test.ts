import { asIsoTimeStamp } from 'iso-time';
import { given, then, when } from 'test-fns';

import { isPhoneTextStalledNow } from './isPhoneTextStalledNow';

const NOW = asIsoTimeStamp('2026-11-29T12:00:00.000Z');
const SINCE_OLD = asIsoTimeStamp('2026-11-29T11:49:00.000Z');
const SINCE_YOUNG = asIsoTimeStamp('2026-11-29T11:55:00.000Z');

const TEST_CASES = [
  {
    description: 'a stall already marked, its clock lost',
    given: { stalledBefore: true, since: null },
    expect: true,
  },
  {
    description: 'a stall already marked, its clock young again',
    given: { stalledBefore: true, since: SINCE_YOUNG },
    expect: true,
  },
  {
    description: 'no mark, no clock',
    given: { stalledBefore: false, since: null },
    expect: false,
  },
  {
    description: 'no mark, a clock under the bound',
    given: { stalledBefore: false, since: SINCE_YOUNG },
    expect: false,
  },
  {
    description: 'no mark, a clock past the bound',
    given: { stalledBefore: false, since: SINCE_OLD },
    expect: true,
  },
];

describe('isPhoneTextStalledNow', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] the stall is read', () => {
        then(`it reads ${thisCase.expect}`, () => {
          expect(
            isPhoneTextStalledNow({ ...thisCase.given, now: NOW }),
          ).toEqual(thisCase.expect);
        });
      });
    }),
  );
});
