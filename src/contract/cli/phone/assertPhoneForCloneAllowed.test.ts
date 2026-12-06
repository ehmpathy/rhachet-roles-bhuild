import { getError, given, then, when } from 'test-fns';

import { PhoneAddress } from '@src/domain.objects/phone/PhoneAddress';
import { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';

import { assertPhoneForCloneAllowed } from './assertPhoneForCloneAllowed';

const self = new PhoneSelf({
  serial: 'aaaa1111-0000-4000-8000-000000000001',
  treeDir: '/tmp/tidepool',
  address: new PhoneAddress({
    grove: 'bert-laptop',
    tree: 'tidepool',
    clone: 'mechanic',
  }),
});

describe('assertPhoneForCloneAllowed', () => {
  given('[case1] a human', () => {
    when('[t0] the seat is checked', () => {
      then('any seat is allowed', () => {
        expect(() =>
          assertPhoneForCloneAllowed({ self, serialOwn: null, isHuman: true }),
        ).not.toThrow();
      });
    });
  });

  given('[case2] a clone that names its own seat', () => {
    when('[t0] the seat is checked', () => {
      then('it is allowed', () => {
        expect(() =>
          assertPhoneForCloneAllowed({
            self,
            serialOwn: self.serial,
            isHuman: false,
          }),
        ).not.toThrow();
      });
    });
  });

  given('[case3] a clone that names another seat', () => {
    when('[t0] the seat is checked', () => {
      then('it is refused', async () => {
        const error = await getError(async () =>
          assertPhoneForCloneAllowed({
            self,
            serialOwn: 'bbbb2222-0000-4000-8000-000000000002',
            isHuman: false,
          }),
        );
        expect(error.message).toContain('a clone acts only as itself');
      });
    });
  });

  given('[case4] a shell with no serial and no human', () => {
    when('[t0] the seat is checked', () => {
      then('it is refused', async () => {
        const error = await getError(async () =>
          assertPhoneForCloneAllowed({ self, serialOwn: null, isHuman: false }),
        );
        expect(error.message).toContain('a clone acts only as itself');
      });
    });
  });
});
