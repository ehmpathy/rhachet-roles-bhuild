import { promises as fs } from 'fs';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { daoPhoneMailbox } from '@src/access/daos/daoPhoneMailbox';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { getAllPhoneSeatsQueued } from './getAllPhoneSeatsQueued';

const TREE_NAME = 'svc-lessons.beav.feat-book-a-lesson';

/**
 * .what = seeds one `in` text into a seat's mailbox, at the status given
 */
const genTextIn = async (input: {
  treeDir: string;
  seat: string;
  uuid: string;
  status: 'QUEUED' | 'DELIVERED';
}): Promise<void> => {
  await daoPhoneMailbox.gen({
    treeDir: input.treeDir,
    clone: input.seat,
    record: new PhoneTextRecord({
      uuid: input.uuid,
      way: 'in',
      group: null,
      re: null,
      from: 'phone://grove=bert-laptop/tree=notebook/clone=director',
      to: `phone://grove=bert-laptop/tree=${TREE_NAME}/clone=${input.seat}`,
      what: 'is the swell report up?',
      status: input.status,
      reason: null,
    }),
  });
};

/**
 * .what = writes a record file that does not parse, at the given way, into a seat's mailbox
 */
const genRecordTorn = async (input: {
  treeDir: string;
  seat: string;
  ordinal: number;
  way: 'in' | 'out';
}): Promise<void> => {
  const dir = daoPhoneMailbox.getMailboxDir({
    treeDir: input.treeDir,
    clone: input.seat,
  });
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(
    join(
      dir,
      `text.${String(input.ordinal).padStart(4, '0')}.${input.way}.json`,
    ),
    '{ "torn": ',
  );
};

describe('getAllPhoneSeatsQueued', () => {
  given('[case1] a tree with no mailbox at all', () => {
    when('[t0] its seats are read', () => {
      const result = useThen('it reads', async () => ({
        seats: await getAllPhoneSeatsQueued({
          treeDir: genTempDir({ slug: 'phone-seats-queued-case1' }),
        }),
      }));

      then('no seat waits', () => {
        expect(result.seats).toEqual([]);
      });
    });
  });

  given(
    '[case2] a tree with a queued seat, a settled seat, and torn records',
    () => {
      when('[t0] its seats are read', () => {
        const result = useThen('it reads', async () => {
          const treeDir = genTempDir({ slug: 'phone-seats-queued-case2' });
          await genTextIn({
            treeDir,
            seat: 'mechanic',
            uuid: '7f3e0001-0000-4000-8000-000000000001',
            status: 'QUEUED',
          });
          await genTextIn({
            treeDir,
            seat: 'foreman',
            uuid: '7f3e0002-0000-4000-8000-000000000001',
            status: 'DELIVERED',
          });
          await genRecordTorn({
            treeDir,
            seat: 'mechanic',
            ordinal: 8,
            way: 'in',
          });
          await genRecordTorn({
            treeDir,
            seat: 'mechanic',
            ordinal: 9,
            way: 'out',
          });
          await genRecordTorn({
            treeDir,
            seat: 'lifeguard',
            ordinal: 1,
            way: 'out',
          });
          return { seats: await getAllPhoneSeatsQueued({ treeDir }) };
        });

        then(
          'only the seat with a queued `in` text, or a torn `in` record, waits',
          () => {
            expect(result.seats.map((seat) => seat.clone)).toEqual([
              'mechanic',
            ]);
          },
        );

        then('the queued text is counted', () => {
          expect(
            result.seats[0]?.entries.map((entry) => entry.record.uuid),
          ).toEqual(['7f3e0001-0000-4000-8000-000000000001']);
        });

        then(
          'a torn `in` record is counted, a torn `out` record never is',
          () => {
            expect(result.seats[0]?.unreadable.map((one) => one.way)).toEqual([
              'in',
            ]);
          },
        );
      });
    },
  );
});
