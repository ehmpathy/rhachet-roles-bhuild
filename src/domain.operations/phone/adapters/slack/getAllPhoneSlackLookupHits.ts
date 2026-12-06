import type { PhoneLookupEntry } from '../PhoneAdapter';
import { isPhoneSlackLookupHit } from './isPhoneSlackLookupHit';

/**
 * .what = the entries a search hits, by name, a to z
 * .why = a human scans the list for one name; an order by name puts it where he looks, and the
 *        search reads the name, the title, and the facts, so a real name or a topic finds it too
 *
 * .note = a null search hits every entry
 */
export const getAllPhoneSlackLookupHits = (input: {
  entries: PhoneLookupEntry[];
  search: string | null;
}): PhoneLookupEntry[] =>
  input.entries
    .filter((entry) =>
      isPhoneSlackLookupHit({
        search: input.search,
        fields: [entry.name, entry.title ?? '', ...entry.facts],
      }),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
