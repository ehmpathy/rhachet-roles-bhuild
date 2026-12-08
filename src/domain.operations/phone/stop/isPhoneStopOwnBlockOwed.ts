/**
 * .what = whether a stop owes the seat a block about its own mailbox
 * .why = a told, a maybe-said, an unsettled, or a fresh unreadable text each earn a block; a text in flight via
 *        the daemon rides in a block only when one runs anyway, since a block of its own would
 *        keep the seat mid-turn and break the very say that carries it
 */
export const isPhoneStopOwnBlockOwed = (input: {
  countTold: number;
  countFaulted: number;
  countUnsettled: number;
  countUnreadable: number;
  countInflight: number;
  isUnsaidBlock: boolean;
}): boolean => {
  if (
    input.countTold +
      input.countFaulted +
      input.countUnsettled +
      input.countUnreadable >
    0
  )
    return true;
  return input.countInflight > 0 && input.isUnsaidBlock;
};
