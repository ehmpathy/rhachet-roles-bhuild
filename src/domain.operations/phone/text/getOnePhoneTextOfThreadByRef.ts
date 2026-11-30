import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';

import { genPhoneRefusal } from '../render/genPhoneRefusal';
import { asPhoneTextArrow } from './asPhoneTextArrow';
import { asPhoneTextRef } from './asPhoneTextRef';
import { isPhoneTextRefMatch } from './isPhoneTextRefMatch';

/**
 * .what = finds the one text a reference names in a thread already read, or refuses loud
 * .why = a reference is an 8-char alias or a full uuid; an alias that matches two texts is
 *        refused with both listed, never guessed, and a reference that names no text fails fast.
 *        a caller that reads the thread once and resolves the text from it gets a text that is
 *        in that thread, by construction
 */
export const getOnePhoneTextOfThreadByRef = (input: {
  raw: string;
  entries: PhoneMailboxEntry[];
}): PhoneMailboxEntry => {
  const ref = asPhoneTextRef({ raw: input.raw });
  const matches = input.entries.filter((entry) =>
    isPhoneTextRefMatch({ uuid: entry.record.uuid, ref }),
  );

  // one text answers: the common case
  if (matches.length === 1) return matches[0]!;

  // no text answers
  if (matches.length === 0)
    throw genPhoneRefusal({
      vibe: 'bummer, no text by that name',
      headline: `no text ${ref.value} in this mailbox`,
      nodes: [{ text: 'see each text with its name: rhx phone.text get' }],
    });

  // two texts answer an alias: list both by full uuid
  throw genPhoneRefusal({
    vibe: 'bummer, two fish answer to that name',
    headline: `${ref.value} matches ${matches.length} texts in this mailbox`,
    nodes: [
      ...matches.map((entry) => ({
        text: `${entry.record.uuid} ${asPhoneTextArrow({ record: entry.record })}`,
      })),
      { text: 'name one by its full uuid' },
    ],
  });
};
