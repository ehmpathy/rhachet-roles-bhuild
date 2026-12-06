import { given, then, when } from 'test-fns';

import { getOnePhoneDaemonPidLive } from './getOnePhoneDaemonPidLive';

const TEST_CASES = [
  {
    description: 'an absent lock has no live pid',
    given: { lock: null },
    expect: null,
  },
  {
    description: 'a live lock with a pid gives that pid',
    given: { lock: { state: 'LIVE' as const, pid: 4242 } },
    expect: 4242,
  },
  {
    description: 'a live lock with no pid gives none',
    given: { lock: { state: 'LIVE' as const, pid: null } },
    expect: null,
  },
  {
    description: 'a stale lock gives none, even with a pid',
    given: { lock: { state: 'STALE' as const, pid: 4242 } },
    expect: null,
  },
];

describe('getOnePhoneDaemonPidLive', () => {
  given('[case1] each lock', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the pid matches', () => {
          expect(getOnePhoneDaemonPidLive(thisCase.given)).toEqual(
            thisCase.expect,
          );
        });
      }),
    );
  });
});
