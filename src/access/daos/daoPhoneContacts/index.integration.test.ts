import { promises as fs } from 'fs';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { asErrorCode } from '@src/infra/errors/asErrorCode';

import { daoPhoneContacts } from './index';

const DIRECTOR = 'phone://grove=bert-laptop/tree=notebook/clone=director';

/**
 * .what = the path the dao keeps one seat's contacts at, for a test to read or corrupt
 */
const asContactsPath = (input: { treeDir: string; clone: string }): string =>
  join(
    input.treeDir,
    '.agent/.cache/repo=bhuild/role=dispatcher/skill=phone.contacts',
    `clone=${input.clone}`,
    'contacts.json',
  );

describe('daoPhoneContacts', () => {
  given('[case1] a tree with two seats', () => {
    when('[t0] the mechanic is granted the director, twice', () => {
      const result = useThen(
        'the grant holds once, for the mechanic only',
        async () => {
          const treeDir = genTempDir({ slug: 'dao-phone-contacts-case1' });
          await daoPhoneContacts.set({
            treeDir,
            clone: 'mechanic',
            addresses: [DIRECTOR],
          });
          await daoPhoneContacts.set({
            treeDir,
            clone: 'mechanic',
            addresses: [DIRECTOR, DIRECTOR],
          });
          return {
            mechanic: await daoPhoneContacts.getAll({
              treeDir,
              clone: 'mechanic',
            }),
            foreman: await daoPhoneContacts.getAll({
              treeDir,
              clone: 'foreman',
            }),
            bytes: await fs.readFile(
              asContactsPath({ treeDir, clone: 'mechanic' }),
              'utf8',
            ),
          };
        },
      );

      then('the mechanic holds the director once', () => {
        expect(result.mechanic).toEqual({
          addresses: [DIRECTOR],
          unreadable: null,
        });
      });

      then('the foreman holds no contact: contacts are per seat', () => {
        expect(result.foreman).toEqual({ addresses: [], unreadable: null });
      });

      then('the file carries its format version, so it can grow', () => {
        expect(JSON.parse(result.bytes)).toEqual({
          v: 1,
          addresses: [DIRECTOR],
        });
      });
    });
  });

  given('[case2] a contacts file no reader here can parse', () => {
    when('[t0] it is read, then a grant is written', () => {
      const result = useThen(
        'the read names the file, and the grant replaces it',
        async () => {
          const treeDir = genTempDir({ slug: 'dao-phone-contacts-case2' });
          const path = asContactsPath({ treeDir, clone: 'mechanic' });
          await fs.mkdir(join(path, '..'), { recursive: true });
          await fs.writeFile(path, JSON.stringify([DIRECTOR]));
          const before = await daoPhoneContacts.getAll({
            treeDir,
            clone: 'mechanic',
          });
          await daoPhoneContacts.set({
            treeDir,
            clone: 'mechanic',
            addresses: [DIRECTOR],
          });
          const after = await daoPhoneContacts.getAll({
            treeDir,
            clone: 'mechanic',
          });
          return { before, after, path };
        },
      );

      then('the read grants none, and names the file — never a crash', () => {
        expect(result.before.addresses).toEqual([]);
        expect(result.before.unreadable?.path).toEqual(result.path);
      });

      then('a grant rewrites it in the current shape', () => {
        expect(result.after).toEqual({
          addresses: [DIRECTOR],
          unreadable: null,
        });
      });
    });
  });

  given('[case3][i006] a seat whose book has the director', () => {
    const FOREMAN = 'phone://grove=bert-laptop/tree=notebook/clone=foreman';
    const BERT = 'phone://slack=sandpine/member=U0BERT';

    when('[t0] two grants and a revoke are written at once', () => {
      const result = useThen('each change lands, none lost', async () => {
        const treeDir = genTempDir({ slug: 'dao-phone-contacts-case3' });
        const seat = { treeDir, clone: 'mechanic' };
        await daoPhoneContacts.set({ ...seat, addresses: [DIRECTOR] });
        const outcomes = await Promise.all([
          daoPhoneContacts.setDelta({ ...seat, add: [FOREMAN], del: [] }),
          daoPhoneContacts.setDelta({ ...seat, add: [BERT], del: [] }),
          daoPhoneContacts.setDelta({ ...seat, add: [], del: [DIRECTOR] }),
        ]);
        const after = await daoPhoneContacts.getAll(seat);
        const isLockLeft = await fs.stat(`${asContactsPath(seat)}.lock`).then(
          () => true,
          (error: unknown) => {
            if (asErrorCode({ error }) === 'ENOENT') return false;
            throw error;
          },
        );
        return { outcomes, after, isLockLeft };
      });

      then('the book has both grants, and not the revoked one', () => {
        expect(result.after.addresses).toEqual([FOREMAN, BERT]);
      });

      then('each write reports a change', () => {
        expect(result.outcomes.every((one) => one.isChanged)).toEqual(true);
      });

      then('no lock is left behind', () => {
        expect(result.isLockLeft).toEqual(false);
      });
    });

    when('[t1] a grant of a contact already in the book', () => {
      const result = useThen('it is a no-op', async () => {
        const treeDir = genTempDir({ slug: 'dao-phone-contacts-case3-t1' });
        const seat = { treeDir, clone: 'mechanic' };
        await daoPhoneContacts.set({ ...seat, addresses: [DIRECTOR] });
        return daoPhoneContacts.setDelta({ ...seat, add: [DIRECTOR], del: [] });
      });

      then('it reports no change', () => {
        expect(result).toEqual({ addresses: [DIRECTOR], isChanged: false });
      });
    });

    when('[t2] a lock a dead process left behind', () => {
      const result = useThen('the write breaks it and lands', async () => {
        const treeDir = genTempDir({ slug: 'dao-phone-contacts-case3-t2' });
        const seat = { treeDir, clone: 'mechanic' };
        await daoPhoneContacts.set({ ...seat, addresses: [DIRECTOR] });
        const lock = `${asContactsPath(seat)}.lock`;
        await fs.writeFile(lock, '1\n');
        const past = new Date(Date.now() - 60_000);
        await fs.utimes(lock, past, past);
        return daoPhoneContacts.setDelta({ ...seat, add: [FOREMAN], del: [] });
      });

      then('the grant lands', () => {
        expect(result.addresses).toEqual([DIRECTOR, FOREMAN]);
      });
    });
  });
});
