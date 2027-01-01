import type { PhoneTreeNode } from './asPhoneTreeLines';

/**
 * .what = the `tethers` node of `phone.daemon set` and `get`: each grove the forest names, with how
 *         its tether stands, and the cure for a grove the forest lacks
 * .why = the exchange tethers only the groves its forest names; a director whose forest lacks a
 *        crew's grove saw a healthy LIVE line while that crew's sends were refused
 * .note = empty when the forest names no grove, or could not be read: the exchange line covers each
 */
export const asPhoneTetherNodes = (input: {
  tethers: { grove: string; line: string | null }[] | null;
}): PhoneTreeNode[] => {
  if (!input.tethers || input.tethers.length === 0) return [];
  return [
    {
      text: 'tethers',
      children: [
        ...Array.from(input.tethers, (tether) => ({
          text: `${tether.grove}: ${tether.line ?? 'no tether line yet; it dials within seconds of a start'}`,
        })),
        {
          text: 'a grove not named here is not in this forest; to tether it: rhx git.grove.wake <grove>, then rhx phone.daemon set',
        },
      ],
    },
  ];
};
