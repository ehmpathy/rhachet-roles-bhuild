import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';

import { asErrorCode } from '@src/infra/errors/asErrorCode';

/**
 * .what = findsert a dir and a `.gitignore` in it that ignores every file within
 * .why = a dir whose files carry a clock (a lock lease, a record age) must never be seen by git,
 *        whether or not the consumer tracks the dir around it (rule.forbid.timestamps-in-tracked-files)
 *
 * .note = findsert: the exclusive create is atomic, so two writers that race cannot both write,
 *         and an extant `.gitignore` (a human's edit among them) is kept as found
 */
export const genDirSelfIgnored = (input: { dir: string }): void => {
  // findsert the dir
  mkdirSync(input.dir, { recursive: true });

  // write the ignore only if absent; only an extant ignore is expected, every other fault surfaces
  try {
    writeFileSync(join(input.dir, '.gitignore'), '*\n', { flag: 'wx' });
  } catch (error) {
    if (asErrorCode({ error }) !== 'EEXIST') throw error;
  }
};
