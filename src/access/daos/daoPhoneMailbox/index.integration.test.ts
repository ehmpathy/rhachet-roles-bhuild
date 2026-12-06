import { promises as fs } from 'fs';
import path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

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
    exid: null,
  });

describe('daoPhoneMailbox', () => {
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
        await daoPhoneMailbox.set({ entry, status: 'DELIVERED', reason: null });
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

      then('a record with no far-end id writes no exid key', () => {
        expect(result.bytes).not.toContain('exid');
        expect(result.entries[0]!.record.exid).toBeNull();
      });
    });

    when('[t1] it settles with the far-end id an adapter got back', () => {
      const result = useThen('the id lands with the fate', async () => {
        const treeDir = genTempDir({ slug: 'dao-phone-mailbox-case4-t1' });
        const entry = await daoPhoneMailbox.gen({
          treeDir,
          clone: SERIAL,
          record: genRecord({ uuid: '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77' }),
        });
        await daoPhoneMailbox.setSettled({
          entry,
          status: 'DELIVERED',
          reason: null,
          exid: '1764446400.123456',
        });
        const settled = await daoPhoneMailbox.getOne({ path: entry.path });
        const bytesSettled = await fs.readFile(entry.path, 'utf8');

        // a later status-only write must keep the id
        await daoPhoneMailbox.set({
          entry: settled,
          status: 'FAULTED',
          reason: 'a later fate',
        });
        const rewritten = await daoPhoneMailbox.getOne({ path: entry.path });
        return { settled, bytesSettled, rewritten };
      });

      then('the record reads back the exid', () => {
        expect(result.settled.record.status).toEqual('DELIVERED');
        expect(result.settled.record.exid).toEqual('1764446400.123456');
      });

      then('the bytes carry the exid key', () => {
        expect(result.bytesSettled).toContain('"exid": "1764446400.123456"');
      });

      then('a status-only write keeps the exid', () => {
        expect(result.rewritten.record.status).toEqual('FAULTED');
        expect(result.rewritten.record.exid).toEqual('1764446400.123456');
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
            await daoPhoneMailbox.set({ entry, status, reason: null });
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

  given('[case8] a fresh record written already claimed', () => {
    when('[t0] a second writer and a sweep race it', () => {
      const result = useThen('the copy is never seen unclaimed', async () => {
        const treeDir = genTempDir({ slug: 'dao-phone-mailbox-case7' });
        const prior = await daoPhoneMailbox.gen({
          treeDir,
          clone: 'mechanic',
          record: genRecord({ uuid: 'a1c3e5f7-0b2d-4f6a-8c9e-1d3f5b7a9c02' }),
        });
        const entry = await daoPhoneMailbox.genClaimed({
          treeDir,
          clone: 'mechanic',
          record: genRecord({ uuid: 'b2d4f6a8-1c3e-4a5b-9d0f-2e4a6c8b0d13' }),
          act: 'say',
        });
        const actOfHolder = await daoPhoneMailbox.getClaimActOfHolder({
          path: entry.path,
        });
        const isClaimFileThere = await fs
          .access(`${entry.path}.claim`)
          .then(() => true);
        await daoPhoneMailbox.delClaim({ path: entry.path });
        return { prior, entry, actOfHolder, isClaimFileThere };
      });

      then('it takes the next ordinal past the prior record', () => {
        expect(result.entry.path).not.toEqual(result.prior.path);
        expect(result.entry.path).toMatch(/text\.0002\.out\.json$/);
      });

      then('its claim names this process as the say holder', () => {
        expect(result.isClaimFileThere).toEqual(true);
        expect(result.actOfHolder).toEqual('say');
      });
    });

    when('[t1] another writer already owns the next ordinal claim', () => {
      const result = useThen('it takes the one after', async () => {
        const treeDir = genTempDir({ slug: 'dao-phone-mailbox-case7-t1' });
        const prior = await daoPhoneMailbox.gen({
          treeDir,
          clone: 'mechanic',
          record: genRecord({ uuid: 'c3e5a7b9-2d4f-4b6c-8e0a-3f5b7d9c1e24' }),
        });
        const dir = prior.path.replace(/text\.0001\.out\.json$/, '');
        await fs.writeFile(
          `${dir}text.0002.out.json.claim`,
          `${process.ppid} say\n`,
        );
        const entry = await daoPhoneMailbox.genClaimed({
          treeDir,
          clone: 'mechanic',
          record: genRecord({ uuid: 'd4f6b8c0-3e5a-4c7d-9f1b-4a6c8e0d2f35' }),
          act: 'say',
        });
        await daoPhoneMailbox.delClaim({ path: entry.path });
        return { entry };
      });

      then('the live claim is left be, and the write lands past it', () => {
        expect(result.entry.path).toMatch(/text\.0003\.out\.json$/);
      });
    });
  });

  given(
    '[case9] two trees, each with a seat whose texts carry far-end ids',
    () => {
      when('[t0] the out copies are read by one far-end id', () => {
        const result = useThen(
          'only the out copy with that id is found',
          async () => {
            const treeA = genTempDir({ slug: 'dao-phone-mailbox-case9-a' });
            const treeB = genTempDir({ slug: 'dao-phone-mailbox-case9-b' });
            const asWithExid = (input: {
              uuid: string;
              way: 'out' | 'in';
              exid: string;
            }) =>
              new PhoneTextRecord({ ...genRecord(input), exid: input.exid });
            await daoPhoneMailbox.gen({
              treeDir: treeA,
              clone: SERIAL,
              record: asWithExid({
                uuid: '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77',
                way: 'out',
                exid: '1764460800.000100',
              }),
            });
            await daoPhoneMailbox.gen({
              treeDir: treeB,
              clone: SERIAL,
              record: asWithExid({
                uuid: 'a1b2c3d4-6e0f-4b9a-8c27-5d31f90e7a46',
                way: 'out',
                exid: '1764460800.000900',
              }),
            });
            // an `in` copy with the same id is a reply, never the text it answers
            await daoPhoneMailbox.gen({
              treeDir: treeB,
              clone: SERIAL,
              record: asWithExid({
                uuid: 'c9d8e7f6-5a4b-4c3d-8e2f-1a0b9c8d7e6f',
                way: 'in',
                exid: '1764460800.000900',
              }),
            });
            const found = await daoPhoneMailbox.getAllOutByExid({
              treeDirs: [treeA, treeB],
              exid: '1764460800.000900',
            });
            const none = await daoPhoneMailbox.getAllOutByExid({
              treeDirs: [treeA, treeB],
              exid: '1764460800.000555',
            });
            return { treeB, found, none };
          },
        );

        then(
          'the one out copy is found, in the tree and seat that sent it',
          () => {
            expect(result.found).toHaveLength(1);
            expect(result.found[0]).toMatchObject({
              treeDir: result.treeB,
              clone: SERIAL,
            });
            expect(result.found[0]!.entry.record.uuid).toEqual(
              'a1b2c3d4-6e0f-4b9a-8c27-5d31f90e7a46',
            );
          },
        );

        then('an id no out copy carries finds none', () => {
          expect(result.none).toEqual([]);
        });
      });
    },
  );
});
