import { execFile } from 'child_process';
import { promises as fs } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import {
  asIsoTimeStamp,
  type IsoDuration,
  type IsoTimeStamp,
  toMilliseconds,
} from 'iso-time';
import { dirname, join } from 'path';
import { z } from 'zod';

import { asErrorCode } from '@src/infra/errors/asErrorCode';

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
 * .what = one turn of a clone's story, as `rhachet clone get --what story` reports it
 * .note = `in` is a turn said into the clone (a user turn); `out` is the clone's own reply.
 *         `at` is the transcript's own stamp, null when the brain wrote none
 */
export interface RhachetCloneStoryTurn {
  direction: 'in' | 'out';
  text: string;
  at: IsoTimeStamp | null;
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

const schemaOfCloneStory = z.object({
  messages: z.array(
    z.object({
      direction: z.enum(['in', 'out']),
      text: z.string(),
      at: z.string().nullable().optional(),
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
 * .what = runs the rhachet cli in one tree and captures its exit code and both streams
 *
 * .note = cwd is the target tree, by design (fulcrum F1): rhachet reads a tree's clones from
 *         `process.cwd()`, and offers no `--repo` flag. this one communicator is the only spot
 *         that bends `rule.forbid.cwd-override`;
 *         `.dream/2026_10_21.reseed-rhachet-clone-say-repo-flag.dream.md` asks rhachet for `--repo`
 */
const execRhachet = (input: {
  bin: string;
  treeDir: string;
  args: string[];
  stdin: string | null;
  timeout: IsoDuration;
}): Promise<RhachetCloneSayRaw> =>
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
        return done({ exitCode, stdout, stderr });
      },
    );
    child.stdin?.end(input.stdin ?? '');
  });

/**
 * .what = every clone enrolled in one tree, with its reach state
 * .note = a reach state this sdk does not know (one a newer rhachet adds) reads as DEAF: the
 *         clone is there and can not be said to yet, so a text to it waits, and no phone verb
 *         fails on the roster read
 */
const getAllClones = async (
  input: { treeDir: string },
  context: { bin: string },
): Promise<RhachetCloneListed[]> => {
  const raw = await execRhachet({
    bin: context.bin,
    treeDir: input.treeDir,
    args: ['clone', 'list', '--output', 'json'],
    stdin: null,
    timeout: { seconds: 90 },
  });
  if (raw.exitCode !== 0)
    throw new MalfunctionError('rhachet clone list failed', {
      treeDir: input.treeDir,
      stderr: raw.stderr.slice(0, 2000),
    });
  const parsed = schemaOfCloneList.safeParse(
    asJsonOrNull({ text: raw.stdout }),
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
      spawnedAt: asIsoTimeStampOrNull({ raw: clone.spawnedAt ?? null }),
    })),
  );
};

/**
 * .what = how many of a story's last turns the proof read asks for
 */
const STORY_TAIL_TURNS = 200;

/**
 * .what = how long the proof read may take before it faults
 * .why = the read runs under the text's claim, so a slow one delays a withdraw and the tree's
 *        later texts; a bounded tail reads in well under a second, and a read that times out
 *        leaves the text FAULTED with the read named, never a false DELIVERED
 * .note = the tick is serial, so the worst case is a burst of N unproven texts to slow receivers:
 *         the tick's later texts wait up to N × 15s. a withdraw is refused only for the one text
 *         whose say and read are in flight
 */
const STORY_READ_TIMEOUT: IsoDuration = { seconds: 15 };

/**
 * .what = the last turns of one clone's story, read off its transcripts
 * .why = the proof a said text landed is the user turn that carries it; rhachet's own say verdict
 *        reads only a short window, so the phone reads the story once the say has returned
 * .note = `--tail 200`: the text was said seconds ago, so its turn sits near the end; the bound
 *         keeps a long-lived seat's story under the output buffer and the read fast. a turn the
 *         tail misses reads as absent, so the text stays FAULTED, never a false DELIVERED
 * .note = rhachet reads a story off disk, so it works on a clone whether LIVE, DEAF, or DEAD
 */
const getAllStoryTurns = async (
  input: { treeDir: string; clone: string },
  context: { bin: string },
): Promise<RhachetCloneStoryTurn[]> => {
  const raw = await execRhachet({
    bin: context.bin,
    treeDir: input.treeDir,
    args: [
      'clone',
      'get',
      `@:${input.clone}`,
      '--what',
      'story',
      '--tail',
      String(STORY_TAIL_TURNS),
      '--output',
      'json',
    ],
    stdin: null,
    timeout: STORY_READ_TIMEOUT,
  });

  // a failed read names its exit; the caller keeps the text FAULTED and names the read
  if (raw.exitCode !== 0)
    throw new MalfunctionError(`rhachet clone get exit ${raw.exitCode}`, {
      treeDir: input.treeDir,
      clone: input.clone,
      stderr: raw.stderr.slice(0, 2000),
    });

  // a shape this sdk does not know fails loud, never reads as an empty story
  const parsed = schemaOfCloneStory.safeParse(
    asJsonOrNull({ text: raw.stdout }),
  );
  if (!parsed.success)
    throw new MalfunctionError('rhachet clone get printed an unknown shape', {
      treeDir: input.treeDir,
      clone: input.clone,
      stdout: raw.stdout.slice(0, 2000),
    });
  return parsed.data.messages.map((turn) => ({
    direction: turn.direction,
    text: turn.text,
    at: asIsoTimeStampOrNull({ raw: turn.at ?? null }),
  }));
};

/**
 * .what = when a tree's rhachet bundle was last written: the newest mtime of its `bin/*.bc`
 * .why = a live clone keeps the bundle it started with, so a clone that started before this
 *        instant runs an older build than its tree now has
 * .note = null when the tree has no rhachet bundle, or it can not be read; the caller then
 *         claims naught about the clone's age
 * .note = a reinstall of the same bytes moves the mtime too, so this marks a write, never a build
 */
const getOneBundleWrittenAt = async (input: {
  treeDir: string;
}): Promise<IsoTimeStamp | null> => {
  // no rhachet install here: no bundle, so no age to claim
  const binDir = join(input.treeDir, 'node_modules', 'rhachet', 'bin');
  const names = await fs.readdir(binDir).catch(asNullIfFsAbsent);
  if (!names) return null;

  // the newest write among the bundles; none readable → no instant
  const bundles = names.filter((name) => name.endsWith('.bc'));
  const mtimes = await Promise.all(
    bundles.map((name) =>
      fs
        .stat(join(binDir, name))
        .then((found) => found.mtimeMs)
        .catch(asNullIfFsAbsent),
    ),
  );
  return asIsoTimeStampOfNewestMtime({ mtimes });
};

/**
 * .what = the newest of a set of mtimes (ms), as a stamp; null when none was read
 * .why = the bundle age only narrows a claim (a clone older than its build), so the newest write
 *        is the one instant worth a compare, and a set with none read claims naught
 */
const asIsoTimeStampOfNewestMtime = (input: {
  mtimes: (number | null)[];
}): IsoTimeStamp | null => {
  const read = input.mtimes.filter((mtime): mtime is number => mtime !== null);
  if (read.length === 0) return null;
  return asIsoTimeStamp(new Date(Math.max(...read)));
};

/**
 * .what = null for an fs fault that means "not there"; any other fs fault is rethrown as a
 *         MalfunctionError, and a non-fs fault is rethrown as is
 * .why = a tree with no rhachet install, or one this user can not read, has no bundle age to
 *        claim; another fs fault (EIO, EMFILE) is the system's, so the caller can tell it from a
 *        defect in this code, which must fail loud untouched
 * .note = EACCES reads as absent on purpose: a bundle this user can not read is one the clone
 *         under this user did not load, so it names no stale build, and the clause only adds words
 */
const asNullIfFsAbsent = (error: unknown): null => {
  const code = asErrorCode({ error });
  if (code === 'ENOENT' || code === 'ENOTDIR' || code === 'EACCES') return null;
  if (code === null) throw error;
  throw new MalfunctionError(`rhachet bundle could not be read (${code})`, {
    code,
    ...(error instanceof Error ? { cause: error } : {}),
  });
};

/**
 * .what = the parsed json of a stream, or null when it is not json
 * .why = the zod parse that follows names a bad shape once, so a stream that is not json at all
 *        reads as the same bad shape, not as a raw SyntaxError
 */
const asJsonOrNull = (input: { text: string }): unknown => {
  try {
    return JSON.parse(input.text);
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
};

/**
 * .what = a stamp rhachet printed, cast to an iso timestamp; null when absent or not a stamp
 * .why = a stamp only narrows a claim (a turn since the say, a clone older than its bundle); a
 *        stamp this sdk can not read must drop the claim, never fail the whole read
 * .note = rhachet's stamps are its own json; one this sdk can not read claims naught
 */
const asIsoTimeStampOrNull = (input: {
  raw: string | null;
}): IsoTimeStamp | null => {
  if (input.raw === null) return null;
  const date = new Date(input.raw);
  if (Number.isNaN(date.getTime())) return null;
  return asIsoTimeStamp(date);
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
 * .what = the calls the rhachet clone sdk offers
 * .why = a declared shape, so the build's declaration emit names `IsoTimeStamp` by its import
 *        rather than through the glossary package it is defined in, which a consumer can not reach
 */
export interface SdkRhachetClone {
  getAllClones: (call: { treeDir: string }) => Promise<RhachetCloneListed[]>;
  say: (call: {
    treeDir: string;
    clone: string;
    what: string;
  }) => Promise<RhachetCloneSayRaw>;
  getAllStoryTurns: (call: {
    treeDir: string;
    clone: string;
  }) => Promise<RhachetCloneStoryTurn[]>;
  getOneBundleWrittenAt: (call: {
    treeDir: string;
  }) => Promise<IsoTimeStamp | null>;
}

/**
 * .what = the rhachet clone sdk, bound to one rhachet cli
 * .why = the cli path is a dependency: by default the rhachet this package was built against; a
 *        caller (an acceptance journey) may bind a stand-in cli that answers the same json, so the
 *        phone's own contract runs end to end with no live clone
 */
export const genSdkRhachetClone = (input: {
  bin: string | null;
}): SdkRhachetClone => {
  const context = { bin: input.bin ?? getRhachetBinDefault() };
  return {
    getAllClones: (call: { treeDir: string }) => getAllClones(call, context),
    say: (call: { treeDir: string; clone: string; what: string }) =>
      say(call, context),
    getAllStoryTurns: (call: { treeDir: string; clone: string }) =>
      getAllStoryTurns(call, context),
    getOneBundleWrittenAt: (call: { treeDir: string }) =>
      getOneBundleWrittenAt(call),
  };
};

export const sdkRhachetClone: SdkRhachetClone = genSdkRhachetClone({
  bin: null,
});
