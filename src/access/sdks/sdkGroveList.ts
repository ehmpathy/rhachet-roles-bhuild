import { execFile } from 'child_process';
import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { z } from 'zod';

/**
 * .what = the supervisor's list skill, which ships in this same package
 * .why = the forest registry has one owner, the supervisor; the phone reads it only through the
 *        supervisor's own skill (i013), the exact file a human runs as `rhx git.grove.list`
 */
const PATH_LIST = join(
  __dirname,
  '..',
  '..',
  'domain.roles',
  'supervisor',
  'skills',
  'git.grove.list.sh',
);

const schemaOfList = z.array(
  z
    .object({
      name: z.string(),
      row: z.string().optional(),
      sshAlias: z.string().nullable().optional(),
    })
    .passthrough(),
);

type GroveListRecord = z.infer<typeof schemaOfList>[number];

/**
 * .what = the list's raw records, via `git.grove.list --json --no-probe`
 * .note = no probe: a caller that dials the grove is the probe itself
 * .note = a grove with no forest registry answers null, never an empty list: to a send it names no
 *         grove, but to a live exchange a registry that vanished is a fault, and only the caller
 *         knows which. any other refusal or fault of the list is thrown
 */
const getAllRecords = (input: {
  forestDir: string;
}): Promise<GroveListRecord[] | null> =>
  new Promise((done, fail) => {
    execFile(
      'bash',
      [PATH_LIST, '--json', '--no-probe'],
      {
        timeout: 30_000,
        maxBuffer: 4 * 1024 * 1024,
        env: { ...process.env, GIT_FOREST_DIR: input.forestDir },
      },
      (error, stdout, stderr) => {
        // the list refuses a forest it can not read with exit 2 and its cure on stderr; a forest
        // with no registry at all is answered apart, as null
        const exitCode =
          error === null ? 0 : typeof error.code === 'number' ? error.code : 1;
        if (exitCode === 2 && stderr.includes('no forest registry'))
          return done(null);
        if (exitCode === 2)
          return fail(
            new ConstraintError('git.grove.list refused the forest', {
              forestDir: input.forestDir,
              stderr: stderr.trim().slice(0, 2000),
            }),
          );
        const parsed = schemaOfList.safeParse(
          ((): unknown => {
            try {
              return JSON.parse(stdout);
            } catch (thrown) {
              if (thrown instanceof SyntaxError) return null;
              throw thrown;
            }
          })(),
        );
        if (error || !parsed.success)
          return fail(
            new MalfunctionError('git.grove.list gave no json list', {
              forestDir: input.forestDir,
              exitCode,
              stderr: stderr.trim().slice(0, 2000),
            }),
          );
        return done(parsed.data);
      },
    );
  });

/**
 * .what = the groves in this laptop's forest, by name
 * .note = no probe: the tether's own dial is the probe, and its backoff redials a grove that does
 *         not answer (F22). a record the list marks unreadable is returned apart, so the caller
 *         can name it, never tether it
 * .note = a list that fails is thrown with its own cure, so the caller keeps its tethers and logs it
 * .note = null where the grove has no forest registry: a start reads that as no grove (F24), a
 *         reconcile as a fault that keeps its tethers (i013)
 */
const getAll = async (input: {
  forestDir: string;
}): Promise<{ groves: string[]; unreadable: string[] } | null> => {
  const records = await getAllRecords(input);
  if (!records) return null;
  const unreadable = records
    .filter((record) => record.row === 'unreadable')
    .flatMap((record) => [record.name]);
  const groves = records
    .filter((record) => record.row !== 'unreadable')
    .flatMap((record) => [record.name]);
  return { groves, unreadable };
};

/**
 * .what = one grove's record in this forest, or null where the forest names no such grove
 * .why = a send asks whether it reaches a grove, and by which ssh alias; both come from the one
 *        list the supervisor owns (i013), never from the registry's files
 * .note = a forest with no registry dir at all names no grove, so it answers null
 */
const getOne = async (input: {
  forestDir: string;
  grove: string;
}): Promise<{
  name: string;
  sshAlias: string | null;
  readable: boolean;
} | null> => {
  const records = (await getAllRecords(input)) ?? [];
  const record = records.find((found) => found.name === input.grove) ?? null;
  if (!record) return null;
  return {
    name: record.name,
    sshAlias: record.sshAlias ?? null,
    readable: record.row !== 'unreadable',
  };
};

/**
 * .what = the grove list sdk
 * .why = the forest dir is a dependency, so a test points it at a temp forest
 */
export const sdkGroveList = { getAll, getOne };
