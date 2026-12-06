import { given, then, when } from 'test-fns';

import { isPhoneDaemonLockCurrent } from './isPhoneDaemonLockCurrent';

const TEST_CASES = [
  {
    description: 'an absent lock is not current',
    given: { lock: null, version: '0.27.0' },
    expect: false,
  },
  {
    description: 'a live lock of this release is current',
    given: {
      lock: { state: 'LIVE' as const, protocol: 2, version: '0.27.0' },
      version: '0.27.0',
    },
    expect: true,
  },
  {
    description: 'a live lock of a newer release is current',
    given: {
      lock: { state: 'LIVE' as const, protocol: 2, version: '0.28.0' },
      version: '0.27.0',
    },
    expect: true,
  },
  {
    description: 'a live lock of an older release is not current',
    given: {
      lock: { state: 'LIVE' as const, protocol: 2, version: '0.26.0' },
      version: '0.27.0',
    },
    expect: false,
  },
  {
    description: 'a stale lock of this release is not current',
    given: {
      lock: { state: 'STALE' as const, protocol: 2, version: '0.27.0' },
      version: '0.27.0',
    },
    expect: false,
  },
];

describe('isPhoneDaemonLockCurrent', () => {
  given('[case1] each lock against the current version', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the verdict matches', () => {
          expect(isPhoneDaemonLockCurrent(thisCase.given)).toEqual(
            thisCase.expect,
          );
        });
      }),
    );
  });
});
