import { promises as fs } from 'fs';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { sdkGroveList } from '@src/access/sdks/sdkGroveList';
import { genSdkPhoneGrove } from '@src/access/sdks/sdkPhoneGrove';

import type { PhoneExchangeContext } from './PhoneExchangeContext';
import type { PhoneTetherSpans } from './runPhoneTether';
import {
  type PhoneExchangeTethers,
  setPhoneExchangeTethers,
} from './setPhoneExchangeTethers';

const LAPTOP = 'pop-os';
const GROVE_A = 'grove-sandpine-v20260901';
const GROVE_B = 'grove-sandpine-v20261119';

const SPANS: PhoneTetherSpans = {
  heartbeatMs: 200,
  scanMs: 50,
  redialMinMs: 100,
  redialMaxMs: 400,
  quietBeats: 3,
};

/**
 * .what = a forest of two groves plus this laptop's own record, read by the real list skill, and a
 *         stub ssh that runs each tether on a temp spool
 * .why = the reconcile reads the forest only through `git.grove.list` (i013); the skill is real here
 */
const genScene = async (input: { slug: string }) => {
  const root = genTempDir({ slug: input.slug });
  const forestDir = join(root, 'forest');
  await fs.mkdir(join(forestDir, 'groves'), { recursive: true });
  for (const grove of [GROVE_A, GROVE_B, LAPTOP])
    await fs.writeFile(
      join(forestDir, 'groves', `${grove}.json`),
      JSON.stringify({ name: grove, sshAlias: `alias-${grove}` }),
    );

  // the stub ssh: every grove runs the tether on its own temp spool
  const sshBin = join(root, 'ssh');
  await fs.writeFile(
    sshBin,
    [
      '#!/usr/bin/env bash',
      'while [ "$1" = "-o" ]; do shift 2; done',
      'alias="$1"; shift',
      `export PHONE_SPOOL_DIR='${join(root, 'spool')}'-"$alias"`,
      'exec bash -c "$1"',
      '',
    ].join('\n'),
  );
  await fs.chmod(sshBin, 0o755);

  const logs: string[] = [];
  const sdkGrove = genSdkPhoneGrove({ sshBin, forestDir });
  const context: PhoneExchangeContext = {
    gitRoot: join(root, 'git'),
    forestDir,
    spoolDir: join(root, 'spool-laptop'),
    groveSelf: LAPTOP,
    sdkClone: {
      getAllClones: async () => [],
      say: async () => ({ exitCode: 0, stdout: '{}', stderr: '' }),
    },
    sdkGrove: {
      call: async () => ({ outcome: 'SET' }),
    },
    sdkTether: { open: sdkGrove.tether },
    sdkGroveList,
    sdkTreeDaemon: { gen: async () => ({}) },
    log: (line) => logs.push(line),
  };
  return { root, forestDir, context, logs };
};

describe('setPhoneExchangeTethers', () => {
  given('[case1] a forest of two groves and this laptop (i012)', () => {
    when(
      '[t0] reconciled, then grove B is pruned, then reconciled twice',
      () => {
        const result = useThen('the tethers follow the forest', async () => {
          const scene = await genScene({ slug: 'phone-reconcile-c1' });
          const tethers: PhoneExchangeTethers = {};
          const reconcile1 = await setPhoneExchangeTethers(
            { tethers, spans: SPANS },
            scene.context,
          );
          const tethersAfter1 = Object.keys(tethers).sort();

          // the supervisor prunes grove B: its record leaves the forest
          await fs.rm(join(scene.forestDir, 'groves', `${GROVE_B}.json`));
          const reconcile2 = await setPhoneExchangeTethers(
            { tethers, spans: SPANS },
            scene.context,
          );
          const tethersAfter2 = Object.keys(tethers).sort();
          const reconcile3 = await setPhoneExchangeTethers(
            { tethers, spans: SPANS },
            scene.context,
          );

          // stop the last tether, so no process outlives the test
          for (const tether of Object.values(tethers))
            tether.control.isStopped = true;
          await Promise.all(Array.from(Object.values(tethers), (t) => t.run));
          return {
            reconcile1,
            reconcile2,
            reconcile3,
            tethersAfter1,
            tethersAfter2,
            logs: scene.logs,
          };
        });

        then(
          'the first reconcile opens a tether per grove, none to itself',
          () => {
            expect(result.reconcile1.opened.sort()).toEqual(
              [GROVE_A, GROVE_B].sort(),
            );
            expect(result.tethersAfter1).toEqual([GROVE_A, GROVE_B].sort());
          },
        );

        then("the pruned grove's tether closes, and naught else moves", () => {
          expect(result.reconcile2).toEqual({ opened: [], closed: [GROVE_B] });
          expect(result.tethersAfter2).toEqual([GROVE_A]);
          expect(result.logs).toContain(`${GROVE_B}: tether closed`);
        });

        then(
          'a reconcile of an unchanged forest opens and closes naught',
          () => {
            expect(result.reconcile3).toEqual({ opened: [], closed: [] });
          },
        );
      },
    );
  });

  given('[case2] a forest the list can not read (i013)', () => {
    when('[t0] reconciled with one tether already open', () => {
      const result = useThen('the tether is kept', async () => {
        const scene = await genScene({ slug: 'phone-reconcile-c2' });
        const tethers: PhoneExchangeTethers = {};
        await setPhoneExchangeTethers({ tethers, spans: SPANS }, scene.context);

        // the registry dir goes away: the list refuses the forest
        await fs.rm(join(scene.forestDir, 'groves'), { recursive: true });
        const reconcile = await setPhoneExchangeTethers(
          { tethers, spans: SPANS },
          scene.context,
        );
        const tethersAfter = Object.keys(tethers).sort();
        for (const tether of Object.values(tethers))
          tether.control.isStopped = true;
        await Promise.all(Array.from(Object.values(tethers), (t) => t.run));
        return { reconcile, tethersAfter, logs: scene.logs };
      });

      then('naught is opened or closed', () => {
        expect(result.reconcile).toEqual({ opened: [], closed: [] });
        expect(result.tethersAfter).toEqual([GROVE_A, GROVE_B].sort());
      });

      then('the fault is logged with where to look', () => {
        expect(
          result.logs.some(
            (line) =>
              line.startsWith('forest not read, tethers kept as they are') &&
              line.includes('rhx git.grove.list'),
          ),
        ).toBe(true);
      });
    });
  });
});
