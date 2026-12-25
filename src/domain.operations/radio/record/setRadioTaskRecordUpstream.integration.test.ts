import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { genTempDir, given, then, useBeforeAll, useThen, when } from 'test-fns';

import { daoRadioTaskRecord } from '@src/access/daos/daoRadioTaskRecord';
import { RadioChannel } from '@src/domain.objects/RadioChannel';
import { RadioTaskRecordStatus } from '@src/domain.objects/RadioTaskRecordStatus';
import { RadioTaskRepo } from '@src/domain.objects/RadioTaskRepo';
import { shx } from '@src/infra/shell/shx';

import { genRadioDrainDeadline } from './genRadioDrainDeadline';
import { setRadioTaskRecordAmended } from './setRadioTaskRecordAmended';
import { setRadioTaskRecordFromPush } from './setRadioTaskRecordFromPush';
import { setRadioTaskRecordsDrainedByPush } from './setRadioTaskRecordsDrainedByPush';
import { setRadioTaskRecordUpstream } from './setRadioTaskRecordUpstream';

/**
 * .what = a push of the sandpine lesson task, with a given body
 * .why = the same identity (repo, title) twice, with two bodies, is a re-push
 */
const genPush = (input: { repo: RadioTaskRepo; description: string }) => ({
  repo: input.repo,
  via: RadioChannel.OS_FILEOPS,
  auth: null,
  idem: null,
  title: 'book-a-lesson reminder',
  description: input.description,
  exid: null,
  status: null,
  promise: null,
});

/**
 * .what = a drain deadline far off, as a drain's lock would hand this op
 * .why = these cases call the op direct, outside a lock, and no case nears the deadline
 */
const drainDeadline = genRadioDrainDeadline({
  lease: { milliseconds: 5 * 60_000 },
});

describe('setRadioTaskRecordUpstream', () => {
  // a unique os.fileops target per run; the os.fileops store lives under the real home
  const repo = new RadioTaskRepo({
    owner: 'recorder-repush',
    name: `repo-${Date.now()}`,
  });
  afterAll(() =>
    fs.rmSync(path.join(os.homedir(), 'git', '.radio', repo.owner), {
      recursive: true,
      force: true,
    }),
  );

  given(
    '[case1] a record the drain read, then re-pushed with a new body before it settles',
    () => {
      const scene = useBeforeAll(async () => {
        const cwd = genTempDir({ slug: 'radio-repush-mid-drain', git: true });
        const homeDir = genTempDir({ slug: 'radio-repush-mid-drain-home' });
        fs.mkdirSync(path.join(cwd, '.meter'), { recursive: true });
        fs.writeFileSync(
          path.join(cwd, '.meter', 'radio.uses.jsonc'),
          JSON.stringify({ state: 'allowed' }),
        );
        const dir = path.join(cwd, '.behavior', '.radio');
        const context = { cwd, homeDir, env: process.env, shx, drainDeadline };

        // the drain reads this copy
        const { record: read } = setRadioTaskRecordFromPush(
          { push: genPush({ repo, description: 'remind the surfer' }) },
          { dir, cwd },
        );

        // a re-push lands while that copy is in flight
        setRadioTaskRecordFromPush(
          {
            push: genPush({
              repo,
              description: 'remind the surfer, and pack a wetsuit',
            }),
          },
          { dir, cwd },
        );
        return { cwd, dir, context, read };
      });

      when('[t0] the drain settles the copy it sent', () => {
        const result = useThen('it settles', async () => {
          const fate = await setRadioTaskRecordUpstream(
            { record: scene.read, dir: scene.dir },
            scene.context,
          );
          return {
            fate,
            onDisk: daoRadioTaskRecord.get.one.byUnique({
              dir: scene.dir,
              key: scene.read.key,
            }),
          };
        });

        then('the fate reads held, as the record on disk stands', () => {
          expect(result.fate.fate).toEqual('held');
          expect(result.fate.record.recordStatus).toEqual(
            RadioTaskRecordStatus.QUEUED,
          );
          expect(result.fate.record.description).toEqual(
            'remind the surfer, and pack a wetsuit',
          );
          expect(
            result.fate.fate === 'held' ? result.fate.detail : null,
          ).toContain('a re-push rewrote this record');
        });

        then('the re-pushed body is kept on disk, not overwritten', () => {
          expect(result.onDisk?.description).toEqual(
            'remind the surfer, and pack a wetsuit',
          );
        });

        then('the re-pushed body stays queued, owed a send', () => {
          expect(result.onDisk?.recordStatus).toEqual(
            RadioTaskRecordStatus.QUEUED,
          );
        });
      });

      when('[t1] the re-push drains, behind the first drain', () => {
        const result = useThen('it drains', async () => {
          const record = daoRadioTaskRecord.get.one.byUnique({
            dir: scene.dir,
            key: scene.read.key,
          });
          const drained = await setRadioTaskRecordsDrainedByPush(
            { record: record!, dir: scene.dir, authTyped: null },
            scene.context,
          );
          return {
            drained,
            onDisk: daoRadioTaskRecord.get.one.byUnique({
              dir: scene.dir,
              key: scene.read.key,
            }),
          };
        });

        then('the re-pushed body is sent and settled', () => {
          expect(result.drained.pushed.fate).toEqual('delivered');
          expect(result.onDisk?.recordStatus).toEqual(
            RadioTaskRecordStatus.DELIVERED,
          );
          expect(result.onDisk?.description).toEqual(
            'remind the surfer, and pack a wetsuit',
          );
        });
      });
    },
  );

  given(
    '[case2] a record whose auth faults, re-pushed with a new body before it settles',
    () => {
      const scene = useBeforeAll(async () => {
        const cwd = genTempDir({ slug: 'radio-repush-auth-fault', git: true });
        const homeDir = genTempDir({ slug: 'radio-repush-auth-fault-home' });
        fs.mkdirSync(path.join(cwd, '.meter'), { recursive: true });
        fs.writeFileSync(
          path.join(cwd, '.meter', 'radio.uses.jsonc'),
          JSON.stringify({ state: 'allowed' }),
        );
        const dir = path.join(cwd, '.behavior', '.radio');
        const context = { cwd, homeDir, env: process.env, shx, drainDeadline };

        // the drain reads this copy, whose auth mode no grammar knows
        const { record: read } = setRadioTaskRecordFromPush(
          {
            push: {
              ...genPush({ repo, description: 'count the wetsuits' }),
              title: 'wetsuit inventory count',
              via: RadioChannel.GH_ISSUES,
              auth: 'some-unknown-mode',
            },
          },
          { dir, cwd },
        );

        // a re-push lands while that copy is in flight
        setRadioTaskRecordFromPush(
          {
            push: {
              ...genPush({
                repo,
                description: 'count the wetsuits, and the rash guards',
              }),
              title: 'wetsuit inventory count',
              via: RadioChannel.GH_ISSUES,
              auth: 'some-unknown-mode',
            },
          },
          { dir, cwd },
        );
        return { dir, context, read };
      });

      when('[t0] the drain settles the copy it tried', () => {
        const result = useThen('it settles', async () => {
          const fate = await setRadioTaskRecordUpstream(
            { record: scene.read, dir: scene.dir },
            scene.context,
          );
          return {
            fate,
            onDisk: daoRadioTaskRecord.get.one.byUnique({
              dir: scene.dir,
              key: scene.read.key,
            }),
          };
        });

        then('the fate names the re-push, never the old copy fault', () => {
          expect(result.fate.fate).toEqual('held');
          expect(
            result.fate.fate === 'held' ? result.fate.detail : null,
          ).toContain('a re-push rewrote this record');
        });

        then(
          'the re-pushed request is kept on disk, its fate untouched',
          () => {
            expect(result.onDisk?.description).toEqual(
              'count the wetsuits, and the rash guards',
            );
            expect(result.onDisk?.reason).toEqual(null);
          },
        );
      });
    },
  );

  given(
    '[case3] a record whose typed shell auth stalls past its derive cap, far from the drain deadline',
    () => {
      const scene = useBeforeAll(async () => {
        const cwd = genTempDir({ slug: 'radio-auth-derive-stall', git: true });
        const homeDir = genTempDir({ slug: 'radio-auth-derive-stall-home' });
        fs.mkdirSync(path.join(cwd, '.meter'), { recursive: true });
        fs.writeFileSync(
          path.join(cwd, '.meter', 'radio.uses.jsonc'),
          JSON.stringify({ state: 'allowed' }),
        );
        const dir = path.join(cwd, '.behavior', '.radio');
        const { record } = setRadioTaskRecordFromPush(
          {
            push: {
              ...genPush({ repo, description: 'count the board rentals' }),
              title: 'board rental count',
              via: RadioChannel.GH_ISSUES,
            },
          },
          { dir, cwd },
        );

        // the human typed a shell auth on this drain; it waits as on a hardware prompt
        const context = {
          cwd,
          homeDir,
          env: process.env,
          shx,
          drainDeadline,
          drainAuthDeriveCap: { milliseconds: 500 },
          authOverride: 'as-robot:shx(sleep 5 && echo ghp_stubToken000)',
        };
        return { dir, context, record };
      });

      when('[t0] the drain reaches it', () => {
        const result = useThen('it settles', async () => {
          const startedMs = Date.now();
          const fate = await setRadioTaskRecordUpstream(
            { record: scene.record, dir: scene.dir },
            scene.context,
          );
          return {
            fate,
            elapsedMs: Date.now() - startedMs,
            onDisk: daoRadioTaskRecord.get.one.byUnique({
              dir: scene.dir,
              key: scene.record.key,
            }),
          };
        });

        then(
          'it is set aside as its own auth fault, never "spent its send budget"',
          () => {
            expect(result.fate.fate).toEqual('held');
            if (result.fate.fate !== 'held') throw new Error('not held');
            expect(result.fate.halt).toEqual(false);
            expect(result.fate.detail).toContain('auth derive did not finish');
            expect(result.fate.detail).not.toContain('send budget');
          },
        );

        then(
          'the record holds upstream:auth on disk, so its fix line shows',
          () => {
            expect(result.onDisk?.recordStatus).toEqual(
              RadioTaskRecordStatus.QUEUED,
            );
            expect(result.onDisk?.reason).toEqual('upstream:auth');
          },
        );

        then('it costs the cap, not the stall', () => {
          expect(result.elapsedMs).toBeLessThan(4_000);
        });
      });
    },
  );

  /**
   * .what = the clamp: a text record into a public repo sends no request without its promise
   * .why = a task text sent to a public repo cannot be taken back; the gate must sit before the
   *        request, so the transport never sees an unvouched create or edit
   */
  given(
    '[case4] the clamp: a text record into a public repo, with and without its promise',
    () => {
      const pathPrior = process.env.PATH;
      const stubDir = genTempDir({ slug: 'radio-promise-clamp-stub-gh' });
      const repoPublic = new RadioTaskRepo({
        owner: 'sandpine',
        name: 'spot-forecast-widget',
      });
      beforeAll(() => {
        fs.writeFileSync(path.join(stubDir, 'gh'), STUB_GH_CLAMP, {
          mode: 0o755,
        });
        process.env.STUB_GH_DIR = stubDir;
        process.env.PATH = `${stubDir}:${pathPrior}`;
        process.env.RADIO_PROMISE_CLAMP_TOKEN = 'ghp_promiseClampTokenStub0000';
      });
      afterAll(() => {
        process.env.PATH = pathPrior;
      });

      /**
       * .what = the gh calls of one verb the stub saw
       */
      const getCallsOf = (input: { verb: string }): string[] => {
        const file = path.join(stubDir, 'calls.log');
        if (!fs.existsSync(file)) return [];
        return fs
          .readFileSync(file, 'utf8')
          .split('\n')
          .filter((line) => line.startsWith(`${input.verb} `));
      };

      const scene = useBeforeAll(async () => {
        const cwd = genTempDir({ slug: 'radio-promise-clamp', git: true });
        const homeDir = genTempDir({ slug: 'radio-promise-clamp-home' });
        fs.mkdirSync(path.join(cwd, '.meter'), { recursive: true });
        fs.writeFileSync(
          path.join(cwd, '.meter', 'radio.uses.jsonc'),
          JSON.stringify({ state: 'allowed' }),
        );
        const dir = path.join(cwd, '.behavior', '.radio');
        const context = { cwd, homeDir, env: process.env, shx, drainDeadline };
        const { record } = setRadioTaskRecordFromPush(
          {
            push: {
              ...genPush({
                repo: repoPublic,
                description: 'the swell widget reads stale after noon',
              }),
              title: 'swell widget reads stale',
              via: RadioChannel.GH_ISSUES,
              auth: 'as-robot:env(RADIO_PROMISE_CLAMP_TOKEN)',
            },
          },
          { dir, cwd },
        );
        return { dir, context, record };
      });

      when('[t0] the drain reaches it with no promise', () => {
        const result = useThen('it holds', async () => {
          const fate = await setRadioTaskRecordUpstream(
            { record: scene.record, dir: scene.dir },
            scene.context,
          );
          return {
            fate,
            onDisk: daoRadioTaskRecord.get.one.byUnique({
              dir: scene.dir,
              key: scene.record.key,
            }),
            reads: getCallsOf({ verb: 'repo view' }).length,
            creates: getCallsOf({ verb: 'issue create' }).length,
            edits: getCallsOf({ verb: 'issue edit' }).length,
          };
        });

        then('the visibility is read, once', () => {
          expect(result.reads).toEqual(1);
        });

        then('no create and no edit request reaches the transport', () => {
          expect(result.creates).toEqual(0);
          expect(result.edits).toEqual(0);
        });

        then('the record is held QUEUED for its promise', () => {
          expect(result.fate.fate).toEqual('held');
          expect(result.onDisk?.recordStatus).toEqual(
            RadioTaskRecordStatus.QUEUED,
          );
          expect(result.onDisk?.reason).toEqual('public-repo:unpromised');
        });
      });

      when('[t1] the drain reaches it again, once vouched for', () => {
        const result = useThen('it sends', async () => {
          const { after } = await setRadioTaskRecordAmended(
            {
              key: scene.record.key,
              auth: null,
              description: null,
              promise: 'task-to-public-repo-is-anonymized',
            },
            { cwd: scene.context.cwd },
          );
          const fate = await setRadioTaskRecordUpstream(
            { record: after, dir: scene.dir },
            scene.context,
          );
          return {
            fate,
            creates: getCallsOf({ verb: 'issue create' }).length,
          };
        });

        then('exactly one create request reaches the transport', () => {
          expect(result.creates).toEqual(1);
        });

        then('the record is delivered', () => {
          expect(result.fate.fate).toEqual('delivered');
        });
      });
    },
  );
});

/**
 * .mock = the gh cli, via a stub `gh` first on PATH
 * .why  = the clamp counts the requests that reach the transport; a public repo that a test can
 *         create issues in on demand would leak test text to the world, the very harm under test
 * .real = src/access/daos/daoRadioTask/getOneGhRepoVisibility.integration.test.ts reads the real
 *         demo repo's visibility; skill.radio.task.push.via-gh-issues creates real issues
 * .note = the stub token is a marker, never a credential: no call it carries reaches github
 */
const STUB_GH_CLAMP = `#!/usr/bin/env bash
echo "$1 $2 $3" >> "$STUB_GH_DIR/calls.log"
case "$1 $2" in
  "api user") echo "stubbot" ;;
  "repo view") echo '{"visibility":"PUBLIC"}' ;;
  "issue list") echo "[]" ;;
  "issue create")
    n="$(cat "$STUB_GH_DIR/seq" 2>/dev/null || echo 700)"; n=$((n + 1)); echo "$n" > "$STUB_GH_DIR/seq"
    echo "https://github.com/stub/stub/issues/$n" ;;
  *) echo "stub gh: unexpected call: $*" >&2; exit 1 ;;
esac
`;
