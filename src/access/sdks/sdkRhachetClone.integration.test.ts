import { writeFileSync } from 'fs';
import { join } from 'path';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import {
  genSdkRhachetClone,
  isRhachetRosterTimeout,
  sdkRhachetClone,
} from './sdkRhachetClone';

/**
 * .what = a stand-in rhachet cli that prints one fixed roster, after an optional delay
 * .why = the sdk's own tolerances (an instant it can not read, a read past its deadline) are
 *        this sdk's contract, not rhachet's; a stand-in is the only way to make rhachet print them
 */
const genRosterBin = (input: {
  slug: string;
  clones: object[];
  delayMs: number;
}): string => {
  const bin = join(genTempDir({ slug: input.slug }), 'rhachet-roster');
  const roster = JSON.stringify({ actors: [{ clones: input.clones }] });
  writeFileSync(
    bin,
    `#!/usr/bin/env node\nsetTimeout(() => { process.stdout.write(${JSON.stringify(roster)}); }, ${input.delayMs});\n`,
    { mode: 0o755 },
  );
  return bin;
};

/**
 * .what = a real `rhachet clone list --output json` response, as rhachet 1.54.4 printed it
 * .why = `spawnedAt` drives the stale-bundle why-not, and a live clone can not be spawned in
 *        this suite (rhachet's enroll depth budget); so its real name, nest, and form are pinned
 *        from a capture, never typed by hand
 * .real = captured via `rhx clone list --output json` in an enrolled tree on 2026-11-29; the
 *         keys and values are rhachet's, trimmed to three of its seven clones
 */
const ROSTER_CAPTURED_RHACHET_1_54_4 = {
  actors: [
    {
      exid: 'hash=9366365e',
      brain: 'claude',
      roles: ['reviewer', 'behaver', 'architect', 'mechanic'],
      clones: [
        {
          serial: '1a94fe19-b6a3-470b-82ac-5e31afef27a2',
          slug: null,
          reachState: 'DEAD',
          spawnedAt: '2026-11-29T11:26:54.189Z',
        },
        {
          serial: '53d848e2-f63e-432d-beda-71b5ee0deb91',
          slug: null,
          reachState: 'DEAD',
          spawnedAt: '2026-11-29T11:26:54.251Z',
        },
      ],
    },
    {
      exid: 'repo=ambient',
      brain: 'claude',
      roles: ['any', 'achiever', 'driver', 'dispatcher', 'mechanic'],
      clones: [
        {
          serial: '6c5eac78-9f40-4c5e-b696-3b715e31fb68',
          slug: 'mechanic',
          reachState: 'LIVE',
          spawnedAt: '2026-11-29T03:53:57.245Z',
        },
      ],
    },
  ],
};

/**
 * .what = a stand-in rhachet cli that prints one whole payload, verbatim
 * .why = replays a captured real response through the sdk's own parse
 */
const genPayloadBin = (input: { slug: string; payload: object }): string => {
  const bin = join(genTempDir({ slug: input.slug }), 'rhachet-payload');
  writeFileSync(
    bin,
    `#!/usr/bin/env node\nprocess.stdout.write(${JSON.stringify(JSON.stringify(input.payload))});\n`,
    { mode: 0o755 },
  );
  return bin;
};

/**
 * .what = drives the real rhachet cli this package depends on, in a tree with no clone
 * .why = the phone parses rhachet's `clone list` json and reads a failed `clone say` from its
 *        stderr json; a drift in either shape would silently break delivery, so the contract is
 *        checked against rhachet itself, never a fake
 *
 * .note = a clone may not enroll another (rhachet's enroll depth budget), so a live delivery is
 *         out of reach here; the empty roster and the absent clone are the shapes this suite owns
 */
describe('sdkRhachetClone', () => {
  given('[case1] a git tree with no enrolled clone', () => {
    when('[t0] its clones are listed', () => {
      const result = useThen('the roster parses', async () => {
        const treeDir = genTempDir({
          slug: 'sdk-rhachet-clone-case1',
          git: true,
        });
        return { clones: await sdkRhachetClone.getAllClones({ treeDir }) };
      });

      then('the roster is empty, and the json shape was understood', () => {
        expect(result.clones).toEqual([]);
      });
    });

    // .note = a say that lands is the one rhachet shape this suite can not reach: it needs a live
    //         peer clone, and a clone may not enroll one (rhachet's enroll depth budget). the
    //         success path is exercised via fakes in the phone suites, and live in the byhand playtest
    when('[t1] a text is said to a clone that does not exist', () => {
      const result = useThen(
        'the say fails with a readable record',
        async () => {
          const treeDir = genTempDir({
            slug: 'sdk-rhachet-clone-case1-t1',
            git: true,
          });
          const raw = await sdkRhachetClone.say({
            treeDir,
            clone: 'nobody',
            what: 'hello from the phone',
          });
          return { raw };
        },
      );

      then('the say exits nonzero', () => {
        expect(result.raw.exitCode).not.toEqual(0);
      });

      then(
        'stderr holds a json record with the message the phone keys on',
        () => {
          const record = JSON.parse(
            result.raw.stderr.slice(result.raw.stderr.indexOf('{')),
          );
          expect(record.message).toContain('no clone answers to');
        },
      );
    });
  });

  given('[case2] a tree dir that does not exist', () => {
    when('[t0] its clones are listed', () => {
      const result = useThen('it fails loud', async () => {
        const treeDir = join(
          genTempDir({ slug: 'sdk-rhachet-clone-case2' }),
          'absent',
        );
        const error = await getError(sdkRhachetClone.getAllClones({ treeDir }));
        return { message: error.message };
      });

      then('the fault names that rhachet could not run', () => {
        expect(result.message).toContain('could not run rhachet');
      });
    });
  });

  given('[case3] a roster whose spawn instants vary in form', () => {
    when('[t0] its clones are listed', () => {
      const result = useThen('the roster parses', async () => {
        const bin = genRosterBin({
          slug: 'sdk-rhachet-clone-case3',
          delayMs: 0,
          clones: [
            {
              serial: 'a1',
              slug: 'mechanic',
              reachState: 'LIVE',
              spawnedAt: '2026-11-25T08:00:00.000Z',
            },
            {
              serial: 'b2',
              slug: 'foreman',
              reachState: 'LIVE',
              spawnedAt: 'not a date',
            },
            { serial: 'c3', slug: null, reachState: 'LIVE' },
          ],
        });
        const sdk = genSdkRhachetClone({ bin, rosterTimeout: null });
        const treeDir = genTempDir({
          slug: 'sdk-rhachet-clone-case3-tree',
          git: true,
        });
        return { clones: await sdk.getAllClones({ treeDir }) };
      });

      then(
        'a readable instant is kept, an unreadable or absent one reads null',
        () => {
          expect(result.clones).toEqual([
            {
              serial: 'a1',
              slug: 'mechanic',
              reachState: 'LIVE',
              spawnedAt: '2026-11-25T08:00:00Z',
            },
            {
              serial: 'b2',
              slug: 'foreman',
              reachState: 'LIVE',
              spawnedAt: null,
            },
            { serial: 'c3', slug: null, reachState: 'LIVE', spawnedAt: null },
          ]);
        },
      );
    });
  });

  given('[case5] the roster rhachet 1.54.4 really printed', () => {
    when('[t0] its clones are listed', () => {
      const result = useThen('the roster parses', async () => {
        const bin = genPayloadBin({
          slug: 'sdk-rhachet-clone-case5',
          payload: ROSTER_CAPTURED_RHACHET_1_54_4,
        });
        const sdk = genSdkRhachetClone({ bin, rosterTimeout: null });
        const treeDir = genTempDir({
          slug: 'sdk-rhachet-clone-case5-tree',
          git: true,
        });
        return { clones: await sdk.getAllClones({ treeDir }) };
      });

      then('every clone of every actor is read, with its spawn instant', () => {
        expect(result.clones).toEqual([
          {
            serial: '1a94fe19-b6a3-470b-82ac-5e31afef27a2',
            slug: null,
            reachState: 'DEAD',
            spawnedAt: '2026-11-29T11:26:54.189Z',
          },
          {
            serial: '53d848e2-f63e-432d-beda-71b5ee0deb91',
            slug: null,
            reachState: 'DEAD',
            spawnedAt: '2026-11-29T11:26:54.251Z',
          },
          {
            serial: '6c5eac78-9f40-4c5e-b696-3b715e31fb68',
            slug: 'mechanic',
            reachState: 'LIVE',
            spawnedAt: '2026-11-29T03:53:57.245Z',
          },
        ]);
      });
    });
  });

  given(
    '[case4] a roster read that outlasts the deadline its caller set',
    () => {
      when('[t0] its clones are listed with a 1s deadline', () => {
        const result = useThen(
          'it fails loud, marked as a timeout',
          async () => {
            const bin = genRosterBin({
              slug: 'sdk-rhachet-clone-case4',
              delayMs: 10_000,
              clones: [],
            });
            const sdk = genSdkRhachetClone({
              bin,
              rosterTimeout: { seconds: 1 },
            });
            const treeDir = genTempDir({
              slug: 'sdk-rhachet-clone-case4-tree',
              git: true,
            });
            const began = Date.now();
            const error = await getError(sdk.getAllClones({ treeDir }));
            return { error, seconds: (Date.now() - began) / 1000 };
          },
        );

        then('the fault is a timeout the caller can tell apart', () => {
          expect(isRhachetRosterTimeout(result.error)).toEqual(true);
          expect(result.error.message).toContain('outlasted its deadline');
        });

        then(
          'it gives up near the deadline, never at the pace of the bin',
          () => {
            expect(result.seconds).toBeLessThan(5);
          },
        );
      });
    },
  );
});
