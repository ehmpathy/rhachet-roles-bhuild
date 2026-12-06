import { getError, given, then, when } from 'test-fns';

import type { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';

import { assertPhoneContactInBook } from './assertPhoneContactInBook';

const BERT = 'phone://slack=sandpine/member=bert';
const address = { canonical: BERT } as unknown as PhoneAddressOfAdapter;
const self = 'phone://grove=bert-laptop/tree=tidepool/clone=mechanic';

describe('assertPhoneContactInBook', () => {
  given('[case1] a contact in the book', () => {
    when('[t0] the book is checked', () => {
      then('no refusal is thrown', () => {
        expect(() =>
          assertPhoneContactInBook({
            isInBook: true,
            address,
            self,
            clone: 'mechanic',
          }),
        ).not.toThrow();
      });
    });
  });

  given('[case2] a human not in the book', () => {
    when('[t0] the book is checked', () => {
      then('the refusal names the human-only command', async () => {
        const error = await getError(async () =>
          assertPhoneContactInBook({
            isInBook: false,
            address,
            self,
            clone: 'mechanic',
          }),
        );
        expect(error.message).toContain(`${BERT} is not a contact`);
        expect(error.message).toContain(`you: ${self}`);
        expect(error.message).toContain(
          `rhx phone.contacts set --address ${BERT} --for @:mechanic`,
        );
      });
    });
  });
});
