import { promises as fs } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import path from 'path';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { getAllPhoneMailboxEntries } from '@src/.test/utils/getAllPhoneMailboxEntries';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { daoPhoneMailbox } from './index';

const SERIAL = '20fa7ac9-4dfc-4cbc-be9f-7685b5672a14';

/**
 * .what = a text record with a given uuid, for the mailbox to hold; QUEUED unless told
 */
const genRecord = (input: {
  uuid: string;
  way?: 'out' | 'in';
  status?: PhoneTextRecord['status'];
}) =>
  new PhoneTextRecord({
    uuid: input.uuid,
    way: input.way ?? 'out',
    group: null,
    re: null,
    from: 'phone://grove=bert-laptop/tree=notebook/clone=director',
    to: 'phone://grove=bert-laptop/tree=svc-lessons.beav.feat-book-a-lesson/clone=mechanic',
    what: 'where is book-a-lesson?\nblocked on aught?',
    status: input.status ?? 'QUEUED',
    reason: null,
    stalled: false,
  });

describe('daoPhoneMailbox', () => {
  given(
    '[case9] a QUEUED text a settle path asks to mark both DELIVERED and stalled',
    () => {
      when('[t0] the settle is written', () => {
        const result = useThen('the write is refused', async () => {
          const treeDir = genTempDir({ slug: 'dao-phone-mailbox-case9' });
          const entry = await daoPhoneMailbox.gen({
            treeDir,
            clone: 'mechanic',
            record: genRecord({ uuid: 'c7e2f9a1-3b5d-4c6e-8a0f-9d1b2c3e4f5a' }),
          });
          const clockBefore = await daoPhoneMailbox.genWithheld({
            path: entry.path,
          });
          const error = await getError(
            daoPhoneMailbox.set({
              entry,
              status: 'DELIVERED',
              reason: null,
              stalled: true,
            }),
          );
          const after = await daoPhoneMailbox.getOne({ path: entry.path });
          const isClockPresent = await fs
            .stat(`${entry.path}.withheld`)
            .then(() => true)
            .catch(() => false);
          return { error, after, clockBefore, isClockPresent };
        });

        then('the withheld clock is untouched by the refused write', () => {
          expect(result.clockBefore.since).not.toBeNull();
          expect(result.isClockPresent).toEqual(true);
        });

        then(
          'it fails loud, names the text, and the record is unchanged',
          () => {
            expect(result.error).toBeInstanceOf(MalfunctionError);
            expect(result.error.message).toContain(
              'a settled text can not carry a stall mark',
            );
            expect(result.after.record.status).toEqual('QUEUED');
            expect(result.after.record.stalled).toEqual(false);
          },
        );
      });
    },
  );

  given('[case8] a record an older writer wrote, with no stall mark', () => {
    when('[t0] the record is read back', () => {
      const result = useThen('it reads as not stalled', async () => {
        const treeDir = genTempDir({ slug: 'dao-phone-mailbox-case8' });
        const entry = await daoPhoneMailbox.gen({
          treeDir,
          clone: 'mechanic',
          record: genRecord({ uuid: 'b4d1e6f2-7a3c-4e8b-9f0d-1c2a3b4c5d6e' }),
        });
        // rewrite the file as a writer before the mark would: the same version, no key
        const { stalled: _absent, ...older } = JSON.parse(
          await fs.readFile(entry.path, 'utf8'),
        );
        await fs.writeFile(entry.path, JSON.stringify(older));
        const keys = Object.keys(
          JSON.parse(await fs.readFile(entry.path, 'utf8')),
        );
        const found = await daoPhoneMailbox.getOne({ path: entry.path });
        const all = await getAllPhoneMailboxEntries({
          treeDir,
          clone: 'mechanic',
        });
        return { keys, found, all };
      });

      then('the file on disk carries no stall mark', () => {
        expect(result.keys).not.toContain('stalled');
      });

      then('it reads back as stalled false, by path and in the list', () => {
        expect(result.found.record.stalled).toEqual(false);
        expect(result.all).toHaveLength(1);
        expect(result.all[0]!.record.stalled).toEqual(false);
      });
    });
  });

  given('[case1] an empty tree', () => {
    when('[t0] two texts are written, then read back', () => {
      const result = useThen('both are read in write order', async () => {
        const treeDir = genTempDir({ slug: 'dao-phone-mailbox-case1' });
        await daoPhoneMailbox.gen({
          treeDir,
          clone: SERIAL,
          record: genRecord({ uuid: '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77' }),
        });
        await daoPhoneMailbox.gen({
          treeDir,
          clone: SERIAL,
          record: genRecord({ uuid: 'a1b2c3d4-6e0f-4b9a-8c27-5d31f90e7a46' }),
        });
        const entries = await getAllPhoneMailboxEntries({
          treeDir,
          clone: SERIAL,
        });
        const ignore = await fs.readFile(
          path.join(
            treeDir,
            '.agent/.cache/repo=bhuild/role=dispatcher/.gitignore',
          ),
          'utf8',
        );
        return { entries, ignore };
      });

      then('the order is the write order', () => {
        expect(result.entries.map((entry) => entry.record.uuid)).toEqual([
          '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77',
          'a1b2c3d4-6e0f-4b9a-8c27-5d31f90e7a46',
        ]);
      });

      then('each file sits in the clone mailbox, by ordinal and way', () => {
        expect(
          result.entries.map((entry) => path.basename(entry.path)),
        ).toEqual(['text.0001.out.json', 'text.0002.out.json']);
        expect(result.entries[0]!.path).toContain(
          `skill=phone.text/clone=${SERIAL}/`,
        );
      });

      then('a multiline text survives byte for byte', () => {
        expect(result.entries[0]!.record.what).toEqual(
          'where is book-a-lesson?\nblocked on aught?',
        );
      });

      then('the cache root ignores itself', () => {
        expect(result.ignore).toEqual('*\n');
      });
    });
  });

  given('[case2] a text already in the mailbox', () => {
    when('[t0] the same text is written again', () => {
      const result = useThen('no second copy is written', async () => {
        const treeDir = genTempDir({ slug: 'dao-phone-mailbox-case2' });
        const record = genRecord({
          uuid: '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77',
          way: 'in',
          status: 'DELIVERED',
        });
        await daoPhoneMailbox.gen({ treeDir, clone: SERIAL, record });
        await daoPhoneMailbox.gen({ treeDir, clone: SERIAL, record });
        return {
          entries: await getAllPhoneMailboxEntries({ treeDir, clone: SERIAL }),
        };
      });

      then('the mailbox holds one copy', () => {
        expect(result.entries).toHaveLength(1);
      });
    });
  });

  given('[case3] two writers race into one mailbox', () => {
    when('[t0] eight texts are written at once', () => {
      const result = useThen('every text claims its own ordinal', async () => {
        const treeDir = genTempDir({ slug: 'dao-phone-mailbox-case3' });
        const uuids = Array.from(
          { length: 8 },
          (_, index) => `0000000${index}-0000-4000-8000-000000000000`,
        );
        await Promise.all(
          uuids.map((uuid) =>
            daoPhoneMailbox.gen({
              treeDir,
              clone: SERIAL,
              record: genRecord({ uuid }),
            }),
          ),
        );
        return {
          entries: await getAllPhoneMailboxEntries({ treeDir, clone: SERIAL }),
        };
      });

      then('no record overwrote another', () => {
        expect(
          new Set(result.entries.map((entry) => entry.record.uuid)).size,
        ).toEqual(8);
        expect(new Set(result.entries.map((entry) => entry.path)).size).toEqual(
          8,
        );
      });
    });

    when('[t1] a reader reads while the writes land', () => {
      const result = useThen('every read parses', async () => {
        const treeDir = genTempDir({ slug: 'dao-phone-mailbox-case3-read' });
        const uuids = Array.from(
          { length: 32 },
          (_, index) =>
            `${String(index).padStart(8, '0')}-0000-4000-8000-000000000000`,
        );

        // read in a loop until the writes end; each read must parse every record it lists
        const progress = { isWritten: false }; // .note = deliberate mutation: the loop stop flag
        const readsSeen: number[] = [];
        const reader = (async () => {
          while (!progress.isWritten) {
            const entries = await getAllPhoneMailboxEntries({
              treeDir,
              clone: SERIAL,
            });
            readsSeen.push(entries.length);
          }
        })();
        await Promise.all(
          uuids.map((uuid) =>
            daoPhoneMailbox.gen({
              treeDir,
              clone: SERIAL,
              record: genRecord({ uuid }),
            }),
          ),
        );
        progress.isWritten = true;
        await reader;
        const names = await fs.readdir(
          path.dirname(
            (await getAllPhoneMailboxEntries({ treeDir, clone: SERIAL }))[0]!
              .path,
          ),
        );
        return { readsSeen, names };
      });

      then('no read met a half-written record', () => {
        expect(result.readsSeen.length).toBeGreaterThan(0);
      });

      then('no temp file is left behind', () => {
        expect(result.names.filter((name) => name.includes('.tmp.'))).toEqual(
          [],
        );
        expect(result.names).toHaveLength(32);
      });
    });
  });

  given('[case4] a QUEUED text', () => {
    when('[t0] its status is set', () => {
      const result = useThen('the same file holds the new status', async () => {
        const treeDir = genTempDir({ slug: 'dao-phone-mailbox-case4' });
        const entry = await daoPhoneMailbox.gen({
          treeDir,
          clone: SERIAL,
          record: genRecord({ uuid: '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77' }),
        });
        await daoPhoneMailbox.set({
          entry,
          status: 'DELIVERED',
          reason: null,
          stalled: false,
        });
        const entries = await getAllPhoneMailboxEntries({
          treeDir,
          clone: SERIAL,
        });
        const bytes = await fs.readFile(entry.path, 'utf8');
        return { entries, bytes };
      });

      then('the record reads DELIVERED, at the same path', () => {
        expect(result.entries).toHaveLength(1);
        expect(result.entries[0]!.record.status).toEqual('DELIVERED');
      });

      then('the bytes hold no clock and no ordinal', () => {
        expect(result.bytes).toMatchSnapshot();
      });
    });
  });

  given(
    '[case5] an in copy, which waits QUEUED for its receiver daemon',
    () => {
      when('[t0] an in copy is written QUEUED', () => {
        const result = useThen('the write lands, and reads back', async () => {
          const treeDir = genTempDir({ slug: 'dao-phone-mailbox-case5-t0' });
          const written = await daoPhoneMailbox.gen({
            treeDir,
            clone: SERIAL,
            record: genRecord({
              uuid: '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77',
              way: 'in',
            }),
          });
          const { entries, unreadable } = await daoPhoneMailbox.getAllReadable({
            treeDir,
            clone: SERIAL,
          });
          return { written, entries, unreadable };
        });

        then('it is written, as an in file', () => {
          expect(result.written.path).toContain('.in.json');
          expect(result.written.record.status).toEqual('QUEUED');
        });

        then('it is read as a text, and no file is unreadable', () => {
          expect(result.entries).toHaveLength(1);
          expect(result.entries[0]!.record.way).toEqual('in');
          expect(result.entries[0]!.record.status).toEqual('QUEUED');
          expect(result.unreadable).toEqual([]);
        });
      });

      when('[t1] an in copy settles to any status', () => {
        const result = useThen('each status is written and read', async () => {
          const treeDir = genTempDir({ slug: 'dao-phone-mailbox-case5-t1' });
          const entry = await daoPhoneMailbox.gen({
            treeDir,
            clone: SERIAL,
            record: genRecord({
              uuid: '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77',
              way: 'in',
            }),
          });
          const statuses: string[] = [];
          for (const status of [
            'REFUSED',
            'FAULTED',
            'WITHDRAWN',
            'DELIVERED',
          ] as const) {
            await daoPhoneMailbox.set({
              entry,
              status,
              reason: null,
              stalled: false,
            });
            statuses.push((await daoPhoneMailbox.getOne(entry)).record.status);
          }
          return { statuses };
        });

        then('the file reads the status last set', () => {
          expect(result.statuses).toEqual([
            'REFUSED',
            'FAULTED',
            'WITHDRAWN',
            'DELIVERED',
          ]);
        });
      });
    },
  );

  given('[case7] a mailbox that holds both copies of a text', () => {
    when('[t0] one copy is found by its uuid and way', () => {
      const result = useThen('each way finds its own copy', async () => {
        const treeDir = genTempDir({ slug: 'dao-phone-mailbox-case7' });
        const uuid = '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77';
        await daoPhoneMailbox.gen({
          treeDir,
          clone: SERIAL,
          record: genRecord({ uuid, way: 'out' }),
        });
        await daoPhoneMailbox.gen({
          treeDir,
          clone: SERIAL,
          record: genRecord({ uuid, way: 'in' }),
        });
        return {
          out: await daoPhoneMailbox.getOneByUuid({
            treeDir,
            clone: SERIAL,
            uuid,
            way: 'out',
          }),
          in: await daoPhoneMailbox.getOneByUuid({
            treeDir,
            clone: SERIAL,
            uuid,
            way: 'in',
          }),
          absent: await daoPhoneMailbox.getOneByUuid({
            treeDir,
            clone: SERIAL,
            uuid: '00000000-0000-4000-8000-000000000000',
            way: 'in',
          }),
        };
      });

      then('the out copy and the in copy are two files', () => {
        expect(result.out?.record.way).toEqual('out');
        expect(result.in?.record.way).toEqual('in');
        expect(result.out?.path).not.toEqual(result.in?.path);
      });

      then('a uuid the mailbox does not hold finds null', () => {
        expect(result.absent).toBeNull();
      });
    });
  });

  given(
    '[case6] a claim a newer writer holds, with an act this reader does not know',
    () => {
      when('[t0] the daemon tries to claim the text', () => {
        const result = useThen('the live holder keeps it', async () => {
          const treeDir = genTempDir({ slug: 'dao-phone-mailbox-case6' });
          const entry = await daoPhoneMailbox.gen({
            treeDir,
            clone: 'mechanic',
            record: genRecord({ uuid: 'e5a2c7d0-4f1b-4a3e-9c8d-2b7f6e1a0c93' }),
          });
          // a live pid (this process's parent) holds it for an act a later release added
          await fs.writeFile(`${entry.path}.claim`, `${process.ppid} relay\n`);
          const claim = await daoPhoneMailbox.genClaim({
            path: entry.path,
            act: 'prep',
          });
          const actOfHolder = await daoPhoneMailbox.getClaimActOfHolder({
            path: entry.path,
          });
          return { claim, actOfHolder };
        });

        then('the claim is not taken from a live holder', () => {
          expect(result.claim).toEqual({ isClaimed: false, actStale: null });
        });

        then(
          'the unknown act reads as say, the act whose loss costs more',
          () => {
            expect(result.actOfHolder).toEqual('say');
          },
        );
      });
    },
  );
});
