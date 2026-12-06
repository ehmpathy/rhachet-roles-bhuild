import { getError, given, then, when } from 'test-fns';

import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';

import type { PhoneContext } from '../PhoneContext';
import { getOnePhoneSelf } from './getOnePhoneSelf';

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

const context = {
  groveSelf: 'bert-laptop',
  sdkClone: { getAllClones: async () => [mechanic, foreman, twin] },
} as unknown as Pick<PhoneContext, 'groveSelf' | 'sdkClone'>;

describe('getOnePhoneSelf', () => {
  given('[case1] the shell serial and no --for', () => {
    when('[t0] the self is got', () => {
      then('the seat is the serial own clone', async () => {
        const self = await getOnePhoneSelf(
          { serial: foreman.serial, forClone: null, pitch: null },
          context,
        );
        expect(self.address.clone).toEqual('foreman');
      });
    });
  });

  given('[case2] --for, with no shell serial', () => {
    when('[t0] the self is got', () => {
      then('a slug names the seat', async () => {
        const self = await getOnePhoneSelf(
          { serial: null, forClone: 'mechanic', pitch: null },
          context,
        );
        expect(self.serial).toEqual(mechanic.serial);
        expect(self.address.clone).toEqual('mechanic');
      });

      then('a full serial names the seat', async () => {
        const self = await getOnePhoneSelf(
          { serial: null, forClone: foreman.serial, pitch: null },
          context,
        );
        expect(self.address.clone).toEqual('foreman');
      });

      then('a short serial names the seat', async () => {
        const self = await getOnePhoneSelf(
          { serial: null, forClone: 'bbbb2222', pitch: null },
          context,
        );
        expect(self.address.clone).toEqual('foreman');
      });

      then('an absent name is refused', async () => {
        const error = await getError(
          getOnePhoneSelf(
            { serial: null, forClone: 'driftwood', pitch: null },
            context,
          ),
        );
        expect(error.message).toContain('no clone named driftwood');
        expect(error.message).toContain('rhx clone list');
      });

      then('an ambiguous short serial is refused', async () => {
        const error = await getError(
          getOnePhoneSelf(
            { serial: null, forClone: 'aaaa1111', pitch: null },
            context,
          ),
        );
        expect(error.message).toContain('aaaa1111 fits 2 clones');
      });
    });
  });

  given('[case3] --for beside a shell serial', () => {
    when('[t0] the self is got', () => {
      then('--for names the seat', async () => {
        const self = await getOnePhoneSelf(
          { serial: foreman.serial, forClone: 'mechanic', pitch: null },
          context,
        );
        expect(self.address.clone).toEqual('mechanic');
      });
    });
  });

  given('[case4] no serial and no --for', () => {
    when('[t0] the self is got', () => {
      then('the refusal pitches the own-terminal door', async () => {
        const error = await getError(
          getOnePhoneSelf(
            { serial: null, forClone: null, pitch: 'meter' },
            context,
          ),
        );
        expect(error.message).toContain(
          'rhx phone.contacts set --address <address> --for @:<clone>',
        );
      });
    });
  });
});
