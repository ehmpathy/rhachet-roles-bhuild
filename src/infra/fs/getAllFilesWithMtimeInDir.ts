import { promises as fs } from 'fs';
import { join } from 'path';

/**
 * .what = each file in one dir whose name ends with a suffix, with when it last changed
 * .why = a dir another process rewrites (an install, a rebuild) can lose a file between the
 *        list and the stat; a file that vanished mid-read is not there, never a crash
 * .note = an absent dir, or a path that is a file, reads as none
 */
export const getAllFilesWithMtimeInDir = async (input: {
  dir: string;
  suffix: string;
}): Promise<{ name: string; mtimeMs: number }[]> => {
  // list the dir; absent or not a dir reads as empty
  const names = await fs
    .readdir(input.dir)
    .catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return [];
      throw error;
    });

  // stat each match; one that vanished since the list is skipped
  const stats = await Promise.all(
    names
      .filter((name) => name.endsWith(input.suffix))
      .map(async (name) => {
        const stat = await fs
          .stat(join(input.dir, name))
          .catch((error: NodeJS.ErrnoException) => {
            if (error.code === 'ENOENT') return null;
            throw error;
          });
        return stat ? { name, mtimeMs: stat.mtimeMs } : null;
      }),
  );
  return stats.filter(
    (one): one is { name: string; mtimeMs: number } => one !== null,
  );
};
