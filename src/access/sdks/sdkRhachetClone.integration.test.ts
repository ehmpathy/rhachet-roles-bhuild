import { promises as fs } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { sdkRhachetClone } from './sdkRhachetClone';

/**
 * .what = drives the real rhachet cli this package depends on, in a tree with no clone
 * .why = the phone parses rhachet's `clone list` json and reads a failed `clone say` from its
 *        stderr json; a drift in either shape would silently break delivery, so the contract is
 *        checked against rhachet itself, never a fake
 *
 * .note = a live delivery needs a live clone session, out of reach in a hermetic suite; the empty
 *         roster, a seeded dead clone (its spawn instant as rhachet emits it), and the absent
 *         clone are the shapes this suite owns
 */
const SERIAL_SEEDED = '4c1e8b27-6d3a-4f90-b1e2-7a9c0d5f3e18';
const SPAWNED_AT_SEEDED = '2026-11-29T12:50:05.728Z';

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

  given(
    '[case7] a git tree whose roster has one dead clone, as rhachet writes it on disk',
    () => {
      when('[t0] its clones are listed by the real rhachet', () => {
        const result = useThen('the roster parses', async () => {
          // seed the actor and clone records rhachet itself writes at enroll; the list is then
          // emitted by the real rhachet binary, so its key name and instant format are rhachet's
          const treeDir = genTempDir({
            slug: 'sdk-rhachet-clone-case7',
            git: true,
          });
          const actorDir = join(
            treeDir,
            '.agent',
            '.actors',
            'actor.via.hash=5ea7c0de',
          );
          const cloneDir = join(actorDir, 'clones', `serial=${SERIAL_SEEDED}`);
          await fs.mkdir(cloneDir, { recursive: true });
          await fs.writeFile(
            join(actorDir, 'actor.json'),
            JSON.stringify({
              schemaVersion: 1,
              brain: 'claude',
              roles: ['mechanic'],
              rolesDelta: null,
            }),
          );
          await fs.writeFile(
            join(cloneDir, 'identity.json'),
            JSON.stringify({
              schemaVersion: 1,
              serial: SERIAL_SEEDED,
              slug: null,
              socketEligible: true,
              spawnedAt: SPAWNED_AT_SEEDED,
              hostHash: 'c41d74c1',
              hostPid: 999999,
              hostPidStartedAt: SPAWNED_AT_SEEDED,
            }),
          );
          return { clones: await sdkRhachetClone.getAllClones({ treeDir }) };
        });

        then('the seeded clone is listed, by its serial, as DEAD', () => {
          // rhachet binds a slug apart from the identity record, so this seed lists slug null
          expect(result.clones).toHaveLength(1);
          expect(result.clones[0]).toMatchObject({
            serial: SERIAL_SEEDED,
            reachState: 'DEAD',
          });
        });

        then(
          'its spawn instant reads back as the instant rhachet recorded, so the stall cause can compare it',
          () => {
            expect(result.clones[0]?.spawnedAt).toEqual(SPAWNED_AT_SEEDED);
          },
        );
      });
    },
  );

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

  given(
    '[case3] this repo, whose rhachet the package manager linked in',
    () => {
      when('[t0] its rhachet install is read', () => {
        const result = useThen('the install is read', async () => {
          const treeDir = process.cwd();
          const install = await sdkRhachetClone.getOneInstall({ treeDir });
          const dir = await fs.realpath(
            join(treeDir, 'node_modules', 'rhachet'),
          );
          const manifest = JSON.parse(
            await fs.readFile(join(dir, 'package.json'), 'utf8'),
          );
          const stat = await fs.stat(dir);
          return { install, manifest, stat };
        });

        then('the version is the linked package version', () => {
          expect(result.install?.version).toEqual(result.manifest.version);
        });

        then(
          'the instant is the mtime of the resolved package dir, never the link',
          () => {
            expect(result.install?.installedAt).toEqual(
              result.stat.mtime.toISOString(),
            );
          },
        );
      });
    },
  );

  given('[case4] a tree with no rhachet installed', () => {
    when('[t0] its rhachet install is read', () => {
      const result = useThen('naught is read', async () => {
        const treeDir = genTempDir({ slug: 'sdk-rhachet-clone-case4' });
        return { install: await sdkRhachetClone.getOneInstall({ treeDir }) };
      });

      then('the install is null, so the stall cause reads unread', () => {
        expect(result.install).toEqual(null);
      });
    });
  });

  given('[case5] a tree whose rhachet install can not be read', () => {
    when('[t0] its rhachet install is read', () => {
      const result = useThen('it fails loud', async () => {
        // a package.json that is a dir: the manifest read faults, and not as absent
        const treeDir = genTempDir({ slug: 'sdk-rhachet-clone-case5' });
        await fs.mkdir(
          join(treeDir, 'node_modules', 'rhachet', 'package.json'),
          {
            recursive: true,
          },
        );
        const error = await getError(
          sdkRhachetClone.getOneInstall({ treeDir }),
        );
        return { error };
      });

      then(
        'the fault is a malfunction that names the tree, so the stall cause reads unread',
        () => {
          expect(result.error).toBeInstanceOf(MalfunctionError);
          expect(result.error.message).toContain(
            "could not read the tree's rhachet install",
          );
        },
      );
    });
  });

  given('[case6] a tree whose rhachet manifest names no version', () => {
    when('[t0] its rhachet install is read', () => {
      const result = useThen('it fails loud', async () => {
        // a truncated manifest, as a write cut mid-install would leave it
        const treeDir = genTempDir({ slug: 'sdk-rhachet-clone-case6' });
        const dir = join(treeDir, 'node_modules', 'rhachet');
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(join(dir, 'package.json'), '{ "name": "rhach');
        const error = await getError(
          sdkRhachetClone.getOneInstall({ treeDir }),
        );
        return { error };
      });

      then('the fault is a malfunction, never read as no install', () => {
        expect(result.error).toBeInstanceOf(MalfunctionError);
        expect(result.error.message).toContain(
          "could not read the tree's rhachet install",
        );
      });
    });
  });
});
