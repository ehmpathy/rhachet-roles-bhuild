import { given, then, when } from 'test-fns';

import { asPhoneAuthVaultOfKeys } from './asPhoneAuthVaultOfKeys';

const CASES: {
  description: string;
  given: Parameters<typeof asPhoneAuthVaultOfKeys>[0];
  expect: string | null;
}[] = [
  {
    description: '[case1] every key set',
    given: { keys: [{ found: { vault: 'os.secure' } }] },
    expect: 'os.secure',
  },
  {
    description: '[case2] one key absent',
    given: { keys: [{ found: { vault: 'os.secure' } }, { found: null }] },
    expect: null,
  },
  {
    description: '[case3] no keys',
    given: { keys: [] },
    expect: null,
  },
];

describe('asPhoneAuthVaultOfKeys', () => {
  CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      when('[t0] the vault is read from the keys', () => {
        then(`it names ${thisCase.expect ?? 'no vault'}`, () => {
          expect(asPhoneAuthVaultOfKeys(thisCase.given)).toEqual(
            thisCase.expect,
          );
        });
      });
    }),
  );
});
