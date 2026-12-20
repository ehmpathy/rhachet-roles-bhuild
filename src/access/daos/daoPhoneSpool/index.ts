import { promises as fs } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import {
  asIsoTimeStamp,
  type IsoTimeStamp,
  toMillisecondsSinceEpoch,
} from 'iso-time';
import { join } from 'path';
import { z } from 'zod';

import { PhoneTextReceipt } from '@src/domain.objects/phone/PhoneTextReceipt';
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

/**
 * .what = the shape of one receipt file, `<uuid>.receipt.json`
 */
const schemaOfReceipt = z.object({
  v: z.literal(PHONE_SPOOL_ENTRY_VERSION),
  receipt: z.object({
    text: z.object({ uuid: z.string() }),
    tree: z.string(),
    takenBy: z.string(),
    takenAt: z.string(),
    answer: z.enum(['KEPT', 'REFUSED']),
    reason: z.string().nullable(),
  }),
});

/**
 * .what = the path of one receipt, `<spool>/grove=<grove>/tree=<tree>/<uuid>.receipt.json`
 * .note = the suffix keeps it out of every `*.json` entry scan that excludes `*.receipt.json`
 */
const asReceiptPath = (input: {
  spoolDir: string;
  grove: string;
  tree: string;
  uuid: string;
}): string => {
  assertNamePlain({ kind: 'tree', name: input.tree });
  assertNamePlain({ kind: 'uuid', name: input.uuid });
  return join(
    asGroveDir(input),
    `tree=${input.tree}`,
    `${input.uuid}.receipt.json`,
  );
};

/**
 * .what = findserts the receipt of one text a laptop answered; a receipt already there is kept
 * .why = the receipt is the grove's own proof the text was taken (i014); a repeat ack must not
 *        overwrite the first answer, so the write is exclusive, as an entry's is (i011)
 */
const genReceipt = async (input: {
  spoolDir: string;
  grove: string;
  receipt: PhoneTextReceipt;
}): Promise<{ path: string }> => {
  const path = asReceiptPath({
    spoolDir: input.spoolDir,
    grove: input.grove,
    tree: input.receipt.tree,
    uuid: input.receipt.text.uuid,
  });
  await fs.mkdir(join(path, '..'), { recursive: true });
  const shape = { v: PHONE_SPOOL_ENTRY_VERSION, receipt: { ...input.receipt } };
  await genFileExclusive({ path, bytes: `${JSON.stringify(shape)}\n` });
  return { path };
};

/**
 * .what = reads the receipt of one text; null when there is none, or none this reader can parse
 */
const getOneReceipt = async (input: {
  spoolDir: string;
  grove: string;
  tree: string;
  uuid: string;
}): Promise<PhoneTextReceipt | null> => {
  const json = await fs.readFile(asReceiptPath(input), 'utf8').then(
    (bytes) => bytes,
    (error: unknown) => {
      if (asErrorCode({ error }) === 'ENOENT') return null;
      throw error;
    },
  );
  if (json === null) return null;
  return asReceiptOfJson({ json });
};

/**
 * .what = parses one receipt file; null for a shape this reader does not know
 */
const asReceiptOfJson = (input: { json: string }): PhoneTextReceipt | null => {
  const value = ((): unknown => {
    try {
      return JSON.parse(input.json);
    } catch (error) {
      if (error instanceof SyntaxError) return null;
      throw error;
    }
  })();
  const parsed = schemaOfReceipt.safeParse(value);
  if (!parsed.success) return null;
  return new PhoneTextReceipt({
    ...parsed.data.receipt,
    takenAt: asIsoTimeStamp(parsed.data.receipt.takenAt),
  });
};

/**
 * .what = marks one entry as taken: findserts its receipt, then removes the entry
 * .why = the order is the invariant (i014): at no moment does the grove lack both the entry and
 *        its receipt, so a withdraw or a status read mid-ack always finds one of the two
 * .note = idempotent: a repeat finds the receipt and an absent entry, and changes naught
 */
const setEntryAsTaken = async (input: {
  spoolDir: string;
  grove: string;
  receipt: PhoneTextReceipt;
}): Promise<{ isRemoved: boolean }> => {
  await genReceipt(input);
  return del({
    spoolDir: input.spoolDir,
    grove: input.grove,
    tree: input.receipt.tree,
    uuid: input.receipt.text.uuid,
  });
};

/**
 * .what = removes every receipt of a grove taken at or before `until`
 * .why = a receipt is kept at least 24h (i014); the grove reader passes `until` = now − 24h on
 *        start and on each heartbeat, so the bound is a floor, never a cap
 * .note = an unreadable receipt is kept, never removed blind: its age is unknown
 */
const delReceiptsTakenUntil = async (input: {
  spoolDir: string;
  grove: string;
  until: IsoTimeStamp;
}): Promise<{ removed: string[] }> => {
  const groveDir = asGroveDir(input);
  const asNamesOrEmpty = (dir: string) =>
    fs.readdir(dir).then(
      (names) => names,
      (error: unknown) => {
        if (asErrorCode({ error }) === 'ENOENT') return [] as string[];
        throw error;
      },
    );
  const treeDirs = (await asNamesOrEmpty(groveDir)).filter((name) =>
    name.startsWith('tree='),
  );
  const untilMs = toMillisecondsSinceEpoch(input.until);
  const removed: string[] = [];
  for (const treeDir of treeDirs) {
    const names = (await asNamesOrEmpty(join(groveDir, treeDir))).filter(
      (name) => name.endsWith('.receipt.json'),
    );
    for (const name of names) {
      const path = join(groveDir, treeDir, name);
      const receipt = asReceiptOfJson({
        json: await fs.readFile(path, 'utf8'),
      });
      if (!receipt) continue;
      if (toMillisecondsSinceEpoch(receipt.takenAt) > untilMs) continue;
      await fs.rm(path, { force: true });
      removed.push(path);
    }
  }
  return { removed };
};

export const daoPhoneSpool = {
  isPullerKnown,
  getOnePullerSeenAt,
  isEntryPulled,
  gen,
  del,
  asRecordOfEntry,
  genReceipt,
  getOneReceipt,
  setEntryAsTaken,
  delReceiptsTakenUntil,
};
