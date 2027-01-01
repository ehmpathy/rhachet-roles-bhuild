import { promises as fs } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import { asIsoTimeStamp, type IsoTimeStamp } from 'iso-time';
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
 * .what = the shape of one spool entry: the `in` copy of a text, as the sender's grove writes it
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
 * .why = each rides into a dir name here and into the remote command a tether runs; a name of this shape
 *        has no slash, quote, space, or shell char
 */
const PATTERN_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/**
 * .what = fails loud when a name is not of PATTERN_NAME
 * .why = a name that reached a path or a remote command unchecked could leave the spool dir or
 *        inject shell; the check sits at the dao, so every path through it passes
 */
const assertNamePlain = (input: { kind: string; name: string }): void => {
  if (!PATTERN_NAME.test(input.name))
    throw new MalfunctionError(`spool ${input.kind} is not a plain name`, {
      [input.kind]: input.name,
    });
};

/**
 * .what = the dir of one laptop in the spool: its marker and one dir per tree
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
 * .what = the path of one entry the grove reader claimed for an offer, `<uuid>.offered.json`
 */
const asEntryOfferedPath = (input: {
  spoolDir: string;
  grove: string;
  tree: string;
  uuid: string;
}): string => asEntryPath(input).replace(/\.json$/, '.offered.json');

/**
 * .what = whether a laptop's tether has reached this grove: its `.puller` marker, which each
 *         heartbeat of the grove reader touches
 * .why = a text is spooled only for a laptop known to reach here; any other would leave it unread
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
 * .what = when a laptop's tether last reached this grove: the mtime of its `.puller` marker; null
 *         if never
 * .why = a sender whose text is spooled reads this to know whether the laptop is alive (i009)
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
 * .what = findserts the `in` copy of one text into a laptop's spool on this grove, by its uuid
 * .why = a laptop takes no inbound connection, so the grove keeps the text until the grove reader
 *        offers it down the laptop's tether; one line per entry, so the offer carries it whole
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
 * .what = removes one unclaimed entry from a laptop's spool on this grove; false when it was not there
 * .why = a withdraw before the offer takes the text back here. the grove reader claims an entry by
 *        its rename before it offers it, so once claimed, `<uuid>.json` is gone and this finds naught:
 *        the unlink and the rename meet on one name, and exactly one wins (i006)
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
 * .what = parses the json of one offered entry; a shape this laptop does not know is named
 * .why = the laptop reads entries a grove wrote with its own package; one it can not read gets no
 *        answer and stays in the spool for a laptop that can, named in the tally, never kept as a
 *        guess nor let halt the rest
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
 * .what = whether the grove reader has claimed one spooled entry for an offer, though the laptop
 *         has not answered
 * .why = the reader renames `<uuid>.json` to `<uuid>.offered.json` before it offers the entry, and a
 *        withdraw removes only `<uuid>.json`, so the rename is the one point a withdraw and an offer
 *        meet: exactly one wins (i006). this read only names which, once the withdraw has lost
 */
const isEntryOffered = async (input: {
  spoolDir: string;
  grove: string;
  tree: string;
  uuid: string;
}): Promise<boolean> =>
  fs.stat(asEntryOfferedPath(input)).then(
    () => true,
    (error: unknown) => {
      if (asErrorCode({ error }) === 'ENOENT') return false;
      throw error;
    },
  );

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
 * .note = the grove reader (`phone.spool.read.mjs`) is the shipped writer, since it runs with node
 *         alone; this is the typed writer of the same shape, for a seeded spool. the reader's suite
 *         reads a receipt the reader wrote through `getOneReceipt`, which pins the two to one shape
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
 * .what = one receipt as read: its parse, or why it could not be parsed; the read is null when no
 *         receipt is there at all
 */
export type PhoneTextReceiptFound =
  | { receipt: PhoneTextReceipt; unreadable: null }
  | { receipt: null; unreadable: string };

/**
 * .what = reads the receipt of one text; null when there is none
 * .why = a receipt is written only on an ack, so one that is there proves a take, even when this
 *        grove's package can not parse it: the laptop's reader wrote it, and may be newer. so a
 *        receipt this reader can not parse is named unreadable, never read as none
 */
const getOneReceipt = async (input: {
  spoolDir: string;
  grove: string;
  tree: string;
  uuid: string;
}): Promise<PhoneTextReceiptFound | null> => {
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
 * .what = parses one receipt file; unreadable, with its cause, for a shape this reader does not know
 */
const asReceiptOfJson = (input: { json: string }): PhoneTextReceiptFound => {
  const value = ((): unknown => {
    try {
      return JSON.parse(input.json);
    } catch (error) {
      if (error instanceof SyntaxError) return undefined;
      throw error;
    }
  })();
  if (value === undefined)
    return { receipt: null, unreadable: 'phone spool receipt is not json' };
  const parsed = schemaOfReceipt.safeParse(value);
  if (!parsed.success)
    return {
      receipt: null,
      unreadable: 'phone spool receipt has an unknown shape',
    };
  return {
    receipt: new PhoneTextReceipt({
      ...parsed.data.receipt,
      takenAt: asIsoTimeStamp(parsed.data.receipt.takenAt),
    }),
    unreadable: null,
  };
};

export const daoPhoneSpool = {
  isPullerKnown,
  getOnePullerSeenAt,
  isEntryOffered,
  gen,
  del,
  asRecordOfEntry,
  genReceipt,
  getOneReceipt,
};
