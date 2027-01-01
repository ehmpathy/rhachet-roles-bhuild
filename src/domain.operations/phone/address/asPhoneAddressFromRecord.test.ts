import { MalfunctionError } from 'helpful-errors';
import { getError, given, then } from 'test-fns';

import { asPhoneAddressFromRecord } from './asPhoneAddressFromRecord';

const GROVE = 'grove-sandpine-v20260901';

describe('asPhoneAddressFromRecord', () => {
  given('[case1] a record address in its full form', () => {
    then('it casts to the address it names', () => {
      const address = asPhoneAddressFromRecord({
        raw: `phone://grove=${GROVE}/tree=svc-lessons/clone=foreman`,
        groveSelf: 'pop-os',
      });
      expect(address).toMatchObject({
        grove: GROVE,
        tree: 'svc-lessons',
        clone: 'foreman',
      });
    });
  });

  given('[case2] a record address in the own-tree shorthand', () => {
    then('it fails as a malfunction, with a hint', async () => {
      const error = await getError(async () =>
        asPhoneAddressFromRecord({ raw: '@:foreman', groveSelf: 'pop-os' }),
      );
      expect(error).toBeInstanceOf(MalfunctionError);
      expect(error.message).toContain('not in its full form');
    });
  });
});
