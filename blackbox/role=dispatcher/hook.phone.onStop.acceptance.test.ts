import { spawnSync } from 'child_process';
import fs from 'fs';
import { ConstraintError } from 'helpful-errors';
import { now } from 'iso-time';
import os from 'os';
import path, { basename } from 'path';
import { genTempDir, given, then, useBeforeAll, useThen, when } from 'test-fns';
import { z } from 'zod';

import {
  genConsumerRepo,
  genRhachetStubBin,
  getRepoClaudeHooksOfManifest,
  type RhachetStubClone,
  runRolesInit,
  sanitizeOutput,
} from '../.test/infra';

/**
 * .what = acceptance tests for the dispatcher's onStop phone hook, run as claude runs it
 * .why = each QUEUED text for a seat must be told, or named with why not; a stop that ends quiet
 *        while texts wait reads as "no texts". this drives the built hook through rhachet's own
 *        hooks.dispatch at the budget the role declares (30s), so a slow roster that would have
 *        been killed, a fault that would have exited 0, and a seat it could not name each show
 *
 * .mock = the roster read alone: `rhachet clone list`, via a stub bin bound through
 *         PHONE_RHACHET_BIN. the dispatcher, the hook, the mailbox, the ledger, and the bundle
 *         (this repo's real `node_modules/rhachet/bin/*.bc`, linked per scene) are all real
 * .why  = the journeys under test turn on roster facts a real rhachet can not be made to show
 *         here: a read slower than the hook budget, a failed read, a slugless clone with a spawn
 *         instant before the bundle. and a live clone can not be enrolled from inside one (rhachet's
 *         enroll depth budget), so a real roster here is always empty
 * .real = `src/access/sdks/sdkRhachetClone.integration.test.ts`: the real rhachet cli (an empty
 *         roster, a failed say), and `[case5]`, a captured real `clone list --output json`
 *         response through the same parse
 */
jest.setTimeout(600_000);

/**
 * .what = the hook's budget and command, as the dispatcher role declares them
 * .note = `[case0]` proves `rhachet roles init` writes exactly these into the consumer's manifest,
 *         so the hand-built manifest every later case runs through is the one claude reads
 */
const HOOK_TIMEOUT_SECONDS = 30;
const HOOK_COMMAND =
  "node -e \"import('rhachet-roles-bhuild/cli').then(m => m.cli.phoneNotifications())\" -- get --when hook.onStop";

const SERIAL_SLUGLESS = '4c1e8b27-6a0f-4e15-a6c3-71f20e4d9c05';
const SERIAL_MECHANIC = '9a2d7c11-3b4e-4e15-a6c3-71f20e4d9c06';
const SERIAL_STRAY = 'ffffffff-0000-4000-8000-0000000000ff';

/**
 * .what = the path of one text record in a seat's mailbox
 */
const getTextPath = (input: {
  repoDir: string;
  seat: string;
  ordinal: number;
}): string =>
  path.join(
    input.repoDir,
    '.agent/.cache/repo=bhuild/role=dispatcher/skill=phone.text',
    `clone=${input.seat}`,
    `text.${String(input.ordinal).padStart(4, '0')}.in.json`,
  );

/**
 * .what = one QUEUED `in` text, written into a seat's mailbox as a sender's daemon writes it
 * .why = no daemon runs here, so the text waits for the stop alone to tell or to name
 */
const genQueuedText = (input: {
  repoDir: string;
  seat: string;
  ordinal: number;
  uuid: string;
  from: string;
  what: string;
}): void => {
  const file = getTextPath(input);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    JSON.stringify({
      v: 1,
      uuid: input.uuid,
      way: 'in',
      group: null,
      re: null,
      from: `phone://grove=bert-laptop/tree=notebook/clone=${input.from}`,
      to: `phone://grove=bert-laptop/tree=${basename(input.repoDir)}/clone=${input.seat}`,
      what: input.what,
      status: 'QUEUED',
      reason: null,
    }),
  );
};

/**
 * .what = the status a seat's text record now carries
 */
const getTextStatus = (input: {
  repoDir: string;
  seat: string;
  ordinal: number;
}): string =>
  schemaOfTextStatus.parse(
    JSON.parse(fs.readFileSync(getTextPath(input), 'utf8')),
  ).status;

const schemaOfTextStatus = z.object({ status: z.string() });

/**
 * .what = runs the onStop phone hook through rhachet's hooks.dispatch, as claude runs a Stop
 * .why = the dispatcher owns the budget (TERM at 30s, counted as exit 124) and the merge of each
 *        rule's exit 2 + stderr into what claude reads; a hook that passes alone may still be
 *        killed or muted there
 */
const runStopViaDispatch = (input: {
  repoDir: string;
  env: Record<string, string>;
  payload: Record<string, string | boolean>; // a well-formed stop sends session_id + stop_hook_active
  cwd?: string; // where claude runs the stop; the repo by default
}): { exitCode: number; stderr: string; seconds: number } => {
  const dir = genTempDir({ slug: 'phone-onstop-manifest' });
  const manifest = path.join(dir, 'hooks.dispatch.manifest');
  const command = HOOK_COMMAND;
  const entry = [
    'Stop',
    '*',
    String(HOOK_TIMEOUT_SECONDS),
    'repo=bhuild/role=dispatcher',
    'foreign',
    '',
    '',
    '',
    command,
    '',
  ].join('\x1f');
  fs.writeFileSync(
    manifest,
    `# rhachet hooks.dispatch manifest v1 — written by a test\n${entry}\n`,
  );
  const began = Date.now();
  const ran = spawnSync(
    'bash',
    [
      path.join(input.repoDir, 'node_modules/rhachet/bin/hooks.dispatch.sh'),
      manifest,
      'Stop',
    ],
    {
      cwd: input.cwd ?? input.repoDir,
      input: JSON.stringify({ hook_event_name: 'Stop', ...input.payload }),
      timeout: 90_000,
      env: { ...process.env, PHONE_GROVE: 'bert-laptop', ...input.env },
    },
  );
  return {
    exitCode: ran.status ?? 1,
    stderr: (ran.stderr ?? '').toString().trim(),
    seconds: (Date.now() - began) / 1000,
  };
};

/**
 * .what = a stop's stderr as a reader sees it, with each scene path, the real bundle date, and the
 *         stale-clone sentinel spawn date masked
 * .note = the hook prints the tree's real path, which differs from the scene's by its temp root
 *         and by the checkout this suite runs in; the tree name is masked first, then any path to it
 * .note = the sentinel `2000-01-01` is a fixture, not a real date; `[case2]` asserts it apart
 */
const asSnapOfStop = (input: { stderr: string; repoDir: string }): string =>
  sanitizeOutput(input.stderr)
    .split(basename(input.repoDir))
    .join('$TREE')
    .replace(/\/\S*\/\$TREE\//g, '$TREE_DIR/')
    .replace(/bundle: \d{4}-\d{2}-\d{2}/g, 'bundle: $DATE')
    .replace(/spawned: 2000-01-01/g, 'spawned: $DATE_BEFORE_BUNDLE');

/**
 * .what = a scene: one tree, a stub rhachet with its roster, and texts queued at one seat
 */
const useScene = (input: {
  prefix: string;
  roster: RhachetStubClone[];
  seat: string;
  texts: number;
}) =>
  useBeforeAll(async () => {
    const repo = genConsumerRepo({ prefix: input.prefix, branchName: 'main' });
    const tree = basename(repo.repoDir);
    // .mock = the roster read alone; .why + .real in this file's header
    const stub = genRhachetStubBin({
      slug: `${input.prefix}-stub`,
      rosters: { [tree]: input.roster },
    });
    const senders = ['director', 'director', 'foreman'];
    Array.from({ length: input.texts }, (_, index) =>
      genQueuedText({
        repoDir: repo.repoDir,
        seat: input.seat,
        ordinal: index + 1,
        uuid: `7f3e9a0${index}-d9b8-4e15-a6c3-71f20e4d9c05`,
        from: senders[index % senders.length]!,
        what: `swell report ${index + 1}: chest high at the point`,
      }),
    );
    return { repoDir: repo.repoDir, stub };
  });

describe('hook.phone.onStop', () => {
  given('[case0] a consumer repo with the dispatcher role initialized', () => {
    when('[t0] its hooks manifest is read', () => {
      const result = useThen('it carries the phone hook', async () => {
        const consumer = genConsumerRepo({
          prefix: 'phone-onstop-manifest-init',
          branchName: 'main',
          withClaudeDir: true,
        });
        const init = runRolesInit({ repo: 'bhuild', role: 'dispatcher', repoDir: consumer.repoDir });
        const hooks = getRepoClaudeHooksOfManifest({ repoDir: consumer.repoDir });
        return {
          initExitCode: init.exitCode,
          phone: hooks.filter(
            (hook) => hook.event === 'Stop' && hook.command.includes('phoneNotifications'),
          ),
        };
      });

      then('roles init succeeds', () => {
        expect(result.initExitCode).toEqual(0);
      });

      then('the phone hook is wired once on Stop, at the 30s budget, with the command every case runs', () => {
        expect(result.phone).toHaveLength(1);
        expect(result.phone[0]?.timeoutSec).toEqual(HOOK_TIMEOUT_SECONDS);
        expect(result.phone[0]?.command).toEqual(HOOK_COMMAND);
      });
    });
  });

  given('[case1] the current bundle, a roster that outlasts the stop', () => {
    const scene = useScene({
      prefix: 'phone-onstop-slow',
      roster: [{ serial: SERIAL_MECHANIC, slug: 'mechanic', reachState: 'LIVE' }],
      seat: 'mechanic',
      texts: 3,
    });

    when('[t0] the mechanic stops, the roster slow', () => {
      const result = useThen('the stop names why it could not tell', async () => {
        scene.stub.setListMode('slow');
        const env = { ...scene.stub.env, RHACHET_CLONE_SERIAL: SERIAL_MECHANIC };
        const first = runStopViaDispatch({
          repoDir: scene.repoDir,
          env,
          payload: { session_id: 'session-slow-a', stop_hook_active: false },
        });
        const again = runStopViaDispatch({
          repoDir: scene.repoDir,
          env,
          payload: { session_id: 'session-slow-a', stop_hook_active: false },
        });
        const blockedBefore = runStopViaDispatch({
          repoDir: scene.repoDir,
          env,
          payload: { session_id: 'session-slow-b', stop_hook_active: true },
        });
        const fresh = runStopViaDispatch({
          repoDir: scene.repoDir,
          env,
          payload: { session_id: 'session-slow-c', stop_hook_active: false },
        });
        return { first, again, blockedBefore, fresh };
      });

      then('it blocks the stop inside the hook budget, never killed', () => {
        expect(result.first.exitCode).toEqual(2);
        expect(result.first.seconds).toBeLessThan(HOOK_TIMEOUT_SECONDS);
        expect(result.first.stderr).not.toContain('124');
      });

      then('it names how many wait, why, which clone it is, where, and the read path', () => {
        expect(result.first.stderr).toContain('🦫📬 3 texts wait in this tree, unsaid at your stop');
        expect(result.first.stderr).toContain('gave up after 20s');
        expect(result.first.stderr).toContain('you: serial 9a2d7c11, seat unknown');
        expect(result.first.stderr).toContain('mechanic: 3, from director (2), foreman (1)');
        expect(result.first.stderr).toContain('read yours on disk');
      });

      then('it shows counts and senders, never the words of a seat it guessed', () => {
        expect(result.first.stderr).not.toContain('swell report');
      });

      then('a second stop in the same session is silent', () => {
        expect(result.again.exitCode).toEqual(0);
        expect(result.again.stderr).toEqual('');
      });

      then('a stop claude already blocked is never blocked again', () => {
        expect(result.blockedBefore.exitCode).toEqual(0);
        expect(result.blockedBefore.stderr).not.toContain('unsaid at your stop');
      });

      then('a new session names it again', () => {
        expect(result.fresh.exitCode).toEqual(2);
        expect(result.fresh.stderr).toContain('3 texts wait in this tree');
      });

      then('the texts stay QUEUED', () => {
        expect(getTextStatus({ repoDir: scene.repoDir, seat: 'mechanic', ordinal: 1 })).toEqual('QUEUED');
      });

      then('the why-not matches its snapshot', () => {
        expect(result.first.stderr).toContain('unsaid at your stop');
        expect(asSnapOfStop({ stderr: result.first.stderr, repoDir: scene.repoDir })).toMatchSnapshot();
      });
    });

    when('[t1] the mechanic stops, the roster read fails', () => {
      const result = useThen('the stop names the fault', async () => {
        scene.stub.setListMode('fail');
        return runStopViaDispatch({
          repoDir: scene.repoDir,
          env: { ...scene.stub.env, RHACHET_CLONE_SERIAL: SERIAL_MECHANIC },
          payload: { session_id: 'session-fail-a', stop_hook_active: false },
        });
      });

      then('it blocks the stop and names the failed read with its exit and stderr', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain(
          'why: rhachet clone list failed (exit 1: rhachet: the clone registry is locked by another process)',
        );
        expect(result.stderr).toContain('you: serial 9a2d7c11, seat unknown');
        expect(result.stderr).not.toContain('why: 💥');
        expect(result.stderr).toContain('so your seat is unnamed');
      });

      then('the why-not matches its snapshot', () => {
        expect(result.stderr).toContain('🦫📬');
        expect(asSnapOfStop({ stderr: result.stderr, repoDir: scene.repoDir })).toMatchSnapshot();
      });
    });

    when('[t2] the roster answers again, and the mechanic stops', () => {
      const result = useThen('the stop tells each text', async () => {
        scene.stub.setListMode('ok');
        const env = { ...scene.stub.env, RHACHET_CLONE_SERIAL: SERIAL_MECHANIC };
        const told = runStopViaDispatch({
          repoDir: scene.repoDir,
          env,
          payload: { session_id: 'session-ok-a', stop_hook_active: false },
        });
        const again = runStopViaDispatch({
          repoDir: scene.repoDir,
          env,
          payload: { session_id: 'session-ok-a', stop_hook_active: false },
        });
        return { told, again };
      });

      then('it blocks the stop and tells all three, with their words', () => {
        expect(result.told.exitCode).toEqual(2);
        expect(result.told.stderr).toContain('🦫📬 3 texts were queued for you');
        expect(result.told.stderr).toContain('told at your stop');
        expect(result.told.stderr).toContain('swell report 1');
        expect(result.told.stderr).toContain('swell report 3');
      });

      then('the told block opens the stderr, with no settle diagnostic above it', () => {
        expect(result.told.stderr.startsWith('🦫📬 3 texts were queued for you')).toEqual(true);
        expect(result.told.stderr).not.toContain('mirror of text');
      });

      then('the told block matches its snapshot', () => {
        expect(result.told.stderr).toContain('swell report 2');
        expect(asSnapOfStop({ stderr: result.told.stderr, repoDir: scene.repoDir })).toMatchSnapshot();
      });

      then('each text settles DELIVERED', () => {
        expect(getTextStatus({ repoDir: scene.repoDir, seat: 'mechanic', ordinal: 3 })).toEqual('DELIVERED');
      });

      then('the next stop has naught to tell: exit 0, silent', () => {
        expect(result.again.exitCode).toEqual(0);
        expect(result.again.stderr).toEqual('');
      });
    });
  });

  given('[case2] a stale bundle: a slugless clone spawned before it', () => {
    const scene = useScene({
      prefix: 'phone-onstop-stale',
      roster: [
        {
          serial: SERIAL_SLUGLESS,
          slug: null,
          reachState: 'LIVE',
          spawnedAt: '2000-01-01T00:00:00.000Z',
        },
      ],
      seat: 'mechanic',
      texts: 2,
    });

    when('[t0] the slugless clone stops', () => {
      const result = useThen('the stop names the seat no clone owns', async () =>
        runStopViaDispatch({
          repoDir: scene.repoDir,
          env: { ...scene.stub.env, RHACHET_CLONE_SERIAL: SERIAL_SLUGLESS },
          payload: { session_id: 'session-stale-a', stop_hook_active: false },
        }),
      );

      then('it blocks the stop and names the seat its texts wait at', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('🦫📬 2 texts wait at a seat no live clone owns');
        expect(result.stderr).toContain('mechanic: 2, from director (2)');
      });

      then('it names that the clone predates its bundle, with both dates', () => {
        expect(result.stderr).toContain("your clone predates this tree's rhachet bundle");
        expect(result.stderr).toContain('spawned: 2000-01-01');
        expect(result.stderr).toMatch(/bundle: \d{4}-\d{2}-\d{2} \(node_modules\/rhachet\/bin\/[^)]+\.bc\)/);
      });

      then('it names the relaunch that cures it', () => {
        expect(result.stderr).toContain('rhx enroll claude --as @:mechanic');
      });

      then('the why-not matches its snapshot', () => {
        expect(result.stderr).toContain('🦫📬');
        expect(asSnapOfStop({ stderr: result.stderr, repoDir: scene.repoDir })).toMatchSnapshot();
      });
    });
  });

  given('[case3] the current bundle: a slugless clone spawned after it', () => {
    const scene = useScene({
      prefix: 'phone-onstop-slugless',
      roster: [
        {
          serial: SERIAL_SLUGLESS,
          slug: null,
          reachState: 'LIVE',
          spawnedAt: now(),
        },
      ],
      seat: 'mechanic',
      texts: 1,
    });

    when('[t0] the slugless clone stops', () => {
      const result = useThen('the stop names the seat, with no bundle claim', async () =>
        runStopViaDispatch({
          repoDir: scene.repoDir,
          env: { ...scene.stub.env, RHACHET_CLONE_SERIAL: SERIAL_SLUGLESS },
          payload: { session_id: 'session-slugless-a', stop_hook_active: false },
        }),
      );

      then('it blocks the stop and names the seat', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('1 text waits at a seat no live clone owns');
        expect(result.stderr).toContain('the roster names you no slug');
      });

      then('it makes no claim of a stale bundle', () => {
        expect(result.stderr).not.toContain('predate');
      });

      then('the why-not matches its snapshot', () => {
        expect(result.stderr).toContain('🦫📬');
        expect(asSnapOfStop({ stderr: result.stderr, repoDir: scene.repoDir })).toMatchSnapshot();
      });
    });

    when('[t1] a text waits at the slugless clone own seat too, and it stops in a new session', () => {
      const result = useThen('the stop tells its own and names the rest', async () => {
        genQueuedText({
          repoDir: scene.repoDir,
          seat: SERIAL_SLUGLESS,
          ordinal: 1,
          uuid: '7f3e9a0f-d9b8-4e15-a6c3-71f20e4d9c05',
          from: 'director',
          what: 'board rack is full',
        });
        return runStopViaDispatch({
          repoDir: scene.repoDir,
          env: { ...scene.stub.env, RHACHET_CLONE_SERIAL: SERIAL_SLUGLESS },
          payload: { session_id: 'session-slugless-mixed', stop_hook_active: false },
        });
      });

      then('one notice carries both blocks: its own told first, then the rest named unsaid', () => {
        expect(result.exitCode).toEqual(2);
        const told = result.stderr.indexOf('🦫📬 1 text was queued for you');
        const unsaid = result.stderr.indexOf('🦫📬 1 text waits at a seat no live clone owns');
        expect(told).toEqual(0);
        expect(unsaid).toBeGreaterThan(told);
        expect(result.stderr).toContain('board rack is full');
        expect(result.stderr).not.toContain('swell report'); // the guessed seat shows counts, never words
      });

      then('its own text settles DELIVERED; the rest stays QUEUED', () => {
        expect(getTextStatus({ repoDir: scene.repoDir, seat: SERIAL_SLUGLESS, ordinal: 1 })).toEqual('DELIVERED');
        expect(getTextStatus({ repoDir: scene.repoDir, seat: 'mechanic', ordinal: 1 })).toEqual('QUEUED');
      });

      then('the mixed notice matches its snapshot', () => {
        expect(result.stderr).toContain('rhx enroll claude --as @:mechanic');
        expect(asSnapOfStop({ stderr: result.stderr, repoDir: scene.repoDir })).toMatchSnapshot();
      });
    });
  });

  given('[case4] a shell with no serial, or one the roster does not name', () => {
    const scene = useScene({
      prefix: 'phone-onstop-unnamed',
      roster: [],
      seat: 'mechanic',
      texts: 1,
    });

    when('[t0] a stop runs with no serial', () => {
      const result = useThen('the stop names the absent serial', async () =>
        runStopViaDispatch({
          repoDir: scene.repoDir,
          env: { ...scene.stub.env, RHACHET_CLONE_SERIAL: '' },
          payload: { session_id: 'session-noserial-a', stop_hook_active: false },
        }),
      );

      then('it blocks the stop and names the cause', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('no RHACHET_CLONE_SERIAL');
      });

      then('the why-not matches its snapshot', () => {
        expect(result.stderr).toContain('🦫📬');
        expect(asSnapOfStop({ stderr: result.stderr, repoDir: scene.repoDir })).toMatchSnapshot();
      });
    });

    when('[t1] a later stop of the same session runs with no serial', () => {
      const result = useThen('the stop runs again', async () =>
        runStopViaDispatch({
          repoDir: scene.repoDir,
          env: { ...scene.stub.env, RHACHET_CLONE_SERIAL: '' },
          payload: { session_id: 'session-noserial-a', stop_hook_active: false },
        }),
      );

      then('it is silent: this session was already told', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stderr).toEqual('');
      });
    });

    when('[t2] a stop runs with a serial the roster does not name', () => {
      const result = useThen('the stop names the stray serial', async () =>
        runStopViaDispatch({
          repoDir: scene.repoDir,
          env: { ...scene.stub.env, RHACHET_CLONE_SERIAL: SERIAL_STRAY },
          payload: { session_id: 'session-stray-a', stop_hook_active: false },
        }),
      );

      then('it blocks the stop and names the serial, its seat unknown', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('you: serial ffffffff, seat unknown');
      });

      then('the why-not matches its snapshot', () => {
        expect(result.stderr).toContain('🦫📬');
        expect(asSnapOfStop({ stderr: result.stderr, repoDir: scene.repoDir })).toMatchSnapshot();
      });
    });
  });

  given('[case5] a tree with no queued text', () => {
    const scene = useScene({
      prefix: 'phone-onstop-empty',
      roster: [],
      seat: 'mechanic',
      texts: 0,
    });

    when('[t0] the roster is slow and a stop runs', () => {
      const result = useThen('the stop is silent', async () => {
        scene.stub.setListMode('slow');
        return runStopViaDispatch({
          repoDir: scene.repoDir,
          env: { ...scene.stub.env, RHACHET_CLONE_SERIAL: SERIAL_MECHANIC },
          payload: { session_id: 'session-empty-a', stop_hook_active: false },
        });
      });

      then('naught waits, so it exits 0 and says naught', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stderr).toEqual('');
      });

      then('it never waits on the slow roster: silent well inside the 20s roster deadline', () => {
        expect(result.seconds).toBeLessThan(10);
      });
    });

    when('[t1] a human stops, its shell with no serial', () => {
      const result = useThen('the stop is silent', async () =>
        runStopViaDispatch({
          repoDir: scene.repoDir,
          env: { ...scene.stub.env, RHACHET_CLONE_SERIAL: '' },
          payload: { session_id: 'session-empty-human', stop_hook_active: false },
        }),
      );

      then('naught waits, so a human stop exits 0 and says naught', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stderr).toEqual('');
      });
    });
  });

  given('[case6] a fault of the hook itself, with texts in the tree', () => {
    const scene = useScene({
      prefix: 'phone-onstop-fault',
      roster: [{ serial: SERIAL_MECHANIC, slug: 'mechanic', reachState: 'LIVE' }],
      seat: 'mechanic',
      texts: 2,
    });

    when('[t0] the daemon lock reads as a dir, and the mechanic stops', () => {
      const result = useThen('the stop names the fault', async () => {
        // the daemon's lock path is a dir, so its read faults with EISDIR mid-report
        fs.mkdirSync(
          path.join(
            scene.repoDir,
            '.agent/.cache/repo=bhuild/role=dispatcher/skill=phone.daemon/daemon.lock',
          ),
          { recursive: true },
        );
        return runStopViaDispatch({
          repoDir: scene.repoDir,
          env: { ...scene.stub.env, RHACHET_CLONE_SERIAL: SERIAL_MECHANIC },
          payload: { session_id: 'session-fault-a', stop_hook_active: false },
        });
      });

      then('it blocks the stop and names the fault with its cause', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain(
          '🦫📬 2 texts wait in this tree, unsaid at your stop',
        );
        expect(result.stderr).toContain('why: the stop hook faulted (');
        expect(result.stderr).toContain('EISDIR');
      });

      then('the texts stay QUEUED, so a later stop can still tell them', () => {
        expect(getTextStatus({ repoDir: scene.repoDir, seat: 'mechanic', ordinal: 1 })).toEqual('QUEUED');
        expect(getTextStatus({ repoDir: scene.repoDir, seat: 'mechanic', ordinal: 2 })).toEqual('QUEUED');
      });

      then('the fault notice matches its snapshot', () => {
        expect(result.stderr).toContain('🦫📬');
        expect(asSnapOfStop({ stderr: result.stderr, repoDir: scene.repoDir })).toMatchSnapshot();
      });
    });
  });

  given('[case7] a fault of the hook, and a tree read that faults too', () => {
    const scene = useScene({
      prefix: 'phone-onstop-fault-twice',
      roster: [{ serial: SERIAL_MECHANIC, slug: 'mechanic', reachState: 'LIVE' }],
      seat: 'mechanic',
      texts: 1,
    });

    when('[t0] the mailbox root can not be read, and the mechanic stops', () => {
      const result = useThen('the stop names both faults', async () => {
        // root reads past a 000 mode, so the fault this case needs can not occur; fail loud, never skip
        if (process.getuid?.() === 0)
          throw new ConstraintError(
            '[case7] needs a non-root uid: root reads past chmod 000, so no EACCES occurs',
            { uid: 0, hint: 'run the acceptance suite as a non-root user' },
          );

        // the mailbox root is unreadable, so the report and the fault report's own tree read both fault
        const mailboxRoot = path.join(
          scene.repoDir,
          '.agent/.cache/repo=bhuild/role=dispatcher/skill=phone.text',
        );
        fs.chmodSync(mailboxRoot, 0o000);
        const ran = await (async () => {
          try {
            return runStopViaDispatch({
              repoDir: scene.repoDir,
              env: { ...scene.stub.env, RHACHET_CLONE_SERIAL: SERIAL_MECHANIC },
              payload: { session_id: 'session-fault-twice-a', stop_hook_active: false },
            });
          } finally {
            fs.chmodSync(mailboxRoot, 0o755);
          }
        })();
        const logPhone = fs.readFileSync(
          path.join(
            scene.repoDir,
            '.agent/.cache/repo=bhuild/role=dispatcher/skill=phone.daemon/daemon.log',
          ),
          'utf8',
        );
        return { ...ran, logPhone };
      });

      then('it lets the stop end, since it can name no text', () => {
        expect(result.exitCode).toEqual(0);
      });

      then('both faults land in the phone log, since an exit-0 stderr reaches no reader', () => {
        // hooks.dispatch shows a rule's stderr only on a nonzero exit, and claude drops it too
        expect(result.stderr).toEqual('');
        expect(result.logPhone).toContain('💥 MalfunctionError: phone.notifications skipped:');
        expect(result.logPhone).toContain('the tree read faulted too');
        expect(result.logPhone).toContain('EACCES');
      });

      then('the phone log line matches its snapshot', () => {
        expect(result.logPhone).toContain('[stop ');
        expect(
          asSnapOfStop({
            stderr: result.logPhone.replace(/\[stop \d+\]/g, '[stop $PID]'),
            repoDir: scene.repoDir,
          }),
        ).toMatchSnapshot();
      });

      then('the text stays QUEUED, so a later stop can still tell it', () => {
        expect(getTextStatus({ repoDir: scene.repoDir, seat: 'mechanic', ordinal: 1 })).toEqual('QUEUED');
      });
    });
  });

  given('[case8] a Stop payload whose shape drifted: it names no session_id', () => {
    const scene = useScene({
      prefix: 'phone-onstop-drift',
      roster: [{ serial: SERIAL_MECHANIC, slug: 'mechanic', reachState: 'LIVE' }],
      seat: 'mechanic',
      texts: 2,
    });

    when('[t0] the mechanic stops, its payload keys renamed', () => {
      const result = useThen('the stop tells its texts and names the drift', async () =>
        runStopViaDispatch({
          repoDir: scene.repoDir,
          env: { ...scene.stub.env, RHACHET_CLONE_SERIAL: SERIAL_MECHANIC },
          payload: { sessionId: 'session-drift-a', stopHookActive: false },
        }),
      );

      then('the texts are still told: a drift never silences the stop', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('🦫📬 2 texts were queued for you');
        expect(result.stderr).toContain('swell report 1');
        expect(result.stderr).toContain('swell report 2');
      });

      then('the drift is named on the same stderr, with its cause', () => {
        expect(result.stderr).toContain(
          '💥 MalfunctionError: the stop payload on stdin named no session_id',
        );
      });

      then('the combined stderr matches its snapshot', () => {
        expect(result.stderr).toContain('🦫📬');
        expect(asSnapOfStop({ stderr: result.stderr, repoDir: scene.repoDir })).toMatchSnapshot();
      });
    });
  });

  given('[case9] a stop whose cwd sits outside any git tree', () => {
    // the os temp root, never the suite's own, which sits inside this repo's git tree
    const outside = useBeforeAll(async () => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'phone-onstop-outside-'));
      fs.symlinkSync(path.join(process.cwd(), 'node_modules'), path.join(dir, 'node_modules'));
      return { dir };
    });

    when('[t0] a clone stops there', () => {
      const result = useThen('the stop runs', async () => {
        const isInTree = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: outside.dir }).status === 0;
        return {
          isInTree,
          ...runStopViaDispatch({
            repoDir: process.cwd(),
            cwd: outside.dir,
            env: { RHACHET_CLONE_SERIAL: SERIAL_MECHANIC },
            payload: { session_id: 'session-outside-a', stop_hook_active: false },
          }),
        };
      });

      then('the cwd is truly outside a git tree', () => {
        expect(result.isInTree).toEqual(false);
      });

      then('it is silent: exit 0, an empty stderr', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stderr).toEqual('');
      });
    });
  });
});
