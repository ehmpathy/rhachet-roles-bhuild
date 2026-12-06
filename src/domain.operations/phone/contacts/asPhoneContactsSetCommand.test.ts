import { given, then, when } from 'test-fns';

import { asPhoneContactsSetCommand } from './asPhoneContactsSetCommand';

const ADDRESS = 'phone://slack=sandpine/member=mina';

describe('asPhoneContactsSetCommand', () => {
  given('[case1] no seat is named', () => {
    when('[t0] the command is cast', () => {
      then('the command names the address alone', () => {
        expect(
          asPhoneContactsSetCommand({ address: ADDRESS, forClone: null }),
        ).toEqual(`rhx phone.contacts set --address ${ADDRESS}`);
      });
    });
  });

  given('[case2] a seat is named', () => {
    when('[t0] the command is cast', () => {
      then('the command ends with --for @:<clone>', () => {
        expect(
          asPhoneContactsSetCommand({ address: ADDRESS, forClone: 'mechanic' }),
        ).toEqual(
          `rhx phone.contacts set --address ${ADDRESS} --for @:mechanic`,
        );
      });
    });
  });
});
