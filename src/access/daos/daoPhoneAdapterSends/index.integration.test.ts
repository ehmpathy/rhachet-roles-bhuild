import { promises as fs } from 'fs';
import { ConstraintError } from 'helpful-errors';
import { join } from 'path';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { getOnePhoneCacheDir } from '../getOnePhoneCacheDir';
import { daoPhoneAdapterSends } from './index';

const WINDOW_MS = 60_000;
const TO = 'phone://slack=sandpine/member=bert';

describe('daoPhoneAdapterSends', () => {
  given('[case1] a seat with no ledger', () => {
    when('[t0] three sends land, one twice, one past the window', () => {
      const result = useThen('the window counts each send once', async () => {
        const treeDir = genTempDir({ slug: 'phone-adapter-sends-case1' });
        const base = 1_000_000;
        const before = await daoPhoneAdapterSends.getAllWithin({
          treeDir,
          clone: 'mechanic',
          withinMs: WINDOW_MS,
          nowMs: base,
        });
        await daoPhoneAdapterSends.set({
          treeDir,
          clone: 'mechanic',
          send: { uuid: 'a', to: TO, atMs: base },
          withinMs: WINDOW_MS,
        });
        await daoPhoneAdapterSends.set({
          treeDir,
          clone: 'mechanic',
          send: { uuid: 'b', to: TO, atMs: base + 1_000 },
          withinMs: WINDOW_MS,
        });
        // a re-run of the same send adds no second line
        await daoPhoneAdapterSends.set({
          treeDir,
          clone: 'mechanic',
          send: { uuid: 'b', to: TO, atMs: base + 1_000 },
          withinMs: WINDOW_MS,
        });
        const within = await daoPhoneAdapterSends.getAllWithin({
          treeDir,
          clone: 'mechanic',
          withinMs: WINDOW_MS,
          nowMs: base + 2_000,
        });
        // a send past the window prunes the old lines
        await daoPhoneAdapterSends.set({
          treeDir,
          clone: 'mechanic',
          send: { uuid: 'c', to: TO, atMs: base + 61_500 },
          withinMs: WINDOW_MS,
        });
        const later = await daoPhoneAdapterSends.getAllWithin({
          treeDir,
          clone: 'mechanic',
          withinMs: WINDOW_MS,
          nowMs: base + 61_500,
        });
        const other = await daoPhoneAdapterSends.getAllWithin({
          treeDir,
          clone: 'foreman',
          withinMs: WINDOW_MS,
          nowMs: base + 2_000,
        });
        const cacheDir = getOnePhoneCacheDir({ treeDir });
        const ignore = await fs.readFile(join(cacheDir, '.gitignore'), 'utf8');
        return { before, within, later, other, ignore };
      });

      then('an absent ledger reads as no sends', () => {
        expect(result.before).toEqual([]);
      });

      then('a re-run of a send is counted once', () => {
        expect(result.within.map((send) => send.uuid)).toEqual(['a', 'b']);
      });

      then('a send past the window is no longer counted', () => {
        expect(result.later.map((send) => send.uuid)).toEqual(['c']);
      });

      then('each seat counts only its own sends', () => {
        expect(result.other).toEqual([]);
      });

      then('the ledger sits in the self-ignored cache', () => {
        expect(result.ignore).toEqual('*\n');
      });
    });
  });

  given('[case2][i003] one seat that sends many texts at once', () => {
    when('[t0] twenty sends land in parallel', () => {
      const result = useThen('each send is counted', async () => {
        const treeDir = genTempDir({ slug: 'phone-adapter-sends-case2' });
        const base = 2_000_000;
        await Promise.all(
          Array.from({ length: 20 }, (_, at) =>
            daoPhoneAdapterSends.set({
              treeDir,
              clone: 'mechanic',
              send: { uuid: `u${at}`, to: TO, atMs: base + at },
              withinMs: WINDOW_MS,
            }),
          ),
        );
        const sends = await daoPhoneAdapterSends.getAllWithin({
          treeDir,
          clone: 'mechanic',
          withinMs: WINDOW_MS,
          nowMs: base + 100,
        });
        return { sends };
      });

      then('no line is lost, so the cap never reads low', () => {
        expect(result.sends).toHaveLength(20);
      });
    });

    when('[t1] a send lands two windows after an old one', () => {
      const result = useThen('the old bucket is dropped', async () => {
        const treeDir = genTempDir({ slug: 'phone-adapter-sends-case2-t1' });
        const base = 3_000_000;
        await daoPhoneAdapterSends.set({
          treeDir,
          clone: 'mechanic',
          send: { uuid: 'old', to: TO, atMs: base },
          withinMs: WINDOW_MS,
        });
        await daoPhoneAdapterSends.set({
          treeDir,
          clone: 'mechanic',
          send: { uuid: 'new', to: TO, atMs: base + 3 * WINDOW_MS },
          withinMs: WINDOW_MS,
        });
        const dir = join(
          getOnePhoneCacheDir({ treeDir }),
          'skill=phone.text',
          'clone=mechanic',
          'adapter.sent',
        );
        return { names: await fs.readdir(dir) };
      });

      then('only the bucket of the new send remains', () => {
        expect(result.names).toEqual([
          `bucket=${Math.floor((3_000_000 + 3 * WINDOW_MS) / WINDOW_MS)}.jsonl`,
        ]);
      });
    });
  });

  given('[case3] a caller that changes its window', () => {
    when('[t0] a shorter window follows sends of a longer one', () => {
      const result = useThen('the old buckets are still pruned', async () => {
        const treeDir = genTempDir({ slug: 'phone-adapter-sends-case3-t0' });
        const base = 4_000_000;
        await daoPhoneAdapterSends.set({
          treeDir,
          clone: 'mechanic',
          send: { uuid: 'old', to: TO, atMs: base },
          withinMs: WINDOW_MS,
        });
        await daoPhoneAdapterSends.set({
          treeDir,
          clone: 'mechanic',
          send: { uuid: 'new', to: TO, atMs: base + 3 * WINDOW_MS },
          withinMs: 10_000,
        });
        const dir = join(
          getOnePhoneCacheDir({ treeDir }),
          'skill=phone.text',
          'clone=mechanic',
          'adapter.sent',
        );
        return { names: await fs.readdir(dir) };
      });

      then('only the bucket of the new send remains', () => {
        expect(result.names).toEqual([
          `bucket=${Math.floor((4_000_000 + 3 * WINDOW_MS) / WINDOW_MS)}.jsonl`,
        ]);
      });
    });

    when('[t1] a window wider than one bucket', () => {
      const result = useThen('it is refused', async () => {
        const treeDir = genTempDir({ slug: 'phone-adapter-sends-case3-t1' });
        const errorOfGet = await getError(
          daoPhoneAdapterSends.getAllWithin({
            treeDir,
            clone: 'mechanic',
            withinMs: WINDOW_MS + 1,
            nowMs: 5_000_000,
          }),
        );
        const errorOfSet = await getError(
          daoPhoneAdapterSends.set({
            treeDir,
            clone: 'mechanic',
            send: { uuid: 'a', to: TO, atMs: 5_000_000 },
            withinMs: WINDOW_MS + 1,
          }),
        );
        return { errorOfGet, errorOfSet };
      });

      then('a read and a write are each refused', () => {
        expect(result.errorOfGet).toBeInstanceOf(ConstraintError);
        expect(result.errorOfSet).toBeInstanceOf(ConstraintError);
      });
    });
  });
});
