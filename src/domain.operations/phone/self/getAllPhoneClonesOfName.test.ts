import { given, then, when } from 'test-fns';

import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';

import { getAllPhoneClonesOfName } from './getAllPhoneClonesOfName';

const mechanic: PhoneTreeClone = {
  serial: 'aaaa1111-0000-4000-8000-000000000001',
  slug: 'mechanic',
  reachState: 'LIVE',
};
const foreman: PhoneTreeClone = {
  serial: 'bbbb2222-0000-4000-8000-000000000002',
  slug: 'foreman',
  reachState: 'LIVE',
};
const twin: PhoneTreeClone = {
  serial: 'aaaa1111-ffff-4000-8000-000000000003',
  slug: null,
  reachState: 'DEAD',
};
const clones = [mechanic, foreman, twin];

describe('getAllPhoneClonesOfName', () => {
  given('[case1] a roster', () => {
    when('[t0] a name is looked up', () => {
      then('a slug picks its clone', () => {
        expect(getAllPhoneClonesOfName({ clones, name: 'foreman' })).toEqual([
          foreman,
        ]);
      });
      then('a full serial picks its clone', () => {
        expect(
          getAllPhoneClonesOfName({ clones, name: foreman.serial }),
        ).toEqual([foreman]);
      });
      then('a short serial picks its clone', () => {
        expect(getAllPhoneClonesOfName({ clones, name: 'bbbb2222' })).toEqual([
          foreman,
        ]);
      });
      then('a short serial two clones share picks both', () => {
        expect(getAllPhoneClonesOfName({ clones, name: 'aaaa1111' })).toEqual([
          mechanic,
          twin,
        ]);
      });
      then('an absent name picks none', () => {
        expect(getAllPhoneClonesOfName({ clones, name: 'driftwood' })).toEqual(
          [],
        );
      });
      then('a prefix that is not 8 hex picks none', () => {
        expect(getAllPhoneClonesOfName({ clones, name: 'bbbb22' })).toEqual([]);
      });
    });
  });
});
