/**
 * .what = the head line of a why-not block, and the label over its seats
 * .why = a seat reads first how many wait and where; a seat no live clone owns says so, since no
 *        clone will read it, where a tree-wide count speaks of the tree
 */
export const asPhoneSeatsUnsaidHeader = (input: {
  count: number;
  countSeats: number;
  isOrphan: boolean;
}): { title: string; label: string } => {
  const texts =
    input.count === 1 ? '1 text waits' : `${input.count} texts wait`;
  if (!input.isOrphan)
    return {
      title: `🦫📬 ${texts} in this tree, unsaid at your stop`,
      label:
        input.countSeats === 1
          ? 'seat with queued texts'
          : 'seats with queued texts',
    };
  if (input.countSeats === 1)
    return {
      title: `🦫📬 ${texts} at a seat no live clone owns, unsaid at your stop`,
      label: 'seat with no live clone',
    };
  return {
    title: `🦫📬 ${texts} at ${input.countSeats} seats no live clone owns, unsaid at your stop`,
    label: 'seats with no live clone',
  };
};
