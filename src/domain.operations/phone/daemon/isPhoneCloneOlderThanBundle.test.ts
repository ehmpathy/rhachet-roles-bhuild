import { asIsoTimeStamp } from 'iso-time';
import { given, then, when } from 'test-fns';

import { isPhoneCloneOlderThanBundle } from './isPhoneCloneOlderThanBundle';

const EARLY = asIsoTimeStamp('2026-11-22T10:00:00.000Z');
const LATE = asIsoTimeStamp('2026-11-29T09:00:00.000Z');

const TEST_CASES = [
  {
    description: 'the clone started before the bundle was written → true',
    given: { spawnedAt: EARLY, bundleWrittenAt: LATE },
    expect: true,
  },
  {
    description: 'the clone started after the bundle was written → false',
    given: { spawnedAt: LATE, bundleWrittenAt: EARLY },
    expect: false,
  },
  {
    description: 'the clone started at the same instant → false',
    given: { spawnedAt: LATE, bundleWrittenAt: LATE },
    expect: false,
  },
  {
    description: 'the clone start is unknown → null, never a stale claim',
    given: { spawnedAt: null, bundleWrittenAt: LATE },
    expect: null,
  },
  {
    description: 'the bundle is absent → null',
    given: { spawnedAt: EARLY, bundleWrittenAt: null },
    expect: null,
  },
];

describe('isPhoneCloneOlderThanBundle', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      when('[t0] the two instants are compared', () => {
        then('it answers whether the clone predates its bundle', () => {
          expect(isPhoneCloneOlderThanBundle(thisCase.given)).toEqual(
            thisCase.expect,
          );
        });
      });
    }),
  );
});
