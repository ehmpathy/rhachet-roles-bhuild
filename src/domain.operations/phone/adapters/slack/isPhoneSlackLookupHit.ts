/**
 * .what = whether the fields of one lookup line answer a search
 * .why = a human types a few words to find a person or a channel; each word must sit in some
 *        field, in any case, so `bert riv` finds `Bert Rivers` by his handle and his real name
 *
 * .note = a null search hits every line
 */
export const isPhoneSlackLookupHit = (input: {
  search: string | null;
  fields: string[];
}): boolean => {
  if (input.search === null) return true;
  const words = input.search
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word !== '');
  const haystack = input.fields.join('\n').toLowerCase();
  return words.every((word) => haystack.includes(word));
};
