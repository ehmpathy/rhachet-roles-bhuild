import { existsSync, readFileSync, writeFileSync } from 'fs';
import * as path from 'path';
import { genTempDir, getError, given, then, when } from 'test-fns';

import { genDirSelfIgnored } from './genDirSelfIgnored';

describe('genDirSelfIgnored', () => {
  given('[case1] a dir that does not exist', () => {
    when('[t0] findserted', () => {
      then('the dir and an ignore of every file in it are made', () => {
        const root = genTempDir({ slug: 'dir-self-ignored-absent' });
        const dir = path.join(root, 'a', 'b');
        genDirSelfIgnored({ dir });
        expect(readFileSync(path.join(dir, '.gitignore'), 'utf-8')).toEqual(
          '*\n',
        );
      });
    });

    when('[t1] findserted twice', () => {
      then('the second run converges, with no fault', () => {
        const root = genTempDir({ slug: 'dir-self-ignored-twice' });
        const dir = path.join(root, 'cache');
        genDirSelfIgnored({ dir });
        genDirSelfIgnored({ dir });
        expect(readFileSync(path.join(dir, '.gitignore'), 'utf-8')).toEqual(
          '*\n',
        );
      });
    });
  });

  given('[case2] a dir whose ignore a human already edited', () => {
    when('[t0] findserted', () => {
      then('the extant ignore is kept as found', () => {
        const root = genTempDir({ slug: 'dir-self-ignored-extant' });
        genDirSelfIgnored({ dir: root });
        writeFileSync(path.join(root, '.gitignore'), '*\n!keep.md\n');
        genDirSelfIgnored({ dir: root });
        expect(readFileSync(path.join(root, '.gitignore'), 'utf-8')).toEqual(
          '*\n!keep.md\n',
        );
      });
    });
  });

  given('[case3] a path where a file sits in place of the dir', () => {
    when('[t0] findserted', () => {
      then('the fault surfaces, never swallowed', async () => {
        const root = genTempDir({ slug: 'dir-self-ignored-file' });
        const dir = path.join(root, 'cache');
        writeFileSync(dir, 'not a dir');
        const error = await getError(() => genDirSelfIgnored({ dir }));
        expect(error.message).toContain('EEXIST'); // node's fs error, from mkdir over a file
        expect(existsSync(path.join(dir, '.gitignore'))).toBe(false);
      });
    });
  });
});
