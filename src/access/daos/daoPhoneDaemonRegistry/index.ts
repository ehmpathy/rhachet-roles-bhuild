import { createHash, randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import { join } from 'path';

import { asErrorCode } from '@src/infra/errors/asErrorCode';

/**
 * .what = the dir of the trees the grove daemon serves: one file per tree, its content the tree dir
 * .why = one file per tree, never one shared list: two senders that wake the daemon at once each
 *        write their own file, so neither can lose the other's tree to a read-modify-write
 * .note = no clock value is stored; how long a tree has been quiet lives in the daemon's memory
 */
const getOneTreesDir = (input: { daemonDir: string }): string =>
  join(input.daemonDir, 'trees');

/**
 * .what = the file that names one tree, by a hash of its dir
 * .why = a hash gives each tree one fixed, safe file name, so a repeat write lands on the same file
 */
const getOneTreePath = (input: {
  daemonDir: string;
  treeDir: string;
}): string =>
  join(
    getOneTreesDir(input),
    `${createHash('sha256').update(input.treeDir).digest('hex').slice(0, 16)}.tree`,
  );

/**
 * .what = every tree the grove daemon serves, sorted
 * .why = the daemon walks this each pass to say the QUEUED texts of each tree it serves
 * .note = a file whose content can not be read as a dir is skipped; it names no tree
 */
const getAll = async (input: { daemonDir: string }): Promise<string[]> => {
  const names = await fs
    .readdir(getOneTreesDir(input))
    .catch((error: unknown): string[] => {
      if (asErrorCode({ error }) === 'ENOENT') return [];
      throw error;
    });
  const trees = await Promise.all(
    names
      .filter((name) => name.endsWith('.tree'))
      .map((name) =>
        fs
          .readFile(join(getOneTreesDir(input), name), 'utf8')
          .catch((error: unknown) => {
            if (asErrorCode({ error }) === 'ENOENT') return '';
            throw error;
          }),
      ),
  );
  return trees
    .map((text) => text.trim())
    .filter((text) => text.startsWith('/'))
    .sort();
};

/**
 * .what = registers a tree with the grove daemon; a no-op when it is already there
 * .why = a send must make sure the daemon serves its tree; a repeat send must not change a file
 *        or race a send from another tree, so a temp file is renamed into place
 */
const findsert = async (input: {
  daemonDir: string;
  treeDir: string;
}): Promise<void> => {
  await fs.mkdir(getOneTreesDir(input), { recursive: true });
  const path = getOneTreePath(input);
  // a temp name per write: two writes of one tree from one process must not share a temp file
  const pathTemp = `${path}.${process.pid}.${randomUUID().slice(0, 8)}.tmp`;
  await fs.writeFile(pathTemp, `${input.treeDir}\n`);
  await fs.rename(pathTemp, path);
};

/**
 * .what = drops a tree from the grove daemon; a no-op when it is not there
 * .why = a tree that is gone or quiet must stop to be served; a repeat drop must not fail
 */
const del = async (input: {
  daemonDir: string;
  treeDir: string;
}): Promise<void> => {
  await fs.rm(getOneTreePath(input), { force: true });
};

/**
 * .what = the root of the trees whose replies the grove hears: each tree that texted an app that
 *         answers. it nests the same one-file-per-tree layout as the say roll
 * .why = a human may answer an hour later or the next day, long after the tree went quiet and
 *        dropped from the say roll; the receiver searches this roll too, so the reply still finds
 *        its seat
 * .note = it never drops a tree for quiet: a reply has no deadline. a tree whose dir is gone reads
 *         as no mailboxes, so a stale entry costs one empty read per inbound text
 */
const getOneRepliesRoot = (input: { daemonDir: string }): string =>
  join(input.daemonDir, 'roll=replies');

/**
 * .what = every tree whose replies the grove hears, sorted
 */
const getAllOfReplies = async (input: {
  daemonDir: string;
}): Promise<string[]> => getAll({ daemonDir: getOneRepliesRoot(input) });

/**
 * .what = files a tree on the replies roll; a no-op when it is already there
 * .why = a text into an app that answers must leave its tree findable for the reply
 */
const findsertOfReplies = async (input: {
  daemonDir: string;
  treeDir: string;
}): Promise<void> =>
  findsert({ daemonDir: getOneRepliesRoot(input), treeDir: input.treeDir });

export const daoPhoneDaemonRegistry = {
  getAll,
  findsert,
  del,
  getAllOfReplies,
  findsertOfReplies,
};
