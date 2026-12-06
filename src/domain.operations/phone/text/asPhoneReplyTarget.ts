import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import type { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';

import type { PhoneAdapter } from '../adapters/PhoneAdapter';
import { genPhoneRefusal } from '../render/genPhoneRefusal';
import { asPhoneTextAlias } from './asPhoneTextAlias';

/**
 * .what = the far-end id a reply threads on, or null for a fresh text
 * .why = a reply to a text the far end never took, or to another address, has no thread to join
 */
export const asPhoneReplyTarget = (input: {
  re: PhoneMailboxEntry | null;
  address: PhoneAddressOfAdapter;
  adapter: PhoneAdapter;
}): { exid: string } | null => {
  if (!input.re) return null;
  const { record } = input.re;
  const isSameAddress =
    record.to === input.address.canonical ||
    record.from === input.address.canonical;
  if (!isSameAddress)
    throw genPhoneRefusal({
      vibe: 'bummer, that reply goes to another place',
      headline: `--re names a text with ${record.to}, not ${input.address.canonical}`,
      nodes: [{ text: `reply to it at --into ${record.to}, or drop --re` }],
    });
  const alias = asPhoneTextAlias({ uuid: record.uuid });
  const sendFresh = `send a fresh text instead: rhx phone.text set --into ${input.address.canonical} --what '...'`;
  if (!input.adapter.reply)
    throw genPhoneRefusal({
      vibe: 'bummer, that app has no threads',
      headline: `text ${alias} can not be replied to on ${input.adapter.name}`,
      nodes: [{ text: sendFresh }],
    });
  if (record.exid === null)
    throw genPhoneRefusal({
      vibe: 'bummer, that text has no thread to reply in',
      headline: `text ${alias} has no ${input.adapter.name} thread to reply in`,
      nodes: [
        {
          text: `it settled ${record.status}, so ${input.adapter.name} never named a thread for it`,
        },
        { text: sendFresh },
      ],
    });
  return { exid: record.exid };
};
