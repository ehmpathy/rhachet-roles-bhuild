import { promises as fs } from 'fs';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { getAllFilesWithMtimeInDir } from './getAllFilesWithMtimeInDir';

describe('getAllFilesWithMtimeInDir', () => {
  given('[case1] an absent dir', () => {
    when('[t0] it is read', () => {
      const result = useThen('it reads none', async () => {
        const dir = join(genTempDir({ slug: 'files-mtime-case1' }), 'absent');
        return {
          files: await getAllFilesWithMtimeInDir({ dir, suffix: '.bc' }),
        };
      });

      then('it is empty, never a crash', () => {
        expect(result.files).toEqual([]);
      });
    });
  });

  given('[case2] a path that is a file, not a dir', () => {
    when('[t0] it is read', () => {
      const result = useThen('it reads none', async () => {
        const dir = join(genTempDir({ slug: 'files-mtime-case2' }), 'bin');
        await fs.writeFile(dir, '');
        return {
          files: await getAllFilesWithMtimeInDir({ dir, suffix: '.bc' }),
        };
      });

      then('it is empty, never a crash', () => {
        expect(result.files).toEqual([]);
      });
    });
  });

  given('[case3] a dir with matched and unmatched files', () => {
    when('[t0] it is read', () => {
      const result = useThen('it reads the matches', async () => {
        const dir = genTempDir({ slug: 'files-mtime-case3' });
        await fs.writeFile(join(dir, 'run.bc'), 'bundle');
        await fs.writeFile(join(dir, 'run.sh'), 'exe');
        const instant = new Date('2026-11-27T08:00:00Z');
        await fs.utimes(join(dir, 'run.bc'), instant, instant);
        return {
          files: await getAllFilesWithMtimeInDir({ dir, suffix: '.bc' }),
        };
      });

      then(
        'only the suffix matches come back, each with its change instant',
        () => {
          expect(result.files).toEqual([
            { name: 'run.bc', mtimeMs: Date.parse('2026-11-27T08:00:00Z') },
          ]);
        },
      );
    });
  });

  given('[case4] a listed file that is gone by its stat', () => {
    when('[t0] it is read', () => {
      const result = useThen('it reads the rest', async () => {
        const dir = genTempDir({ slug: 'files-mtime-case4' });
        await fs.writeFile(join(dir, 'kept.bc'), 'bundle');
        const instant = new Date('2026-11-27T08:00:00Z');
        await fs.utimes(join(dir, 'kept.bc'), instant, instant);
        // a link to no file: the list names it, the stat finds it gone, as a file deleted mid-read
        await fs.symlink(join(dir, 'deleted.bc.target'), join(dir, 'gone.bc'));
        return {
          files: await getAllFilesWithMtimeInDir({ dir, suffix: '.bc' }),
        };
      });

      then('the vanished file is skipped, never a crash', () => {
        expect(result.files).toEqual([
          { name: 'kept.bc', mtimeMs: Date.parse('2026-11-27T08:00:00Z') },
        ]);
      });
    });
  });
});
