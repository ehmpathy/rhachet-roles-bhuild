import { existsSync, readFileSync, writeFileSync } from 'fs';
import * as path from 'path';
import {
  genTempDir,
  getError,
  given,
  then,
  useBeforeAll,
  when,
} from 'test-fns';

import { genDirSelfIgnored } from './genDirSelfIgnored';

describe('genDirSelfIgnored', () => {
  given('[case1] a dir that does not exist', () => {
    const scene = useBeforeAll(async () => {
      const root = genTempDir({ slug: 'dir-self-ignored-absent' });
      return {
        dirOnce: path.join(root, 'a', 'b'),
        dirTwice: path.join(root, 'cache'),
      };
    });

    when('[t0] findserted', () => {
      then('the dir and an ignore of every file in it are made', () => {
        genDirSelfIgnored({ dir: scene.dirOnce });
        expect(
          readFileSync(path.join(scene.dirOnce, '.gitignore'), 'utf-8'),
        ).toEqual('*\n');
      });
    });

    when('[t1] findserted twice', () => {
      then('the second run converges, with no fault', () => {
        genDirSelfIgnored({ dir: scene.dirTwice });
        genDirSelfIgnored({ dir: scene.dirTwice });
        expect(
          readFileSync(path.join(scene.dirTwice, '.gitignore'), 'utf-8'),
        ).toEqual('*\n');
      });
    });
  });

  given('[case2] a dir whose ignore a human already edited', () => {
    const scene = useBeforeAll(async () => {
      const root = genTempDir({ slug: 'dir-self-ignored-extant' });
      genDirSelfIgnored({ dir: root });
      writeFileSync(path.join(root, '.gitignore'), '*\n!keep.md\n');
      return { root };
    });

    when('[t0] findserted', () => {
      then('the extant ignore is kept as found', () => {
        genDirSelfIgnored({ dir: scene.root });
        expect(
          readFileSync(path.join(scene.root, '.gitignore'), 'utf-8'),
        ).toEqual('*\n!keep.md\n');
      });
    });
  });

  given('[case3] a path where a file sits in place of the dir', () => {
    const scene = useBeforeAll(async () => {
      const root = genTempDir({ slug: 'dir-self-ignored-file' });
      const dir = path.join(root, 'cache');
      writeFileSync(dir, 'not a dir');
      return { dir };
    });

    when('[t0] findserted', () => {
      then('the fault surfaces, never swallowed', async () => {
        const error = await getError(() =>
          genDirSelfIgnored({ dir: scene.dir }),
        );
        expect(error.message).toContain('EEXIST'); // node's fs error, from mkdir over a file
        expect(existsSync(path.join(scene.dir, '.gitignore'))).toBe(false);
      });
    });
  });
});
