import { given, then, when } from 'test-fns';

import { asPhoneContactsSetCommand } from '../contacts/asPhoneContactsSetCommand';
import { asPhoneAuthGenCommand } from './asPhoneAuthGenCommand';
import { asPhoneAuthSetCommand } from './asPhoneAuthSetCommand';

describe('asPhoneAuthGenCommand + asPhoneContactsSetCommand', () => {
  given('[case1] an auth gen command', () => {
    when('[t0] the vault is null', () => {
      then('it prints the placeholder', () => {
        expect(
          asPhoneAuthGenCommand({
            reach: 'phone://slack=sandpine',
            vault: null,
          }),
        ).toEqual(
          'rhx phone.auth gen --reach phone://slack=sandpine --vault <vault>',
        );
      });
    });

    when('[t1] a vault is given', () => {
      then('it names the vault', () => {
        expect(
          asPhoneAuthGenCommand({
            reach: 'phone://slack=sandpine',
            vault: 'os.secure',
          }),
        ).toEqual(
          'rhx phone.auth gen --reach phone://slack=sandpine --vault os.secure',
        );
      });
    });
  });

  given('[case2] an auth set command', () => {
    when('[t0] a reach and a key are given', () => {
      then('it names the reach and the key', () => {
        expect(
          asPhoneAuthSetCommand({
            reach: 'phone://slack=sandpine',
            key: 'PHONE_SLACK_BOT_TOKEN',
          }),
        ).toEqual(
          'rhx phone.auth set --reach phone://slack=sandpine --key PHONE_SLACK_BOT_TOKEN',
        );
      });
    });
  });

  given('[case3] a contacts set command', () => {
    when('[t0] an address is given', () => {
      then('it names the address', () => {
        expect(
          asPhoneContactsSetCommand({
            address: 'phone://slack=sandpine/member=bert',
            forClone: null,
          }),
        ).toEqual(
          'rhx phone.contacts set --address phone://slack=sandpine/member=bert',
        );
      });
    });
  });
});
