import { promises as fs } from 'fs';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { getOnePhoneTreeBundle } from './getOnePhoneTreeBundle';

/**
 * .what = writes one file into a tree's rhachet bin dir, last changed at the instant given
 */
const genBinFile = async (input: {
  treeDir: string;
  name: string;
  changedAt: string;
}): Promise<void> => {
  const dir = join(input.treeDir, 'node_modules', 'rhachet', 'bin');
  await fs.mkdir(dir, { recursive: true });
  const path = join(dir, input.name);
  await fs.writeFile(path, 'bundle');
  const instant = new Date(input.changedAt);
  await fs.utimes(path, instant, instant);
};

describe('getOnePhoneTreeBundle', () => {
  given('[case1] a tree with no rhachet installed', () => {
    when('[t0] its bundle is read', () => {
      const result = useThen('it reads none', async () => {
        const treeDir = genTempDir({ slug: 'phone-tree-bundle-case1' });
        return { bundle: await getOnePhoneTreeBundle({ treeDir }) };
      });

      then('the bundle is null', () => {
        expect(result.bundle).toEqual(null);
      });
    });
  });

  given('[case2] a rhachet bin dir with no compiled bundle', () => {
    when('[t0] its bundle is read', () => {
      const result = useThen('it reads none', async () => {
        const treeDir = genTempDir({ slug: 'phone-tree-bundle-case2' });
        await genBinFile({
          treeDir,
          name: 'run.sh',
          changedAt: '2026-11-27T08:00:00Z',
        });
        return { bundle: await getOnePhoneTreeBundle({ treeDir }) };
      });

      then('a file that is not a .bc is no bundle', () => {
        expect(result.bundle).toEqual(null);
      });
    });
  });

  given(
    '[case3] several compiled bundles, changed at different instants',
    () => {
      when('[t0] its bundle is read', () => {
        const result = useThen('it finds the newest', async () => {
          const treeDir = genTempDir({ slug: 'phone-tree-bundle-case3' });
          await genBinFile({
            treeDir,
            name: 'clone.bc',
            changedAt: '2026-11-20T08:00:00Z',
          });
          await genBinFile({
            treeDir,
            name: 'run.bun.rhachet-run.bc',
            changedAt: '2026-11-27T08:00:00Z',
          });
          await genBinFile({
            treeDir,
            name: 'run.sh',
            changedAt: '2026-11-28T08:00:00Z',
          });
          return { bundle: await getOnePhoneTreeBundle({ treeDir }) };
        });

        then(
          'it names the newest .bc, by its path in the tree, and when it changed',
          () => {
            expect(result.bundle).toEqual({
              path: join(
                'node_modules',
                'rhachet',
                'bin',
                'run.bun.rhachet-run.bc',
              ),
              changedAt: '2026-11-27T08:00:00Z',
            });
          },
        );
      });
    },
  );

  given('[case4] a rhachet entry that is a file, not a dir', () => {
    when('[t0] its bundle is read', () => {
      const result = useThen('it reads none', async () => {
        const treeDir = genTempDir({ slug: 'phone-tree-bundle-case4' });
        await fs.mkdir(join(treeDir, 'node_modules', 'rhachet'), {
          recursive: true,
        });
        await fs.writeFile(join(treeDir, 'node_modules', 'rhachet', 'bin'), '');
        return { bundle: await getOnePhoneTreeBundle({ treeDir }) };
      });

      then('the bundle is null, never a crash', () => {
        expect(result.bundle).toEqual(null);
      });
    });
  });
});
