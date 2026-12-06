import { given, then, when } from 'test-fns';

import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';

import { getOnePhoneCloneOfSelf } from './getOnePhoneCloneOfSelf';

const MECHANIC: PhoneTreeClone = {
  slug: 'mechanic',
  serial: '4c1e8b27-0000-4000-8000-000000000001',
  reachState: 'LIVE',
};
const FOREMAN: PhoneTreeClone = {
  slug: 'foreman',
  serial: '4c1e8b27-0000-4000-8000-000000000002',
  reachState: 'LIVE',
};
const CLONES = [MECHANIC, FOREMAN];

const TEST_CASES = [
  {
    description: 'no name, a serial on the roster: found',
    given: { clones: CLONES, forClone: null, serial: MECHANIC.serial },
    expect: { verdict: 'FOUND', clone: MECHANIC },
  },
  {
    description: 'no name, a serial off the roster: serial absent',
    given: { clones: CLONES, forClone: null, serial: 'not-a-serial' },
    expect: { verdict: 'SERIAL_ABSENT' },
  },
  {
    description: 'a slug that fits one clone: found, whatever the serial',
    given: { clones: CLONES, forClone: 'foreman', serial: MECHANIC.serial },
    expect: { verdict: 'FOUND', clone: FOREMAN },
  },
  {
    description: 'a name that fits no clone: name absent',
    given: { clones: CLONES, forClone: 'director', serial: MECHANIC.serial },
    expect: { verdict: 'NAME_ABSENT' },
  },
  {
    description: 'a short serial that fits two clones: ambiguous',
    given: { clones: CLONES, forClone: '4c1e8b27', serial: MECHANIC.serial },
    expect: { verdict: 'NAME_AMBIGUOUS', named: [MECHANIC, FOREMAN] },
  },
];

describe('getOnePhoneCloneOfSelf', () => {
  given('[case1] each roster and name', () => {
    TEST_CASES.forEach((thisCase, index) =>
      when(`[t${index}] ${thisCase.description}`, () => {
        then('the pick matches', () => {
          expect(getOnePhoneCloneOfSelf(thisCase.given)).toEqual(
            thisCase.expect,
          );
        });
      }),
    );
  });
});
