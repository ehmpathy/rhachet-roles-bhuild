import { ConstraintError } from 'helpful-errors';
import { getError, given, then, when } from 'test-fns';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { getOnePhoneTextOfThreadByRef } from './getOnePhoneTextOfThreadByRef';

const DIRECTOR = 'phone://grove=bert-laptop/tree=notebook/clone=director';
const MECHANIC =
  'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=mechanic';

/**
 * .what = one `out` entry of the director's thread
 */
const genEntry = (input: { uuid: string }): PhoneMailboxEntry => ({
  path: '/mailbox/text.0001.out.json',
  record: new PhoneTextRecord({
    uuid: input.uuid,
    way: 'out',
    group: null,
    re: null,
    from: DIRECTOR,
    to: MECHANIC,
    what: 'wax the longboards before the lesson',
    status: 'QUEUED',
    reason: null,
  }),
});

const HEAD = genEntry({ uuid: '7f3e9a02-d9b8-4e15-a6c3-71f20e4d9c05' });
const TWIN = genEntry({ uuid: '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77' });
const LATER = genEntry({ uuid: '0c5e8f1a-41c6-4b0e-9d2a-0c5e8f1a3b77' });

describe('getOnePhoneTextOfThreadByRef', () => {
  given('[case1] a thread where one text answers the reference', () => {
    when('[t0] the alias names it', () => {
      then('that text is returned', () => {
        const entry = getOnePhoneTextOfThreadByRef({
          raw: '0c5e8f1a',
          entries: [HEAD, LATER],
        });
        expect(entry.record.uuid).toEqual(LATER.record.uuid);
      });
    });

    when(
      '[t1] the full uuid names one of two texts that share an alias',
      () => {
        then('that text is returned', () => {
          const entry = getOnePhoneTextOfThreadByRef({
            raw: TWIN.record.uuid,
            entries: [HEAD, TWIN],
          });
          expect(entry.record.uuid).toEqual(TWIN.record.uuid);
        });
      },
    );
  });

  given('[case2] a thread where no text answers the reference', () => {
    when('[t0] the alias is read', () => {
      then('it refuses, and names where to see each text', async () => {
        const error = await getError(() =>
          getOnePhoneTextOfThreadByRef({ raw: 'a1b2c3d4', entries: [HEAD] }),
        );
        expect(error).toBeInstanceOf(ConstraintError);
        expect(error.message).toContain('no text a1b2c3d4 in this mailbox');
        expect(error.message).toContain('rhx phone.text get');
      });
    });
  });

  given('[case3] a thread where two texts share the alias', () => {
    when('[t0] the alias is read', () => {
      then(
        'it refuses, lists both by full uuid, and names the fix',
        async () => {
          const error = await getError(() =>
            getOnePhoneTextOfThreadByRef({
              raw: '7f3e9a02',
              entries: [HEAD, TWIN, LATER],
            }),
          );
          expect(error).toBeInstanceOf(ConstraintError);
          expect(error.message).toContain('7f3e9a02 matches 2 texts');
          expect(error.message).toContain(HEAD.record.uuid);
          expect(error.message).toContain(TWIN.record.uuid);
          expect(error.message).not.toContain(LATER.record.uuid);
          expect(error.message).toContain('name one by its full uuid');
        },
      );
    });
  });
});
