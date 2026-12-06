import { type ChildProcess, spawn } from 'child_process';
import fs from 'fs';
import path, { basename } from 'path';
import { genTempDir, given, then, useBeforeAll, useThen, when } from 'test-fns';

import {
  asMaskedOfTempDirNames,
  genConsumerRepo,
  genRhachetStubBin,
  sanitizeOutput,
} from '../.test/infra';

/**
 * .what = acceptance journeys of the one phone daemon a grove runs, across its trees
 * .why = proves the grove daemon end to end through the built package: many trees wake one daemon
 *        on one lock, a newer release takes over an older daemon, and a grove dir that is removed
 *        ends the daemon
 *
 * .note = each tree is a temp consumer repo; one stub rhachet lists a clone in each; all trees
 *         share one PHONE_DAEMON_DIR, as the trees of one grove share one HOME
 *
 * .mock = rhachet's clone roster and `clone say`, via a stub bin at the PHONE_RHACHET_BIN seam
 * .why = a real clone per tree means a live brain session per case: slow, paid, and outside
 *        what this suite proves (the daemon's lock, takeover, and tree registry)
 * .real = `genPhoneDaemon.integration.test.ts` and `runPhoneDaemon.integration.test.ts` for the
 *         daemon's own leg; the clone suite's byhand playtest for the live rhachet leg
 */
jest.setTimeout(300_000);

const SERIAL_A = '7c2e1b40-0a3f-4c11-9d2e-5b6f7a8c9d01';
const SERIAL_B = '8d3f2c51-1b40-4d22-ae3f-6c7a8b9daf12';

interface Ran {
  stdout: string;
  stderr: string;
  exitCode: number;
}

describe('phone.daemon, one per grove', () => {
  const scene = useBeforeAll(async () => {
    const treeA = genConsumerRepo({ prefix: 'phone-daemon-a' });
    const treeB = genConsumerRepo({ prefix: 'phone-daemon-b' });
    const stub = genRhachetStubBin({
      slug: 'phone-daemon-stub',
      rosters: {
        [basename(treeA.repoDir)]: [{ serial: SERIAL_A, slug: 'mechanic' }],
        [basename(treeB.repoDir)]: [{ serial: SERIAL_B, slug: 'mechanic' }],
      },
    });
    const daemonDir = path.join(genTempDir({ slug: 'phone-daemon-grove' }), 'phone.daemon');
    return { treeA, treeB, stub, daemonDir };
  });

  const standIns: ChildProcess[] = [];
  afterAll(async () => {
    standIns.forEach((child) => child.kill('SIGKILL'));
    if (fs.existsSync(scene.daemonDir))
      await runIn({ repoDir: scene.treeA.repoDir, serial: SERIAL_A, args: 'del' });
  });

  /**
   * .what = runs phone.daemon in one tree, as its clone; async, so the stand-in keeps its loop
   */
  const runIn = async (input: { repoDir: string; serial: string; args: string }): Promise<Ran> => {
    const child = spawn(
      'sh',
      ['-c', `npx rhachet run --repo bhuild --role dispatcher --skill phone.daemon -- ${input.args}`],
      {
        cwd: input.repoDir,
        env: {
          ...process.env,
          ...scene.stub.env,
          PHONE_DAEMON_DIR: scene.daemonDir,
          PHONE_GROVE: 'bert-laptop',
          RHACHET_CLONE_SERIAL: input.serial,
        },
      },
    );
    const chunks = { stdout: [] as Buffer[], stderr: [] as Buffer[] };
    child.stdout.on('data', (chunk: Buffer) => chunks.stdout.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => chunks.stderr.push(chunk));
    child.stdin.end();
    const exitCode = await new Promise<number>((done) => child.once('close', (code) => done(code ?? 1)));
    return {
      stdout: Buffer.concat(chunks.stdout).toString().trim(),
      stderr: Buffer.concat(chunks.stderr).toString().trim(),
      exitCode,
    };
  };

  /**
   * .what = the pid on the grove lock, or null when there is no lock
   */
  const getLockPid = (): number | null => {
    const at = path.join(scene.daemonDir, 'daemon.lock');
    if (!fs.existsSync(at)) return null;
    const pid = Number(fs.readFileSync(at, 'utf8').split('\n')[0]);
    return Number.isInteger(pid) ? pid : null;
  };

  /**
   * .what = the snapshot body of one run, with the pids, the temp trees, and the version masked
   */
  const asSnapshotBody = (input: { ran: Ran }): string =>
    asMaskedOfTempDirNames({
      output: sanitizeOutput(
        [input.ran.stdout, input.ran.stderr].filter(Boolean).join('\n'),
      )
        .replace(/pid: \d+/g, 'pid: <pid>')
        .replace(/pid \d+/g, 'pid <pid>')
        .replace(/version: \d+\.\d+\.\d+/g, 'version: <version>'),
    });

  given('[case1] an older release of the daemon runs on the grove', () => {
    when('[t0] a tree of this release wakes the daemon', () => {
      const result = useThen('the older daemon is taken over', async () => {
        const standIn = spawn(process.execPath, [
          '-e',
          "process.on('SIGTERM', () => process.exit(0)); setInterval(() => {}, 1000); process.stdout.write('ready')",
        ]);
        standIns.push(standIn);
        await new Promise((done) => standIn.stdout!.once('data', done));
        fs.mkdirSync(scene.daemonDir, { recursive: true });
        fs.writeFileSync(
          path.join(scene.daemonDir, 'daemon.lock'),
          `${standIn.pid}\nprotocol: 2\nversion: 0.0.1\n`,
        );
        const exited = new Promise<boolean>((done) => standIn.once('exit', () => done(true)));
        const woke = await runIn({ repoDir: scene.treeA.repoDir, serial: SERIAL_A, args: 'set' });
        const isStandInExited = await Promise.race([
          exited,
          new Promise<boolean>((done) => setTimeout(() => done(false), 15000)),
        ]);
        return { woke, isStandInExited, pidStandIn: standIn.pid!, pidAfter: getLockPid() };
      });

      then('the wake starts a daemon of this release, exit 0', () => {
        expect(result.woke.exitCode).toEqual(0);
        expect(result.pidAfter).not.toEqual(null);
        expect(result.pidAfter).not.toEqual(result.pidStandIn);
      });

      then('it names the daemon it took over', () => {
        expect(result.woke.stdout).toContain(`took over: pid ${result.pidStandIn}, version 0.0.1`);
      });

      then('the older daemon exits', () => {
        expect(result.isStandInExited).toEqual(true);
      });

      then('the wake matches the snapshot', () => {
        expect(asSnapshotBody({ ran: result.woke })).toMatchSnapshot();
      });
    });
  });

  given('[case2] a second tree of the same grove', () => {
    when('[t0] the second tree wakes the daemon, then reads it', () => {
      const result = useThen('both trees ride the one daemon', async () => {
        const pidBefore = getLockPid();
        const woke = await runIn({ repoDir: scene.treeB.repoDir, serial: SERIAL_B, args: 'set' });
        const read = await runIn({ repoDir: scene.treeB.repoDir, serial: SERIAL_B, args: 'get' });
        const locks = fs.readdirSync(scene.daemonDir).filter((name) => name.endsWith('.lock'));
        return { pidBefore, pidAfter: getLockPid(), woke, read, locks };
      });

      then('the wake finds the live daemon, and starts no second one', () => {
        expect(result.woke.exitCode).toEqual(0);
        expect(result.woke.stdout).toContain('the daemon already swims');
        expect(result.pidAfter).toEqual(result.pidBefore);
      });

      then('the grove has one lock', () => {
        expect(result.locks).toEqual(['daemon.lock']);
      });

      then('the read names both trees on the one daemon', () => {
        expect(result.read.exitCode).toEqual(0);
        expect(result.read.stdout).toContain('trees: 2 registered');
        expect(result.read.stdout).toContain(`pid: ${result.pidAfter}`);
      });

      then('the wake and the read match the snapshot', () => {
        expect(
          [asSnapshotBody({ ran: result.woke }), asSnapshotBody({ ran: result.read })].join('\n---\n'),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case3] the grove dir is removed under a live daemon', () => {
    when('[t0] the dir is gone', () => {
      const result = useThen('the daemon ends', async () => {
        const pid = getLockPid();
        fs.rmSync(scene.daemonDir, { recursive: true, force: true });
        const isEnded = await getUntil({ check: () => pid === null || !isPidAlive({ pid }), timeoutMs: 30000 });
        return { pid, isEnded };
      });

      then('a daemon was live before', () => {
        expect(result.pid).not.toEqual(null);
      });

      then('the daemon exits within a few ticks', () => {
        expect(result.isEnded).toEqual(true);
      });
    });
  });
});

/**
 * .what = whether a pid still runs
 * .note = the code is read off the error as is: a node system error from another realm (jest's
 *         sandbox) fails `instanceof Error`
 */
const isPidAlive = (input: { pid: number }): boolean => {
  try {
    process.kill(input.pid, 0);
    return true;
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'ESRCH')
      return false;
    throw error;
  }
};

/**
 * .what = polls a check until it is true or the time runs out
 */
const getUntil = async (input: { check: () => boolean; timeoutMs: number }): Promise<boolean> => {
  const deadline = Date.now() + input.timeoutMs;
  while (Date.now() < deadline) {
    if (input.check()) return true;
    await new Promise((done) => setTimeout(done, 250));
  }
  return input.check();
};
