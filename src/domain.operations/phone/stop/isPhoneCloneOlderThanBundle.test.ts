import { asIsoTimeStamp } from 'iso-time';

import { isPhoneCloneOlderThanBundle } from './isPhoneCloneOlderThanBundle';

const EARLY = asIsoTimeStamp('2026-11-20T10:00:00.000Z');
const LATE = asIsoTimeStamp('2026-11-28T10:00:00.000Z');

const TEST_CASES = [
  {
    description: 'a clone spawned before the bundle changed is older',
    given: { spawnedAt: EARLY, bundleChangedAt: LATE },
    expect: true,
  },
  {
    description: 'a clone spawned after the bundle changed is current',
    given: { spawnedAt: LATE, bundleChangedAt: EARLY },
    expect: false,
  },
  {
    description: 'no spawn instant makes no claim',
    given: { spawnedAt: null, bundleChangedAt: LATE },
    expect: false,
  },
  {
    description: 'no bundle makes no claim',
    given: { spawnedAt: EARLY, bundleChangedAt: null },
    expect: false,
  },
];

describe('isPhoneCloneOlderThanBundle', () => {
  TEST_CASES.forEach((thisCase) =>
    test(thisCase.description, () => {
      expect(isPhoneCloneOlderThanBundle(thisCase.given)).toEqual(
        thisCase.expect,
      );
    }),
  );
});
