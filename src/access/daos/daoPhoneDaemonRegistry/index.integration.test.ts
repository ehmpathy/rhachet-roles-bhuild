import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { daoPhoneDaemonRegistry } from './index';

describe('daoPhoneDaemonRegistry', () => {
  given('[case1] a grove daemon dir with no trees', () => {
    when('[t0] two trees register, one twice, then one drops', () => {
      const result = useThen('the registry tracks each tree once', async () => {
        const root = genTempDir({ slug: 'dao-phone-daemon-registry-case1' });
        const daemonDir = join(root, 'phone.daemon');
        const treeA = join(root, 'svc-lessons.beav.feat-book-a-lesson');
        const treeB = join(root, 'svc-lessons.beav.feat-coachbook');
        const before = await daoPhoneDaemonRegistry.getAll({ daemonDir });
        await Promise.all([
          daoPhoneDaemonRegistry.findsert({ daemonDir, treeDir: treeA }),
          daoPhoneDaemonRegistry.findsert({ daemonDir, treeDir: treeB }),
          daoPhoneDaemonRegistry.findsert({ daemonDir, treeDir: treeA }),
        ]);
        const both = await daoPhoneDaemonRegistry.getAll({ daemonDir });
        await daoPhoneDaemonRegistry.del({ daemonDir, treeDir: treeA });
        await daoPhoneDaemonRegistry.del({ daemonDir, treeDir: treeA });
        const after = await daoPhoneDaemonRegistry.getAll({ daemonDir });
        return { before, both, after, treeA, treeB };
      });

      then('an absent dir reads as no trees', () => {
        expect(result.before).toEqual([]);
      });

      then('concurrent registers lose no tree, and a repeat adds none', () => {
        expect(result.both).toEqual([result.treeA, result.treeB].sort());
      });

      then('a drop removes one tree; a second drop is a no-op', () => {
        expect(result.after).toEqual([result.treeB]);
      });
    });
  });
});
