import { given, then, when } from 'test-fns';

import { isPhoneDaemonLockOlder } from './isPhoneDaemonLockOlder';

const TEST_CASES = [
  {
    description: 'a lock with no protocol is older',
    given: { lock: { protocol: null, version: null }, version: '0.27.0' },
    expect: true,
  },
  {
    description: 'protocol 1 is older, whatever its version',
    given: { lock: { protocol: 1, version: '9.9.9' }, version: '0.27.0' },
    expect: true,
  },
  {
    description: 'a newer protocol is never older',
    given: { lock: { protocol: 3, version: '0.1.0' }, version: '0.27.0' },
    expect: false,
  },
  {
    description: 'protocol 2 with no version is older',
    given: { lock: { protocol: 2, version: null }, version: '0.27.0' },
    expect: true,
  },
  {
    description: 'a lower minor is older',
    given: { lock: { protocol: 2, version: '0.26.4' }, version: '0.27.0' },
    expect: true,
  },
  {
    description: 'an equal version is not older',
    given: { lock: { protocol: 2, version: '0.27.0' }, version: '0.27.0' },
    expect: false,
  },
  {
    description: 'a higher patch is not older',
    given: { lock: { protocol: 2, version: '0.27.1' }, version: '0.27.0' },
    expect: false,
  },
  {
    description: 'parts compare as numbers, not text',
    given: { lock: { protocol: 2, version: '0.9.0' }, version: '0.10.0' },
    expect: true,
  },
  {
    description: 'a prerelease tag alone triggers no takeover',
    given: { lock: { protocol: 2, version: '0.27.0-rc.1' }, version: '0.27.0' },
    expect: false,
  },
];

describe('isPhoneDaemonLockOlder', () => {
  given('[case1] each lock against the current version', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the verdict matches', () => {
          expect(isPhoneDaemonLockOlder(thisCase.given)).toEqual(
            thisCase.expect,
          );
        });
      }),
    );
  });
});
