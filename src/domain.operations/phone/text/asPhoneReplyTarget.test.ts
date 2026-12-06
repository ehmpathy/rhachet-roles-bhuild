import { getError, given, then, when } from 'test-fns';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import type { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';

import type { PhoneAdapter } from '../adapters/PhoneAdapter';
import { asPhoneReplyTarget } from './asPhoneReplyTarget';

const BERT = 'phone://slack=sandpine/member=bert';
const MINA = 'phone://slack=sandpine/member=mina';

const address = { canonical: BERT } as unknown as PhoneAddressOfAdapter;
const withReply = {
  name: 'slack',
  reply: async () => null,
} as unknown as PhoneAdapter;
const noReply = { name: 'slack', reply: null } as unknown as PhoneAdapter;

const genEntry = (input: {
  to: string;
  exid: string | null;
  status?: string;
}): PhoneMailboxEntry =>
  ({
    record: {
      uuid: '7f3e9a02-41c6-4b0e-9d2a-0c5e8f1a3b77',
      to: input.to,
      from: 'phone://grove=bert-laptop/tree=t/clone=mechanic',
      exid: input.exid,
      status: input.status ?? 'DELIVERED',
    },
  }) as unknown as PhoneMailboxEntry;

describe('asPhoneReplyTarget', () => {
  given('[case1] a send that is no reply', () => {
    when('[t0] the reply target is cast', () => {
      then('there is no target', () => {
        expect(
          asPhoneReplyTarget({ re: null, address, adapter: withReply }),
        ).toEqual(null);
      });
    });
  });

  given('[case2] a reply to a text with a thread', () => {
    when('[t0] the reply target is cast', () => {
      then('the target is the far-end id', () => {
        expect(
          asPhoneReplyTarget({
            re: genEntry({ to: BERT, exid: '1.2' }),
            address,
            adapter: withReply,
          }),
        ).toEqual({ exid: '1.2' });
      });
    });
  });

  given('[case3] a reply the core refuses', () => {
    const cases = [
      {
        name: 'a text with another address',
        re: genEntry({ to: MINA, exid: '1.2' }),
        adapter: withReply,
        expected: `--re names a text with ${MINA}, not ${BERT}`,
      },
      {
        name: 'an app with no threads',
        re: genEntry({ to: BERT, exid: '1.2' }),
        adapter: noReply,
        expected: 'can not be replied to on slack',
      },
      {
        name: 'a text the far end never took',
        re: genEntry({ to: BERT, exid: null, status: 'FAULTED' }),
        adapter: withReply,
        expected: 'it settled FAULTED, so slack never named a thread for it',
      },
    ];
    when('[t0] the reply target is cast', () => {
      cases.forEach((one) =>
        then(`${one.name} is refused`, async () => {
          const error = await getError(async () =>
            asPhoneReplyTarget({ re: one.re, address, adapter: one.adapter }),
          );
          expect(error.message).toContain(one.expected);
        }),
      );
    });
  });
});
