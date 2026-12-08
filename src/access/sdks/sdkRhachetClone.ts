import { execFile } from 'child_process';
import { MalfunctionError } from 'helpful-errors';
import {
  asIsoTimeStamp,
  type IsoDuration,
  type IsoTimeStamp,
  toMilliseconds,
} from 'iso-time';
import { dirname, join } from 'path';
import { z } from 'zod';

/**
 * .what = whether a clone can take a say, as rhachet reports it (its `CloneReachState`)
 * .note = LIVE answers a say; DEAF is an active clone with no socket; DEAD is gone
 */
export const RHACHET_CLONE_REACH_STATES = ['LIVE', 'DEAD', 'DEAF'] as const;
export type RhachetCloneReachState =
  (typeof RHACHET_CLONE_REACH_STATES)[number];

/**
 * .what = one clone as `rhachet clone list` reports it
 */
export interface RhachetCloneListed {
  serial: string;
  slug: string | null;
  reachState: RhachetCloneReachState;
  spawnedAt: IsoTimeStamp | null;
}

/**
 * .what = the raw result of one `rhachet clone say`
 * .why = a say outcome rides in two channels (stdout json on success, stderr json on a
 *        failure), and its read into a phone status is a pure step apart from this boundary
 */
export interface RhachetCloneSayRaw {
  exitCode: number;
  stdout: string;
  stderr: string;
}

const schemaOfCloneList = z.object({
  actors: z.array(
    z.object({
      clones: z.array(
        z.object({
          serial: z.string(),
          slug: z.string().nullable().optional(),
          reachState: z.string(),
          spawnedAt: z.string().nullable().optional(),
        }),
      ),
    }),
  ),
});

/**
 * .what = the path to the rhachet cli this package depends on
 * .why = the phone runs the same rhachet it was built against, never whatever `npx` finds in a
 *        peer tree, so a say's json shape is the one this sdk parses
 * .note = `require.resolve` is node's own api name; no other api finds a dependency's dir
 */
const getRhachetBinDefault = (): string =>
  join(dirname(require.resolve('rhachet')), '..', 'bin', 'run');

/**
 * .what = the code node sets when a child's output overran `maxBuffer`; the child ran
 */
const CODE_OF_MAXBUFFER = 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER';

/**
 * .what = is this error a rhachet call that never spawned, so no say could have landed
 * .why = a say that never ran may be retried; one that may have run must never be said twice
 */
export const isRhachetSpawnFault = (error: unknown): boolean =>
  error instanceof MalfunctionError && error.metadata?.spawned === false;

/**
 * .what = is this error a roster read that outlasted its deadline
 * .why = a caller with a hard budget (the stop hook) names a slow roster apart from a broken one
 */
export const isRhachetRosterTimeout = (error: unknown): boolean =>
  error instanceof MalfunctionError && error.metadata?.timedOut === true;

/**
 * .what = the deadline a roster read outlasted, as the read itself ran it; null if not a timeout
 * .why = a caller that names the deadline reads it from the fault, so the name can never
 *        disagree with the read
 */
export const getRhachetRosterTimeout = (error: unknown): IsoDuration | null => {
  if (!isRhachetRosterTimeout(error)) return null;
  const ms =
    error instanceof MalfunctionError ? error.metadata?.timeoutMs : null;
  return typeof ms === 'number' ? { milliseconds: ms } : null;
};

/**
 * .what = the raw result of one rhachet exec, with whether its deadline killed it
 */
type RhachetExecRaw = RhachetCloneSayRaw & { timedOut: boolean };

/**
 * .what = runs the rhachet cli in one tree and captures its exit code and both streams
 *
 * .note = cwd is the target tree, by design (fulcrum F1): rhachet reads a tree's clones from
 *         `process.cwd()`, and offers no `--repo` flag. this one communicator is the only spot
 *         that bends `rule.forbid.cwd-override`; a `reseed` dream asks rhachet for `--repo`
 */
const execRhachet = (input: {
  bin: string;
  treeDir: string;
  args: string[];
  stdin: string | null;
  timeout: IsoDuration;
}): Promise<RhachetExecRaw> =>
  new Promise((done, fail) => {
    const child = execFile(
      input.bin,
      input.args,
      {
        cwd: input.treeDir,
        timeout: toMilliseconds(input.timeout),
        maxBuffer: 16 * 1024 * 1024,
        env: process.env,
      },
      (error, stdout, stderr) => {
        // a spawn fault (no bin, no dir, no pid or fd to spare) carries a string code: no child ran
        // .note = a child that overran its output buffer also carries a string code, yet it ran;
        //         it reads as a failed exit below, never as a spawn fault
        if (
          error &&
          typeof error.code === 'string' &&
          error.code !== CODE_OF_MAXBUFFER
        )
          return fail(
            new MalfunctionError('could not run rhachet', {
              treeDir: input.treeDir,
              args: input.args,
              code: error.code,
              spawned: false,
            }),
          );
        const exitCode =
          error === null ? 0 : typeof error.code === 'number' ? error.code : 1;
        // node kills a child at its timeout and flags the error so
        const timedOut = error !== null && error.killed === true;
        return done({ exitCode, stdout, stderr, timedOut });
      },
    );
    child.stdin?.end(input.stdin ?? '');
  });

/**
 * .what = every clone enrolled in one tree, with its reach state
 * .note = a reach state this sdk does not know (one a newer rhachet adds) reads as DEAF: the
 *         clone is there and can not be said to yet, so a text to it waits, and no phone verb
 *         fails on the roster read
 * .note = a read that outlasts its deadline fails with `timedOut: true` (`isRhachetRosterTimeout`)
 */
const getAllClones = async (
  input: { treeDir: string },
  context: { bin: string; rosterTimeout: IsoDuration },
): Promise<RhachetCloneListed[]> => {
  const raw = await execRhachet({
    bin: context.bin,
    treeDir: input.treeDir,
    args: ['clone', 'list', '--output', 'json'],
    stdin: null,
    timeout: context.rosterTimeout,
  });
  if (raw.timedOut)
    throw new MalfunctionError('rhachet clone list outlasted its deadline', {
      treeDir: input.treeDir,
      timeout: context.rosterTimeout,
      timeoutMs: toMilliseconds(context.rosterTimeout),
      timedOut: true,
    });
  if (raw.exitCode !== 0)
    throw new MalfunctionError('rhachet clone list failed', {
      treeDir: input.treeDir,
      exitCode: raw.exitCode,
      stderr: raw.stderr.slice(0, 2000),
    });
  const parsed = schemaOfCloneList.safeParse(
    ((): unknown => {
      try {
        return JSON.parse(raw.stdout);
      } catch (error) {
        if (error instanceof SyntaxError) return null;
        throw error;
      }
    })(),
  );
  if (!parsed.success)
    throw new MalfunctionError('rhachet clone list printed an unknown shape', {
      treeDir: input.treeDir,
      stdout: raw.stdout.slice(0, 2000),
    });
  return parsed.data.actors.flatMap((actor) =>
    actor.clones.map((clone) => ({
      serial: clone.serial,
      slug: clone.slug ?? null,
      reachState: asRhachetCloneReachState({ raw: clone.reachState }),
      spawnedAt: asRhachetCloneSpawnedAt({ raw: clone.spawnedAt ?? null }),
    })),
  );
};

/**
 * .what = a clone's spawn instant as an iso timestamp; null where the roster names none, or one
 *         that does not parse
 * .why = the instant is a hint (is this clone older than its tree's bundle?), so a value this sdk
 *        can not read never fails the roster read
 */
const asRhachetCloneSpawnedAt = (input: {
  raw: string | null;
}): IsoTimeStamp | null => {
  if (!input.raw) return null;
  const ms = Date.parse(input.raw);
  if (Number.isNaN(ms)) return null;
  return asIsoTimeStamp(new Date(ms));
};

/**
 * .what = a reach state as this sdk knows it; one it does not know reads as DEAF
 */
const asRhachetCloneReachState = (input: {
  raw: string;
}): RhachetCloneReachState =>
  RHACHET_CLONE_REACH_STATES.find((state) => state === input.raw) ?? 'DEAF';

/**
 * .what = says one message into one clone of one tree, and returns the raw outcome
 * .why = the phone's only delivery path; it never passes `--force`, so a text never fuses with
 *        a human's half-typed turn
 */
const say = async (
  input: { treeDir: string; clone: string; what: string },
  context: { bin: string },
): Promise<RhachetCloneSayRaw> =>
  execRhachet({
    bin: context.bin,
    treeDir: input.treeDir,
    args: [
      'clone',
      'say',
      `@:${input.clone}`,
      '--what',
      '@stdin',
      '--output',
      'json',
    ],
    stdin: input.what,
    timeout: { minutes: 3 },
  });

/**
 * .what = the rhachet clone sdk, bound to one rhachet cli
 * .why = the cli path is a dependency: by default the rhachet this package was built against; a
 *        caller (an acceptance journey) may bind a stand-in cli that answers the same json, so the
 *        phone's own contract runs end to end with no live clone
 */
export const genSdkRhachetClone = (input: {
  bin: string | null;
  rosterTimeout: IsoDuration | null;
}) => {
  const context = {
    bin: input.bin ?? getRhachetBinDefault(),
    rosterTimeout: input.rosterTimeout ?? ROSTER_TIMEOUT_DEFAULT,
  };
  return {
    getAllClones: (call: { treeDir: string }) => getAllClones(call, context),
    say: (call: { treeDir: string; clone: string; what: string }) =>
      say(call, context),
  };
};

/**
 * .what = how long a roster read may run, where the caller names no deadline of its own
 */
const ROSTER_TIMEOUT_DEFAULT: IsoDuration = { seconds: 90 };

export const sdkRhachetClone = genSdkRhachetClone({
  bin: null,
  rosterTimeout: null,
});
