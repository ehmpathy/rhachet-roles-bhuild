import { createHash, randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import { join } from 'path';
import { z } from 'zod';

import { asErrorCode } from '@src/infra/errors/asErrorCode';

/**
 * .what = one (adapter, reach) pair the grove daemon listens on
 */
export interface PhoneDaemonReceiver {
  adapter: string;
  reach: string;
}

const schemaOfReceiver = z.object({
  v: z.literal(1),
  adapter: z.string().min(1),
  reach: z.string().min(1),
});

/**
 * .what = how one receiver fares, as the grove daemon last saw it: it listens, or it rests, with why
 * .why = a receiver is a socket in the daemon's memory; `phone.daemon get` runs in another process,
 *        so the daemon writes what it saw beside the registration, for a human to read
 * .note = no clock field: the daemon rewrites it each time the receiver starts or rests
 */
export interface PhoneDaemonReceiverStatus {
  status: 'LIVE' | 'RESTING';
  why: string | null;
  fix: string | null;
}

const schemaOfStatus = z.object({
  v: z.literal(1),
  status: z.enum(['LIVE', 'RESTING']),
  why: z.string().nullable(),
  fix: z.string().nullable(),
});

/**
 * .what = the dir of the receivers: one file per (adapter, reach) pair
 * .why = one file per pair, so an auth gen in one tree and an auth del in another never race on a
 *        shared list
 */
const getOneReceiversDir = (input: { daemonDir: string }): string =>
  join(input.daemonDir, 'receivers');

/**
 * .what = the file that names one receiver, by a hash of its adapter and reach
 * .why = a hash gives each pair one fixed, safe file name, so a repeat write lands on the same file
 */
const getOneReceiverPath = (input: {
  daemonDir: string;
  receiver: PhoneDaemonReceiver;
}): string =>
  join(
    getOneReceiversDir(input),
    `${createHash('sha256')
      .update(`${input.receiver.adapter}\n${input.receiver.reach}`)
      .digest('hex')
      .slice(0, 16)}.json`,
  );

/**
 * .what = every receiver the grove daemon listens on, sorted by adapter then reach
 * .why = the receiver host reads this each pass to know which listeners to start and stop
 * .note = a file that does not parse is skipped, never thrown on: one bad file must not stop the
 *         daemon that hosts every other receiver. the caller logs the paths it drops
 */
const getAll = async (input: {
  daemonDir: string;
}): Promise<{ receivers: PhoneDaemonReceiver[]; unreadable: string[] }> => {
  const names = await fs
    .readdir(getOneReceiversDir(input))
    .catch((error: unknown): string[] => {
      if (asErrorCode({ error }) === 'ENOENT') return [];
      throw error;
    });
  const found = await Promise.all(
    names
      .filter((name) => name.endsWith('.json'))
      .map(async (name) => {
        const path = join(getOneReceiversDir(input), name);
        const text = await fs.readFile(path, 'utf8').catch((error: unknown) => {
          if (asErrorCode({ error }) === 'ENOENT') return null;
          throw error;
        });
        if (text === null) return { path, receiver: null, isGone: true };
        const parsed = (() => {
          try {
            return schemaOfReceiver.safeParse(JSON.parse(text));
          } catch (error) {
            // a file that is not json at all names no receiver; it is reported as unreadable
            if (error instanceof SyntaxError) return null;
            throw error;
          }
        })();
        if (!parsed?.success) return { path, receiver: null, isGone: false };
        return {
          path,
          receiver: { adapter: parsed.data.adapter, reach: parsed.data.reach },
          isGone: false,
        };
      }),
  );
  return {
    receivers: found
      .flatMap((one) => (one.receiver ? [one.receiver] : []))
      .sort((a, b) =>
        `${a.adapter} ${a.reach}`.localeCompare(`${b.adapter} ${b.reach}`),
      ),
    unreadable: found
      .filter((one) => !one.receiver && !one.isGone)
      .flatMap((one) => [one.path]),
  };
};

/**
 * .what = registers a receiver with the grove daemon; a no-op when it is already there
 * .why = an auth gen must make sure the daemon listens for the adapter's replies; a repeat gen
 *        must not race another, so a temp file is renamed into place
 */
const findsert = async (input: {
  daemonDir: string;
  receiver: PhoneDaemonReceiver;
}): Promise<void> => {
  await fs.mkdir(getOneReceiversDir(input), { recursive: true });
  const path = getOneReceiverPath(input);
  // a temp name per write: two writes of one receiver from one process must not share a temp file
  const pathTemp = `${path}.${process.pid}.${randomUUID().slice(0, 8)}.tmp`;
  await fs.writeFile(
    pathTemp,
    `${JSON.stringify({ v: 1, ...input.receiver })}\n`,
  );
  await fs.rename(pathTemp, path);
};

/**
 * .what = drops a receiver and what the daemon last saw of it; a no-op when it is not there
 * .why = an auth del must end the listen for that pair; a repeat del must not fail
 */
const del = async (input: {
  daemonDir: string;
  receiver: PhoneDaemonReceiver;
}): Promise<void> => {
  await fs.rm(getOneReceiverPath(input), { force: true });
  await fs.rm(getOneStatusPath(input), { force: true });
};

/**
 * .what = the file of what the daemon last saw of one receiver, beside its registration
 * .why = a `.status` suffix, never `.json`, so the registry's scan never reads it as a receiver
 */
const getOneStatusPath = (input: {
  daemonDir: string;
  receiver: PhoneDaemonReceiver;
}): string => getOneReceiverPath(input).replace(/\.json$/, '.status');

/**
 * .what = what the daemon last saw of one receiver; null when it has seen naught, or the file is bad
 * .why = a bad or absent status says only that the daemon has not yet reported; `get` shows that,
 *        and never fails on it
 */
const getOneStatus = async (input: {
  daemonDir: string;
  receiver: PhoneDaemonReceiver;
}): Promise<PhoneDaemonReceiverStatus | null> => {
  const text = await fs
    .readFile(getOneStatusPath(input), 'utf8')
    .catch((error: unknown) => {
      if (asErrorCode({ error }) === 'ENOENT') return null;
      throw error;
    });
  if (text === null) return null;
  const parsed = (() => {
    try {
      return schemaOfStatus.safeParse(JSON.parse(text));
    } catch (error) {
      if (error instanceof SyntaxError) return null;
      throw error;
    }
  })();
  if (!parsed?.success) return null;
  return {
    status: parsed.data.status,
    why: parsed.data.why,
    fix: parsed.data.fix,
  };
};

/**
 * .what = writes what the daemon saw of one receiver; a rewrite overwrites
 * .why = a temp file renamed into place, so `get` never reads a half-written status
 */
const setStatus = async (input: {
  daemonDir: string;
  receiver: PhoneDaemonReceiver;
  status: PhoneDaemonReceiverStatus;
}): Promise<void> => {
  await fs.mkdir(getOneReceiversDir(input), { recursive: true });
  const path = getOneStatusPath(input);
  const pathTemp = `${path}.${process.pid}.${randomUUID().slice(0, 8)}.tmp`;
  await fs.writeFile(
    pathTemp,
    `${JSON.stringify({ v: 1, ...input.status })}\n`,
  );
  await fs.rename(pathTemp, path);
};

export const daoPhoneDaemonReceivers = {
  getAll,
  findsert,
  del,
  getOneStatus,
  setStatus,
};
