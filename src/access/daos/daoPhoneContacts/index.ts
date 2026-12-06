import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import { join } from 'path';
import { z } from 'zod';

import { asErrorCode } from '@src/infra/errors/asErrorCode';
import { delFileIfUnchanged } from '@src/infra/fs/delFileIfUnchanged';
import { genFileExclusive } from '@src/infra/fs/genFileExclusive';

import { genPhoneCacheDir } from '../genPhoneCacheDir';
import { getOnePhoneCacheDir } from '../getOnePhoneCacheDir';

/**
 * .what = the format version the contacts file carries
 * .why = each tree runs its own installed rhachet-roles-bhuild, so a reader meets a file a newer
 *        writer wrote. an object with a version can grow a field; a bare list never can
 */
const PHONE_CONTACTS_VERSION = 1;

const schemaOfContacts = z.object({
  v: z.literal(PHONE_CONTACTS_VERSION),
  addresses: z.array(z.string()),
});

/**
 * .what = the file one seat's contacts live in
 * .why = contacts key by the clone's name — its slug, or its serial where it has none — so a grant
 *        made to a seat holds for whatever clone sits there next
 */
const getContactsPath = (input: { treeDir: string; clone: string }): string =>
  join(
    getOnePhoneCacheDir({ treeDir: input.treeDir }),
    'skill=phone.contacts',
    `clone=${input.clone}`,
    'contacts.json',
  );

/**
 * .what = reads one seat's contacts, as canonical address strings, and names the file when it
 *         can not be read
 * .why = a contacts file this reader can not read (a newer writer's, a hand-edited one) reads as
 *        no grants, named back: it must not block a send to a clone of the own tree, nor the
 *        `phone.contacts` command that rewrites it
 */
const getAll = async (input: {
  treeDir: string;
  clone: string;
}): Promise<{
  addresses: string[];
  unreadable: { path: string; reason: string } | null;
}> => {
  const path = getContactsPath(input);
  const text = await fs
    .readFile(path, 'utf8')
    .catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
  if (text === null) return { addresses: [], unreadable: null };
  const parsed = schemaOfContacts.safeParse(
    ((): unknown => {
      try {
        return JSON.parse(text);
      } catch (error) {
        if (error instanceof SyntaxError) return null;
        throw error;
      }
    })(),
  );
  if (!parsed.success)
    return {
      addresses: [],
      unreadable: {
        path,
        reason: 'phone contacts file has an unknown shape',
      },
    };
  return { addresses: parsed.data.addresses, unreadable: null };
};

/**
 * .what = writes one seat's contacts, deduped and sorted
 * .why = a sorted, deduped list makes a grant and a revoke idempotent byte for byte
 */
const set = async (input: {
  treeDir: string;
  clone: string;
  addresses: string[];
}): Promise<string[]> => {
  const addresses = [...new Set(input.addresses)].sort();
  await genPhoneCacheDir({ treeDir: input.treeDir });
  const path = getContactsPath(input);
  await fs.mkdir(join(path, '..'), { recursive: true });
  const temp = `${path}.tmp.${process.pid}`;
  const shape = { v: PHONE_CONTACTS_VERSION, addresses };
  await fs.writeFile(temp, `${JSON.stringify(shape, null, 2)}\n`);
  await fs.rename(temp, path);
  return addresses;
};

/**
 * .what = adds and drops addresses in one seat's contacts, against the book as it stands at the
 *         write, under a lock
 * .why = a grant waits on a human at a prompt and a hello over the network; a write built from a
 *        read made before that wait would drop a contact another grant added meanwhile. the lock
 *        makes the read and the write one step, so two grants or revokes never lose one another
 *
 * .note = a lock left by a process that died is broken once it is older than LOCK_STALE_MS
 */
const setDelta = async (input: {
  treeDir: string;
  clone: string;
  add: string[];
  del: string[];
}): Promise<{ addresses: string[]; isChanged: boolean }> => {
  const path = getContactsPath(input);
  await genPhoneCacheDir({ treeDir: input.treeDir });
  await fs.mkdir(join(path, '..'), { recursive: true });
  const lock = `${path}.lock`;
  const lockBytes = await genContactsLock({ lock });
  try {
    const { addresses: before } = await getAll(input);
    const dels = new Set(input.del);
    const after = [
      ...new Set([...before.filter((one) => !dels.has(one)), ...input.add]),
    ].sort();
    const isChanged = after.join('\n') !== [...before].sort().join('\n');
    if (!isChanged) return { addresses: before, isChanged };
    const addresses = await set({ ...input, addresses: after });
    return { addresses, isChanged };
  } finally {
    // free only the lock this writer took; one broken as stale is another writer's now
    await delFileIfUnchanged({ path: lock, bytesExpected: lockBytes });
  }
};

const LOCK_STALE_MS = 10_000;
const LOCK_WAIT_MS = 25;
const LOCK_TRIES = 400;

/**
 * .what = takes the contacts lock, or waits for it; breaks a stale one; returns the bytes it wrote
 * .why = one writer at a time per seat's book; a lock a dead process left must not wedge the book
 *
 * .note = each lock carries a token no other writer has. a stale lock is removed only if it still
 *         has the bytes read (`delFileIfUnchanged`): two waiters that both see one stale lock can
 *         not each remove it, since the second would find the first's fresh lock and leave it be
 */
const genContactsLock = async (input: { lock: string }): Promise<string> => {
  const bytes = `${process.pid} ${randomUUID()}\n`;
  for (const _attempt of Array.from({ length: LOCK_TRIES })) {
    const isTaken = await genFileExclusive({ path: input.lock, bytes });
    if (isTaken) return bytes;
    await delContactsLockIfStale({ lock: input.lock });
    await new Promise((done) => setTimeout(done, LOCK_WAIT_MS));
  }
  throw new MalfunctionError('the phone contacts lock was never released', {
    lock: input.lock,
    hint: `if no phone.contacts runs, remove it: rhx rmsafe ${input.lock}`,
  });
};

/**
 * .what = removes the contacts lock if it is stale and still the lock that was read
 * .why = a lock older than LOCK_STALE_MS was left by a writer that died; the compare before the
 *        delete keeps a fresh lock that replaced it in the meantime
 */
const delContactsLockIfStale = async (input: {
  lock: string;
}): Promise<void> => {
  const text = await fs.readFile(input.lock, 'utf8').catch((error: unknown) => {
    if (asErrorCode({ error }) === 'ENOENT') return null;
    throw error;
  });
  if (text === null) return;
  const stat = await fs.stat(input.lock).catch((error: unknown) => {
    if (asErrorCode({ error }) === 'ENOENT') return null;
    throw error;
  });
  if (!stat || Date.now() - stat.mtimeMs <= LOCK_STALE_MS) return;
  await delFileIfUnchanged({ path: input.lock, bytesExpected: text });
};

export const daoPhoneContacts = { getAll, set, setDelta };
