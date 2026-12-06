import { given, then, when } from 'test-fns';

import { asPhoneAuthUnlockCommand } from './asPhoneAuthUnlockCommand';

describe('asPhoneAuthUnlockCommand', () => {
  given('[case1] the phone keyrack owner and env', () => {
    when('[t0] the command is asked for', () => {
      then('it unlocks the owner at the env', () => {
        expect(asPhoneAuthUnlockCommand()).toEqual(
          'rhx keyrack unlock --owner ehmpath --env all',
        );
      });
    });
  });
});
