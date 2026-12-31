import { getError } from 'helpful-errors';
import { given, then, when } from 'test-fns';

import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getBhrainReaders } from './getBhrainReaders';

describe('getBhrainReaders', () => {
  given('a repo with no bhrain installed', () => {
    const repo = mkdtempSync(join(tmpdir(), 'ship-adapter-'));

    when('[t0] the readers are loaded', () => {
      then('it refuses and names the upgrade command', async () => {
        const error = await getError(() => getBhrainReaders({ repo }));
        expect(error).toBeDefined();
        expect(String((error as Error).message)).toContain(
          'rhachet-roles-bhrain is not installed',
        );
      });
    });
  });

  given('this repo, which installs bhrain 0.46.0', () => {
    when('[t0] the readers are loaded', () => {
      then('the three readers load', () => {
        const readers = getBhrainReaders({ repo: process.cwd() });
        expect(typeof readers.getAllCascades).toEqual('function');
        expect(typeof readers.getAllDisputesUnsure).toEqual('function');
        expect(typeof readers.asDocWithHead).toEqual('function');
      });
    });
  });
});
