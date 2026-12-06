import { ConstraintError } from 'helpful-errors';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { daoPhoneContactsUses } from '@src/access/daos/daoPhoneContactsUses';

import { assertPhoneContactsLookupAllowed } from './assertPhoneContactsLookupAllowed';

describe('assertPhoneContactsLookupAllowed', () => {
  given('[case1] a human, in a tree whose meter is unset', () => {
    when('[t0] the lookup is asked', () => {
      const result = useThen('it passes', async () => {
        const treeDir = genTempDir({ slug: 'lookup-allowed-human' });
        const error = await assertPhoneContactsLookupAllowed({
          isHuman: true,
          treeDir,
        }).then(
          () => null,
          (thrown: unknown) => thrown,
        );
        return { error };
      });

      then('a human needs no meter', () => {
        expect(result.error).toBeNull();
      });
    });
  });

  given('[case2] a clone, in a tree whose meter is unset', () => {
    when('[t0] the lookup is asked', () => {
      const result = useThen('it is refused', async () => {
        const treeDir = genTempDir({ slug: 'lookup-allowed-unset' });
        return {
          error: await getError(
            assertPhoneContactsLookupAllowed({ isHuman: false, treeDir }),
          ),
        };
      });

      then('it is a refusal that names the default and the fix', () => {
        expect(result.error).toBeInstanceOf(ConstraintError);
        expect(result.error.message).toContain(
          'phone.contacts.uses = blocked (default)',
        );
        expect(result.error.message).toContain('rhx phone.contacts.uses allow');
      });
    });
  });

  given('[case3] a clone, in a tree whose meter is blocked', () => {
    when('[t0] the lookup is asked', () => {
      const result = useThen('it is refused', async () => {
        const treeDir = genTempDir({ slug: 'lookup-allowed-blocked' });
        await daoPhoneContactsUses.set({ treeDir, state: 'blocked' });
        return {
          error: await getError(
            assertPhoneContactsLookupAllowed({ isHuman: false, treeDir }),
          ),
        };
      });

      then('it is a refusal, with no default note', () => {
        expect(result.error).toBeInstanceOf(ConstraintError);
        expect(result.error.message).toContain('phone.contacts.uses = blocked');
        expect(result.error.message).not.toContain('(default)');
      });
    });
  });

  given('[case4] a clone, in a tree whose meter is allowed', () => {
    when('[t0] the lookup is asked', () => {
      const result = useThen('it passes', async () => {
        const treeDir = genTempDir({ slug: 'lookup-allowed-allowed' });
        await daoPhoneContactsUses.set({ treeDir, state: 'allowed' });
        const error = await assertPhoneContactsLookupAllowed({
          isHuman: false,
          treeDir,
        }).then(
          () => null,
          (thrown: unknown) => thrown,
        );
        return { error };
      });

      then('it is allowed', () => {
        expect(result.error).toBeNull();
      });
    });
  });
});
