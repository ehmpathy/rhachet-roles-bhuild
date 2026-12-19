import { promises as fs } from 'fs';
import { join } from 'path';

import { asGroveNameFromFile } from './asGroveNameFromFile';

/**
 * .what = the name of every grove in this grove's registry, `<forestDir>/groves/<grove>.json`
 * .why = a daemon that pulls reaches out to each grove it knows; the registry is the one list of
 *        them, the same one `rhx git.grove.list` reads
 */
export const getAllGitGroveNames = async (input: {
  forestDir: string;
}): Promise<string[]> => {
  const names = await fs
    .readdir(join(input.forestDir, 'groves'))
    .catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return [];
      throw error;
    });
  const groves = names.flatMap((file) => {
    const grove = asGroveNameFromFile({ file });
    return grove === null ? [] : [grove];
  });
  return groves.sort();
};
