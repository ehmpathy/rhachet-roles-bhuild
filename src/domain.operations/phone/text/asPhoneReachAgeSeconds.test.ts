import type { IsoTimeStamp } from 'iso-time';

import { asPhoneReachAgeSeconds } from './asPhoneReachAgeSeconds';

const AT = '2026-12-04T12:00:00.000Z' as IsoTimeStamp;

const TEST_CASES = [
  {
    description: 'a pull 15s before now reads 15',
    given: { seenAt: '2026-12-04T11:59:45.000Z' as IsoTimeStamp, at: AT },
    expect: { seconds: 15 },
  },
  {
    description: 'a pull at this instant reads 0',
    given: { seenAt: AT, at: AT },
    expect: { seconds: 0 },
  },
  {
    description: 'a pull ahead of this clock (skew) reads 0, never negative',
    given: { seenAt: '2026-12-04T12:00:30.000Z' as IsoTimeStamp, at: AT },
    expect: { seconds: 0 },
  },
];

describe('asPhoneReachAgeSeconds', () => {
  for (const thisCase of TEST_CASES) {
    test(thisCase.description, () => {
      const seconds = asPhoneReachAgeSeconds(thisCase.given);
      expect(seconds).toEqual(thisCase.expect.seconds);
    });
  }
});
