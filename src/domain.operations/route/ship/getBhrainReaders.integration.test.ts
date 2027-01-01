import { getError } from 'helpful-errors';
import { given, then, useBeforeAll, when } from 'test-fns';

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getBhrainReaders } from './getBhrainReaders';

describe('getBhrainReaders', () => {
  given('[case1] a repo with no bhrain installed', () => {
    const scene = useBeforeAll(async () => ({
      repo: mkdtempSync(join(tmpdir(), 'ship-adapter-')),
    }));
    afterAll(() => rmSync(scene.repo, { recursive: true, force: true }));

    when('[t0] the readers are loaded', () => {
      then('it refuses and names the upgrade command', async () => {
        const error = await getError(() =>
          getBhrainReaders({ repo: scene.repo }),
        );
        expect(error).toBeDefined();
        expect(String((error as Error).message)).toContain(
          'rhachet-roles-bhrain is not installed',
        );
      });
    });
  });

  given('[case2] this repo, which installs bhrain 0.46.0', () => {
    when('[t0] the readers are loaded', () => {
      then('the three readers load', () => {
        const readers = getBhrainReaders({ repo: process.cwd() });
        expect(typeof readers.getAllCascades).toEqual('function');
        expect(typeof readers.getAllDisputesUnsure).toEqual('function');
        expect(typeof readers.asDocWithHead).toEqual('function');
      });
    });
  });

  given('[case3] a repo with an older bhrain, which ships no readers', () => {
    const scene = useBeforeAll(async () => {
      const repo = mkdtempSync(join(tmpdir(), 'ship-adapter-old-'));
      const root = join(repo, 'node_modules', 'rhachet-roles-bhrain');
      mkdirSync(root, { recursive: true });
      writeFileSync(
        join(root, 'package.json'),
        JSON.stringify({ name: 'rhachet-roles-bhrain', version: '0.45.0' }),
      );
      return { repo };
    });
    afterAll(() => rmSync(scene.repo, { recursive: true, force: true }));

    when('[t0] the readers are loaded', () => {
      then('it refuses, names the version and each absent reader', async () => {
        const error = await getError(() =>
          getBhrainReaders({ repo: scene.repo }),
        );
        const message = String((error as Error).message);
        expect(message).toContain('rhachet-roles-bhrain@0.45.0');
        expect(message).toContain('getAllCascades');
        expect(message).toContain('getAllDisputesUnsure');
        expect(message).toContain('asDocWithHead');
      });
    });
  });
});
