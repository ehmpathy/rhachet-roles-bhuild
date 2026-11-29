import { readFile } from 'fs/promises';
import { join } from 'path';

import { isErrorOfAbsentFile } from './isErrorOfAbsentFile';

/**
 * .what = the seen mark of one seat, as the bulletin skill writes it, or '' when it has none
 * .why = the moot check reads it to know whether the seat already read the post a wake names
 *
 * .note = the mark is the board's contract: `<tree>/.agent/.bulletin/seen.<serial>`
 */
export const getOnePhoneWakeSeenMark = async (input: {
  treeDir: string;
  serial: string;
}): Promise<string> => {
  const path = join(
    input.treeDir,
    '.agent',
    '.bulletin',
    `seen.${input.serial}`,
  );
  return readFile(path, 'utf8').catch((error: unknown) => {
    if (isErrorOfAbsentFile({ error })) return '';
    throw error;
  });
};
