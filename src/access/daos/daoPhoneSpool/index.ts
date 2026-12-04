import { promises as fs } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import { asIsoTimeStamp, type IsoTimeStamp } from 'iso-time';
import { join } from 'path';
import { z } from 'zod';

import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';
import { PHONE_TEXT_STATUSES } from '@src/domain.objects/phone/PhoneTextStatus';
import { asErrorCode } from '@src/infra/errors/asErrorCode';
import { genFileExclusive } from '@src/infra/fs/genFileExclusive';

/**
 * .what = the format version every spool entry carries
 * .why = the grove writes an entry with its installed package, and a laptop reads it with its own;
 *        a version the reader does not know is named as unreadable, never guessed at
 */
const PHONE_SPOOL_ENTRY_VERSION = 1;

/**
 * .what = the shape of one spool entry: the `in` copy of a text, as the puller writes it
 */
const schemaOfEntry = z.object({
  v: z.literal(PHONE_SPOOL_ENTRY_VERSION),
  record: z.object({
    uuid: z.string(),
    way: z.literal('in'),
    group: z.string().nullable(),
    re: z.string().nullable(),
    from: z.string(),
    to: z.string(),
    what: z.string(),
    status: z.enum(PHONE_TEXT_STATUSES),
    reason: z.string().nullable(),
  }),
});

/**
 * .what = the name a grove, a tree, or a uuid may carry in a spool path
 * .why = each rides into a dir name here and into a remote shell on the pull; a name of this shape
 *        has no slash, quote, space, or shell char
 */
const PATTERN_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

const assertNamePlain = (input: { kind: string; name: string }): void => {
  if (!PATTERN_NAME.test(input.name))
    throw new MalfunctionError(`spool ${input.kind} is not a plain name`, {
      [input.kind]: input.name,
    });
};

/**
 * .what = the dir of one puller grove in the spool: its marker and one dir per tree
 */
const asGroveDir = (input: { spoolDir: string; grove: string }): string => {
  assertNamePlain({ kind: 'grove', name: input.grove });
  return join(input.spoolDir, `grove=${input.grove}`);
};

/**
 * .what = the path of one entry, `<spool>/grove=<grove>/tree=<tree>/<uuid>.json`
 */
const asEntryPath = (input: {
  spoolDir: string;
  grove: string;
  tree: string;
  uuid: string;
}): string => {
  assertNamePlain({ kind: 'tree', name: input.tree });
  assertNamePlain({ kind: 'uuid', name: input.uuid });
  return join(asGroveDir(input), `tree=${input.tree}`, `${input.uuid}.json`);
};

/**
 * .what = whether a grove has pulled from this one: its `.puller` marker, which each pull touches
 * .why = a text is spooled only for a grove known to pull; any other grove would leave it unread
 *        forever, so the send is refused with the cure instead (F04)
 */
const isPullerKnown = async (input: {
  spoolDir: string;
  grove: string;
}): Promise<boolean> =>
  fs.stat(join(asGroveDir(input), '.puller')).then(
    () => true,
    (error: unknown) => {
      if (asErrorCode({ error }) === 'ENOENT') return false;
      throw error;
    },
  );

/**
 * .what = when a grove last pulled from this one: the mtime of its `.puller` marker; null if never
 * .why = a sender whose text waits on a pull reads this to know whether the puller is alive (case=4)
 */
const getOnePullerSeenAt = async (input: {
  spoolDir: string;
  grove: string;
}): Promise<IsoTimeStamp | null> =>
  fs.stat(join(asGroveDir(input), '.puller')).then(
    // a fresh Date: a stat's own Date comes from outside a test realm, which iso-time rejects there
    (stat) => asIsoTimeStamp(new Date(stat.mtimeMs)),
    (error: unknown) => {
      if (asErrorCode({ error }) === 'ENOENT') return null;
      throw error;
    },
  );

/**
 * .what = findserts the `in` copy of one text into a puller grove's spool, by its uuid
 * .why = a laptop takes no inbound connection, so the grove keeps the text until the laptop's
 *        daemon pulls it; one line per entry, so the pull reads it as `<uuid>\t<json>`
 * .note = an entry that is already there is kept as is: the exclusive write reports a lost claim
 *         rather than throw, so a repeat of the same uuid is a no-op
 */
const gen = async (input: {
  spoolDir: string;
  grove: string;
  tree: string;
  record: PhoneTextRecord;
}): Promise<{ path: string }> => {
  const path = asEntryPath({ ...input, uuid: input.record.uuid });
  await fs.mkdir(join(path, '..'), { recursive: true });
  const shape = {
    v: PHONE_SPOOL_ENTRY_VERSION,
    record: { ...input.record, way: 'in' as const },
  };
  const parsed = schemaOfEntry.safeParse(shape);
  if (!parsed.success)
    throw new MalfunctionError('phone spool entry is not writable as is', {
      uuid: input.record.uuid,
      issues: parsed.error.issues.map((issue) => issue.message),
    });
  await genFileExclusive({ path, bytes: `${JSON.stringify(shape)}\n` });
  return { path };
};

/**
 * .what = removes one entry from a puller grove's spool; false when it was not there
 * .why = a withdraw before the pull takes the text back here; one after it finds naught, since
 *        the laptop already has the text
 */
const del = async (input: {
  spoolDir: string;
  grove: string;
  tree: string;
  uuid: string;
}): Promise<{ isRemoved: boolean }> => {
  const path = asEntryPath(input);
  return fs.rm(path).then(
    () => ({ isRemoved: true }),
    (error: unknown) => {
      if (asErrorCode({ error }) === 'ENOENT') return { isRemoved: false };
      throw error;
    },
  );
};

/**
 * .what = parses the json of one pulled entry; a shape this reader does not know is named
 * .why = the pull reads entries a grove wrote with its own package; one it can not read must be
 *        named back with its cure and left in the spool, never acked away nor let halt the rest
 */
const asRecordOfEntry = (input: {
  json: string;
}):
  | { record: PhoneTextRecord; reason: null }
  | { record: null; reason: string } => {
  const value = ((): unknown => {
    try {
      return JSON.parse(input.json);
    } catch (error) {
      if (error instanceof SyntaxError) return null;
      throw error;
    }
  })();
  if (value === null)
    return { record: null, reason: 'phone spool entry is not json' };
  const parsed = schemaOfEntry.safeParse(value);
  if (!parsed.success)
    return { record: null, reason: 'phone spool entry has an unknown shape' };
  return { record: new PhoneTextRecord(parsed.data.record), reason: null };
};

/**
 * .what = whether a grove's pull has read one spooled entry, though the entry still sits unacked
 * .why = a pull acks an entry only on the NEXT pull, so a present entry is not proof it is unread;
 *        a withdraw that removed it would report WITHDRAWN for a text the puller already has
 * .note = a pull touches the `.puller` marker after it reads the entries, so an entry no newer than
 *         the marker was read. the other way errs safe: an entry that landed while a pull read is
 *         called pulled, and its withdraw is refused, though the next pull takes it anyway
 */
const isEntryPulled = async (input: {
  spoolDir: string;
  grove: string;
  tree: string;
  uuid: string;
}): Promise<boolean> => {
  const statOrNull = (path: string) =>
    fs.stat(path).then(
      (stat) => stat,
      (error: unknown) => {
        if (asErrorCode({ error }) === 'ENOENT') return null;
        throw error;
      },
    );
  const entry = await statOrNull(asEntryPath(input));
  // the tree's own marker: a pull of another tree of the grove never touches it
  const marker = await statOrNull(
    join(asGroveDir(input), `tree=${input.tree}`, '.puller'),
  );
  if (!entry || !marker) return false;
  return entry.mtimeMs <= marker.mtimeMs;
};

export const daoPhoneSpool = {
  isPullerKnown,
  getOnePullerSeenAt,
  isEntryPulled,
  gen,
  del,
  asRecordOfEntry,
};
