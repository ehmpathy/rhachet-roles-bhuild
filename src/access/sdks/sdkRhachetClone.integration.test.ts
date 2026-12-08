import { promises as fs } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { genSdkRhachetClone, sdkRhachetClone } from './sdkRhachetClone';

/**
 * .what = a stand-in rhachet cli that prints a fixed json per verb, from files beside it
 * .why = a live clone can not be enrolled from a test (rhachet's depth budget), so the parse of a
 *        story with turns, and of a roster with stamps, runs against a stand-in. the spawn, the
 *        streams, and the exit code are the real `execFile` path
 * .note = the json shapes are rhachet's own, whole, as read off a live `clone get --what story
 *         --output json` and `clone list --output json` on 2026-11-29 (rhachet 1.54.4): a story is
 *         `{ messages, exidsUnreadable, exidsAmbiguous, exidsForeign }`; a roster actor is
 *         `{ exid, brain, roles, clones }`. a real success read needs a live brain, which a test
 *         can not enroll, so [case3] proves the real failure path and this proves the parse
 */
const genStandInCli = async (input: {
  slug: string;
  story: string;
  list: string;
}): Promise<{ bin: string; treeDir: string }> => {
  const dir = genTempDir({ slug: input.slug });
  const bin = join(dir, 'rhachet');
  await fs.writeFile(join(dir, 'story.json'), input.story);
  await fs.writeFile(join(dir, 'list.json'), input.list);
  await fs.writeFile(
    bin,
    [
      '#!/usr/bin/env bash',
      'here="$(dirname "$0")"',
      'printf "%s\\n" "$*" >> "$here/args.log"',
      'case "$1 $2" in',
      '  "clone get") cat "$here/story.json" ;;',
      '  "clone list") cat "$here/list.json" ;;',
      '  *) echo "unknown verb" >&2; exit 2 ;;',
      'esac',
      '',
    ].join('\n'),
  );
  await fs.chmod(bin, 0o755);
  return { bin, treeDir: dir };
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

  given('[case3] the story of a clone that does not exist', () => {
    when('[t0] its story is read', () => {
      const result = useThen('the read fails loud', async () => {
        const treeDir = genTempDir({
          slug: 'sdk-rhachet-clone-case3',
          git: true,
        });
        const error = await getError(
          sdkRhachetClone.getAllStoryTurns({ treeDir, clone: 'nobody' }),
        );
        return { error };
      });

      then(
        'it is a malfunction, the kind the daemon names as an unreadable transcript',
        () => {
          expect(result.error).toBeInstanceOf(MalfunctionError);
          expect(result.error.message).toContain('rhachet clone get exit');
        },
      );
    });
  });

  given('[case4] the rhachet bundle of a tree', () => {
    when('[t0] the tree has no rhachet install', () => {
      const result = useThen('the read claims naught', async () => {
        const treeDir = genTempDir({ slug: 'sdk-rhachet-clone-case4-none' });
        return {
          writtenAt: await sdkRhachetClone.getOneBundleWrittenAt({ treeDir }),
        };
      });

      then('the instant is null', () => {
        expect(result.writtenAt).toEqual(null);
      });
    });

    when('[t1] the tree has bundles of two ages', () => {
      const result = useThen('the read finds the newest', async () => {
        const treeDir = genTempDir({ slug: 'sdk-rhachet-clone-case4-two' });
        const binDir = join(treeDir, 'node_modules', 'rhachet', 'bin');
        await fs.mkdir(binDir, { recursive: true });
        const older = new Date('2026-11-22T10:00:00.000Z');
        const newer = new Date('2026-11-28T10:00:00.000Z');
        for (const [name, at] of [
          ['run.bun.rhachet-roles.bc', older],
          ['run.bun.rhachet-run.bc', newer],
          ['rhachet.sh', new Date('2026-11-29T10:00:00.000Z')],
        ] as const) {
          await fs.writeFile(join(binDir, name), 'bytes');
          await fs.utimes(join(binDir, name), at, at);
        }
        return {
          writtenAt: await sdkRhachetClone.getOneBundleWrittenAt({ treeDir }),
        };
      });

      then(
        'the instant is the newest `.bc` mtime; other files are not read',
        () => {
          expect(result.writtenAt).toEqual('2026-11-28T10:00:00Z');
        },
      );
    });

    when('[t2] the tree is this repo, with its real rhachet install', () => {
      const result = useThen('the read finds a bundle', async () => ({
        writtenAt: await sdkRhachetClone.getOneBundleWrittenAt({
          treeDir: process.cwd(),
        }),
      }));

      then(
        'the instant is a stamp, so the shape of the install was understood',
        () => {
          expect(result.writtenAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
        },
      );
    });

    when(
      '[t3] a bundle faults on stat with a code that is not "absent"',
      () => {
        const result = useThen('the read fails', async () => {
          const treeDir = genTempDir({ slug: 'sdk-rhachet-clone-case4-loop' });
          const binDir = join(treeDir, 'node_modules', 'rhachet', 'bin');
          await fs.mkdir(binDir, { recursive: true });
          // a link to itself: stat faults ELOOP, a real fs fault that is neither absent nor denied
          await fs.symlink(
            'run.bun.rhachet-run.bc',
            join(binDir, 'run.bun.rhachet-run.bc'),
          );
          return {
            error: await getError(
              sdkRhachetClone.getOneBundleWrittenAt({ treeDir }),
            ),
          };
        });

        then(
          'the fault is a MalfunctionError that names the code, so the daemon drops the clause',
          () => {
            expect(result.error).toBeInstanceOf(MalfunctionError);
            expect(result.error.message).toContain(
              'rhachet bundle could not be read (ELOOP)',
            );
          },
        );
      },
    );
  });

  given('[case5] a stand-in rhachet that prints a story and a roster', () => {
    when('[t0] the story has turns in both directions', () => {
      const result = useThen('the story parses', async () => {
        const cli = await genStandInCli({
          slug: 'sdk-rhachet-clone-case5-story',
          story: JSON.stringify({
            messages: [
              {
                direction: 'in',
                text: '🦫🔔 text 07a6b127 from phone://grove=g/tree=t/clone=foreman\n\nhi',
                at: '2026-11-28T10:00:01.250Z',
              },
              { direction: 'out', text: 'on it', at: null },
            ],
            // the three exid lists ride every real story read, so the parse must pass them by
            exidsUnreadable: [],
            exidsAmbiguous: [],
            exidsForeign: [],
          }),
          list: JSON.stringify({ actors: [] }),
        });
        const sdk = genSdkRhachetClone({ bin: cli.bin });
        const turns = await sdk.getAllStoryTurns({
          treeDir: cli.treeDir,
          clone: 'mechanic',
        });
        return {
          turns,
          args: await fs.readFile(join(cli.treeDir, 'args.log'), 'utf8'),
        };
      });

      then('the read asks rhachet for the last 200 turns, as json', () => {
        // .teeth = a whole-story read can overrun the output buffer on a long-lived seat, which
        //          faults the proof; drop the bound to see this go red
        expect(result.args.trim()).toEqual(
          'clone get @:mechanic --what story --tail 200 --output json',
        );
      });

      then(
        'each turn keeps its direction and text; its stamp keeps its ms',
        () => {
          // the ms survive the cast, so a turn and the say start compare to the ms
          expect(result.turns).toEqual([
            {
              direction: 'in',
              text: '🦫🔔 text 07a6b127 from phone://grove=g/tree=t/clone=foreman\n\nhi',
              at: '2026-11-28T10:00:01.250Z',
            },
            { direction: 'out', text: 'on it', at: null },
          ]);
        },
      );
    });

    when('[t1] the story is a shape this sdk does not know', () => {
      const result = useThen('the read fails loud', async () => {
        const cli = await genStandInCli({
          slug: 'sdk-rhachet-clone-case5-shape',
          story: JSON.stringify({ turns: [] }),
          list: JSON.stringify({ actors: [] }),
        });
        const sdk = genSdkRhachetClone({ bin: cli.bin });
        const error = await getError(
          sdk.getAllStoryTurns({ treeDir: cli.treeDir, clone: 'mechanic' }),
        );
        return { error };
      });

      then(
        'it is a malfunction that names the unknown shape, never an empty story',
        () => {
          expect(result.error).toBeInstanceOf(MalfunctionError);
          expect(result.error.message).toContain(
            'rhachet clone get printed an unknown shape',
          );
        },
      );
    });

    when(
      '[t2] the roster carries spawn stamps, one absent and one not a stamp',
      () => {
        const result = useThen('the roster parses', async () => {
          const cli = await genStandInCli({
            slug: 'sdk-rhachet-clone-case5-list',
            story: JSON.stringify({ messages: [] }),
            list: JSON.stringify({
              actors: [
                {
                  // the actor fields a real roster carries beside its clones
                  exid: 'actor.via.repo=ambient',
                  brain: 'claude',
                  roles: ['mechanic'],
                  clones: [
                    {
                      serial: 'aaaa1111',
                      slug: 'mechanic',
                      reachState: 'LIVE',
                      spawnedAt: '2026-11-22T10:00:00.000Z',
                    },
                    { serial: 'bbbb2222', slug: null, reachState: 'DEAF' },
                    {
                      serial: 'cccc3333',
                      slug: 'foreman',
                      reachState: 'LIVE',
                      spawnedAt: 'not a stamp',
                    },
                  ],
                },
              ],
            }),
          });
          const sdk = genSdkRhachetClone({ bin: cli.bin });
          return { clones: await sdk.getAllClones({ treeDir: cli.treeDir }) };
        });

        then('a stamp is cast; an absent or unreadable one is null', () => {
          expect(result.clones).toEqual([
            {
              serial: 'aaaa1111',
              slug: 'mechanic',
              reachState: 'LIVE',
              spawnedAt: '2026-11-22T10:00:00Z',
            },
            {
              serial: 'bbbb2222',
              slug: null,
              reachState: 'DEAF',
              spawnedAt: null,
            },
            {
              serial: 'cccc3333',
              slug: 'foreman',
              reachState: 'LIVE',
              spawnedAt: null,
            },
          ]);
        });
      },
    );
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
});
