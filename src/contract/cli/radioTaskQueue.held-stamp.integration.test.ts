import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { genTempDir, given, then, useBeforeAll, useThen, when } from 'test-fns';

import { daoRadioTaskRecord } from '@src/access/daos/daoRadioTaskRecord';

import { cliRadioTaskPush } from './radioTaskPush';
import { cliRadioTaskQueue } from './radioTaskQueue';

/**
 * .what = clamps the queued-record stamp: a queued record names its owner (`ownerSeat`), keeps its
 *         age beside it (`.held/<key>.json` → `heldAt`), and `radio.task.queue set --awaiting-human
 *         <who> --ask <ref>` records the human it waits on and the ask sent to them
 * .why = a queued record with no owner and no age cannot be told fresh from stale, so no reminder can
 *        wake the seat that owns it; the stop reminder reads these fields
 *
 * .note = ported from the pioneer suite of the record stamp, with two decisions named in the pr:
 *         the age lives in a self-ignored sidecar, never in the tracked record
 *         (rule.forbid.timestamps-in-tracked-files); and a push with no seat env queues with
 *         `ownerSeat: null`, never a refusal (a human at a terminal names no seat)
 * .note = each case runs in a temp project with no route bind, so records land in .behavior/.radio,
 *         under a temp HOME with no radio.uses config: the gate is shut, every push queues, and no
 *         network is touched
 */

// the seat env vars a run may name; the runner's own are never passed through
const SEAT_ENV_NAMES = [
  'ROUTE_OWNER_SEAT',
  'ROUTEWORK_SEAT',
  'RHACHET_CLONE_SERIAL',
];

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

const genScene = (input: { slug: string }) => {
  const cwd = genTempDir({ slug: `queue-stamp-${input.slug}`, git: true });
  const homeDir = genTempDir({ slug: `queue-stamp-${input.slug}-home` });
  const dir = path.join(cwd, '.behavior', '.radio');

  // run one cli in the scene, with only the seat env this run names
  const run = async (run: {
    cli: () => Promise<void>;
    argvTail: string[];
    seat: Record<string, string>;
  }): Promise<{ stdout: string; exitCode: number; error: Error | null }> => {
    const argvBefore = process.argv;
    const envBefore = process.env;
    const cwdBefore = process.cwd();
    const exitCodeBefore = process.exitCode;
    const lines: string[] = [];
    const logSpy = jest
      .spyOn(console, 'log')
      .mockImplementation((...args: unknown[]) => {
        lines.push(args.map((a) => String(a)).join(' ')); // .note = deliberate mutation: the spy's capture buffer
      });
    const envNext: NodeJS.ProcessEnv = {
      ...Object.fromEntries(
        Object.entries(envBefore).filter(
          ([name]) => !SEAT_ENV_NAMES.includes(name),
        ),
      ),
      HOME: homeDir,
    };
    process.argv = ['node', ...run.argvTail];
    process.env = { ...envNext, ...run.seat };
    process.exitCode = 0;
    process.chdir(cwd);
    try {
      const error = await run.cli().then(
        () => null,
        (thrown: unknown) => {
          if (thrown instanceof Error) return thrown;
          throw thrown;
        },
      );
      return {
        stdout: lines.join('\n'),
        exitCode: Number(process.exitCode ?? 0),
        error,
      };
    } finally {
      process.argv = argvBefore;
      process.env = envBefore;
      process.exitCode = exitCodeBefore;
      process.chdir(cwdBefore);
      logSpy.mockRestore();
    }
  };

  const push = (push: { title: string; seat: Record<string, string> }) =>
    run({
      cli: cliRadioTaskPush,
      argvTail: [
        '--via',
        'gh.issues',
        '--into',
        'sandpine/svc-lessons',
        '--title',
        push.title,
        '--description',
        `a fixture task: ${push.title}`,
      ],
      seat: push.seat,
    });
  const queue = (queue: { argvTail: string[]; seat: Record<string, string> }) =>
    run({ cli: cliRadioTaskQueue, argvTail: queue.argvTail, seat: queue.seat });

  // every record file in the dir, raw, so the test reads exactly what is on disk
  const records = (): Array<Record<string, unknown>> =>
    fs.existsSync(dir)
      ? fs
          .readdirSync(dir)
          .filter((file) => /^record\..*\.json$/.test(file))
          .map((file) =>
            JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8')),
          )
      : [];
  const heldAt = (ref: { key: string }): string | null =>
    daoRadioTaskRecord.get.heldAt({ dir, key: ref.key });

  return { cwd, dir, push, queue, records, heldAt };
};

describe('radio.task.queue — a queued record names who queued it and how long it has waited', () => {
  given(
    '[case1] a push queued at the shut gate, from a seat that names itself (ROUTEWORK_SEAT)',
    () => {
      const scene = useBeforeAll(async () => genScene({ slug: 'c1' }));

      when('[t0] the push runs', () => {
        const result = useThen('it queues', async () => {
          const t0 = Date.now();
          const pushed = await scene.push({
            title: 'book-a-lesson reminder',
            seat: { ROUTEWORK_SEAT: 'seat1' },
          });
          return { t0, pushed, t1: Date.now() };
        });

        then('the push queues, as the stock contract says (exit 2)', () => {
          expect(result.pushed.error).toBeNull();
          expect(result.pushed.exitCode).toEqual(2);
        });

        then('the record names ownerSeat and carries no clock', () => {
          const [record, ...rest] = scene.records();
          expect(rest).toEqual([]);
          expect(record!.recordStatus).toEqual('QUEUED');
          expect(record!.ownerSeat).toEqual('seat1');
          expect(record).not.toHaveProperty('heldAt');
          expect(JSON.stringify(record)).not.toMatch(/T\d{2}:\d{2}:\d{2}/);
        });

        then(
          'the age sidecar has heldAt, iso, at the moment of the push',
          () => {
            const key = String(scene.records()[0]!.key);
            const at = scene.heldAt({ key });
            expect(at).toMatch(ISO);
            expect(Date.parse(at!)).toBeGreaterThanOrEqual(result.t0 - 1000);
            expect(Date.parse(at!)).toBeLessThanOrEqual(result.t1 + 1000);
          },
        );

        then(
          'the record and its age file read as a reviewer sees them in a diff',
          () => {
            const [record] = scene.records();
            const at = scene.heldAt({ key: String(record!.key) });
            expect({
              record,
              ageFile: { heldAt: at?.replace(ISO, '<iso instant>') },
            }).toMatchSnapshot();
          },
        );

        then('git sees no sidecar: the age dir ignores itself', () => {
          const status = execFileSync(
            'git',
            ['status', '--porcelain', '--untracked-files=all'],
            { cwd: scene.cwd, encoding: 'utf-8' },
          );
          expect(status).toContain('record.');
          expect(status).not.toContain('.held/');
        });
      });
    },
  );

  given(
    '[case2] the seat reads: ROUTE_OWNER_SEAT first, else the first segment of RHACHET_CLONE_SERIAL',
    () => {
      when('[t0] a push runs with each', () => {
        const result = useThen('both queue', async () => {
          const byRoute = genScene({ slug: 'c2-route' });
          await byRoute.push({
            title: 'owner by route',
            seat: { ROUTE_OWNER_SEAT: 'routeseat', ROUTEWORK_SEAT: 'seat1' },
          });
          const bySerial = genScene({ slug: 'c2-serial' });
          await bySerial.push({
            title: 'owner by serial',
            seat: { RHACHET_CLONE_SERIAL: 'cloneseat-1234-abcd' },
          });
          return {
            byRoute: byRoute.records()[0]!,
            bySerial: bySerial.records()[0]!,
          };
        });

        then('the owner is the seat each names', () => {
          expect(result.byRoute.ownerSeat).toEqual('routeseat');
          expect(result.bySerial.ownerSeat).toEqual('cloneseat');
        });
      });
    },
  );

  given(
    '[case3] a queued record pushed again, later, from another seat',
    () => {
      const scene = useBeforeAll(async () => genScene({ slug: 'c3' }));

      when('[t0] the re-push runs', () => {
        const result = useThen('it queues again', async () => {
          await scene.push({
            title: 'queued twice',
            seat: { ROUTEWORK_SEAT: 'seat1' },
          });
          const first = scene.records()[0]!;
          const firstAt = scene.heldAt({ key: String(first.key) });
          await new Promise((done) => setTimeout(done, 1100));
          const repushed = await scene.push({
            title: 'queued twice',
            seat: { ROUTEWORK_SEAT: 'seat2' },
          });
          const second = scene.records()[0]!;
          return {
            repushed,
            firstAt,
            second,
            secondAt: scene.heldAt({ key: String(second.key) }),
          };
        });

        then(
          'the age reads from the first queue, and the owner is the first seat',
          () => {
            expect(result.repushed.exitCode).toEqual(2);
            expect(result.secondAt).toEqual(result.firstAt);
            expect(result.second.ownerSeat).toEqual('seat1');
          },
        );
      });
    },
  );

  given(
    '[case4] a push queued with no seat env (a human at a terminal)',
    () => {
      const scene = useBeforeAll(async () => genScene({ slug: 'c4' }));

      when('[t0] the push runs', () => {
        const result = useThen('it queues', async () =>
          scene.push({ title: 'no owner', seat: {} }),
        );

        then('it queues as the stock push does: exit 2, no error', () => {
          expect(result.error).toBeNull();
          expect(result.exitCode).toEqual(2);
        });

        then('the record names ownerSeat null, and its age is on file', () => {
          const [record] = scene.records();
          expect(record!.ownerSeat).toBeNull();
          expect(scene.heldAt({ key: String(record!.key) })).toMatch(ISO);
        });
      });
    },
  );

  given('[case5] a queued record whose next act is a human', () => {
    const scene = useBeforeAll(async () => {
      const one = genScene({ slug: 'c5' });
      await one.push({
        title: 'waits on a human',
        seat: { ROUTEWORK_SEAT: 'seat1' },
      });
      const before = one.records()[0]!;
      return {
        ...one,
        before,
        beforeAt: one.heldAt({ key: String(before.key) }),
      };
    });

    when('[t0] queue set names --awaiting-human with no --ask', () => {
      const result = useThen('it is refused', async () =>
        scene.queue({
          argvTail: [
            'set',
            '--uuid',
            String(scene.before.key),
            '--awaiting-human',
            'commander',
          ],
          seat: { ROUTEWORK_SEAT: 'seat1' },
        }),
      );

      then('it is refused as a constraint whose fix names --ask', () => {
        expect(result.error?.message).toContain(
          '--awaiting-human commander needs --ask <ref>',
        );
        expect(
          result.error?.message.replace(
            new RegExp(String(scene.before.key), 'g'),
            '<key>',
          ),
        ).toMatchSnapshot();
      });

      then('the record is unchanged', () => {
        expect(scene.records()[0]).toEqual(scene.before);
      });
    });

    when('[t1] queue set names --ask with no --awaiting-human', () => {
      const result = useThen('it is refused', async () =>
        scene.queue({
          argvTail: [
            'set',
            '--uuid',
            String(scene.before.key),
            '--ask',
            'bulletin:x',
          ],
          seat: { ROUTEWORK_SEAT: 'seat1' },
        }),
      );

      then(
        'it is refused as a constraint whose fix names --awaiting-human',
        () => {
          expect(result.error?.message).toContain(
            '--ask bulletin:x needs --awaiting-human <who>',
          );
          expect(
            result.error?.message.replace(
              new RegExp(String(scene.before.key), 'g'),
              '<key>',
            ),
          ).toMatchSnapshot();
          expect(scene.records()[0]).toEqual(scene.before);
        },
      );
    });

    when('[t2] queue set names a blank --awaiting-human', () => {
      const result = useThen('it is refused', async () =>
        scene.queue({
          argvTail: [
            'set',
            '--uuid',
            String(scene.before.key),
            '--awaiting-human',
            ' ',
            '--ask',
            'bulletin:x',
          ],
          seat: { ROUTEWORK_SEAT: 'seat1' },
        }),
      );

      then('it is refused, and the record is unchanged', () => {
        expect(result.error?.message).toContain('--awaiting-human is empty');
        expect(
          result.error?.message.replace(
            new RegExp(String(scene.before.key), 'g'),
            '<key>',
          ),
        ).toMatchSnapshot();
        expect(scene.records()[0]).toEqual(scene.before);
      });
    });

    when('[t3] queue set names a blank --ask', () => {
      const result = useThen('it is refused', async () =>
        scene.queue({
          argvTail: [
            'set',
            '--uuid',
            String(scene.before.key),
            '--awaiting-human',
            'commander',
            '--ask',
            ' ',
          ],
          seat: { ROUTEWORK_SEAT: 'seat1' },
        }),
      );

      then('it is refused, and the record is unchanged', () => {
        expect(result.error?.message).toContain('--ask is empty');
        expect(
          result.error?.message.replace(
            new RegExp(String(scene.before.key), 'g'),
            '<key>',
          ),
        ).toMatchSnapshot();
        expect(scene.records()[0]).toEqual(scene.before);
      });
    });

    when(
      '[t4] queue set --awaiting-human commander --ask <ref> runs, from another seat',
      () => {
        const result = useThen('it amends', async () =>
          scene.queue({
            argvTail: [
              'set',
              '--uuid',
              String(scene.before.key),
              '--awaiting-human',
              'commander',
              '--ask',
              'bulletin:grant-issues-write',
            ],
            seat: { ROUTEWORK_SEAT: 'seat2' },
          }),
        );

        then('it exits 0 and the output names both changes', () => {
          expect(result.error).toBeNull();
          expect(result.exitCode).toEqual(0);
          expect(result.stdout).toContain('waits on: none → commander');
          expect(result.stdout).toContain(
            'ask: none → bulletin:grant-issues-write',
          );
        });

        then('the output matches the snapshot', () => {
          expect(
            result.stdout.replace(
              new RegExp(String(scene.before.key), 'g'),
              '<key>',
            ),
          ).toMatchSnapshot();
        });

        then('the record has both fields; its owner and age are kept', () => {
          const after = scene.records()[0]!;
          expect(after.recordStatus).toEqual('QUEUED');
          expect(after.awaitingHuman).toEqual('commander');
          expect(after.askRef).toEqual('bulletin:grant-issues-write');
          expect(after.ownerSeat).toEqual('seat1');
          expect(scene.heldAt({ key: String(after.key) })).toEqual(
            scene.beforeAt,
          );
        });
      },
    );
  });
});
