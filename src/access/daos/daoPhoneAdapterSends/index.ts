import { promises as fs } from 'fs';
import { ConstraintError } from 'helpful-errors';
import { join } from 'path';
import { z } from 'zod';

import { genPhoneCacheDir } from '../genPhoneCacheDir';
import { getOnePhoneCacheDir } from '../getOnePhoneCacheDir';

const schemaOfLine = z.object({
  uuid: z.string(),
  to: z.string(),
  atMs: z.number(),
});

/**
 * .what = one admitted adapter send, as the cap counts it
 */
export type PhoneAdapterSend = z.infer<typeof schemaOfLine>;

/**
 * .what = the dir of one seat's ledger buckets
 * .why = it sits in the self-ignored phone cache, beside the seat's mailbox, so its clock values
 *        never enter a tracked file; the mailbox reads only its own record files
 */
const getLedgerDir = (input: { treeDir: string; clone: string }): string =>
  join(
    getOnePhoneCacheDir({ treeDir: input.treeDir }),
    'skill=phone.text',
    `clone=${input.clone}`,
    'adapter.sent',
  );

/**
 * .what = the one fixed width of a ledger bucket, and the longest window a caller may ask for
 * .why = the dao owns the width, so a caller that changes its window never re-scales the ordinals
 *        and strands old buckets; a window no longer than one bucket spans at most two buckets
 */
const BUCKET_WIDTH_MS = 60_000;

/**
 * .what = throws a ConstraintError when a window is wider than one bucket
 * .why = a wider window would span more than the two buckets a read looks in, and count low
 */
const assertWindowFits = (input: { withinMs: number }): void => {
  if (input.withinMs <= BUCKET_WIDTH_MS) return;
  throw new ConstraintError(
    `a ledger window of ${input.withinMs} ms is wider than the bucket of ${BUCKET_WIDTH_MS} ms`,
    { withinMs: input.withinMs, bucketWidthMs: BUCKET_WIDTH_MS },
  );
};

/**
 * .what = the ordinal of the fixed-width bucket an instant falls in
 * .why = each bucket is its own append-only file, so a prune deletes a whole bucket and never
 *        rewrites a file another send appends to
 */
const asBucketOrdinal = (input: { atMs: number }): number =>
  Math.floor(input.atMs / BUCKET_WIDTH_MS);

/**
 * .what = the file name of one window bucket
 * .why = the ordinal in the name lets a reader pick the two buckets a window can span
 */
const asBucketName = (input: { ordinal: number }): string =>
  `bucket=${input.ordinal}.jsonl`;

/**
 * .what = the sends one bucket file lists, or none if the file is absent
 * .why = a torn line from a crash mid-append counts as no send: the ledger guards a loop, it is
 *        no audit
 */
const getAllOfBucket = async (input: {
  dir: string;
  ordinal: number;
}): Promise<PhoneAdapterSend[]> => {
  const text = await fs
    .readFile(join(input.dir, asBucketName(input)), 'utf8')
    .catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return '';
      throw error;
    });
  return text.split('\n').flatMap((line) => {
    if (!line.trim()) return [];
    const parsed = schemaOfLine.safeParse(
      ((): unknown => {
        try {
          return JSON.parse(line);
        } catch (error) {
          if (error instanceof SyntaxError) return null;
          throw error;
        }
      })(),
    );
    return parsed.success ? [parsed.data] : [];
  });
};

/**
 * .what = every send of one seat within the last window, oldest first
 * .why = the per-seat send cap counts the sends of the last minute; older lines never count
 * .note = a window spans at most two buckets: the one `nowMs` falls in, and the one before it
 */
const getAllWithin = async (input: {
  treeDir: string;
  clone: string;
  withinMs: number;
  nowMs: number;
}): Promise<PhoneAdapterSend[]> => {
  assertWindowFits(input);
  const dir = getLedgerDir(input);
  const ordinal = asBucketOrdinal({ atMs: input.nowMs });
  const sends = [
    ...(await getAllOfBucket({ dir, ordinal: ordinal - 1 })),
    ...(await getAllOfBucket({ dir, ordinal })),
  ];
  return sends
    .filter((send) => input.nowMs - send.atMs < input.withinMs)
    .sort((a, b) => a.atMs - b.atMs);
};

/**
 * .what = appends one send to its window bucket, and deletes buckets past the window
 * .why = append-only: two sends of one seat at once each add their own line, so the count never
 *        reads low, and no temp file or rename can collide
 * .note = an intrinsic append (the count of sends), idempotent by uuid: a re-run adds no second
 *         line. the uuid check reads before the append, so it guards the series re-run of one
 *         send; two processes never send one uuid
 */
const set = async (input: {
  treeDir: string;
  clone: string;
  send: PhoneAdapterSend;
  withinMs: number;
}): Promise<void> => {
  const kept = await getAllWithin({ ...input, nowMs: input.send.atMs });
  if (kept.some((send) => send.uuid === input.send.uuid)) return;
  await genPhoneCacheDir({ treeDir: input.treeDir });
  const dir = getLedgerDir(input);
  await fs.mkdir(dir, { recursive: true });
  const ordinal = asBucketOrdinal({ atMs: input.send.atMs });
  await fs.appendFile(
    join(dir, asBucketName({ ordinal })),
    `${JSON.stringify(input.send)}\n`,
  );
  await delAllBucketsBefore({ dir, ordinal: ordinal - 1 });
};

/**
 * .what = deletes each bucket older than the given ordinal
 * .why = no window can reach a bucket two windows back, so it is safe to drop whole
 */
const delAllBucketsBefore = async (input: {
  dir: string;
  ordinal: number;
}): Promise<void> => {
  const names = await fs.readdir(input.dir);
  const stale = names.filter((name) => {
    const found = /^bucket=(-?\d+)\.jsonl$/.exec(name);
    return found !== null && Number(found[1]) < input.ordinal;
  });
  await Promise.all(
    stale.map((name) => fs.rm(join(input.dir, name), { force: true })),
  );
};

export const daoPhoneAdapterSends = { getAllWithin, set };
