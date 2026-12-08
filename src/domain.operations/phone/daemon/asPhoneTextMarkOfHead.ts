/**
 * .what = the stall mark and reason a text owes by the head it waits behind
 * .why = a seat reads one sender's texts in order, so a text behind a stalled head is stalled too,
 *        its reason the head it waits on; behind a head that is not stalled, it reads plain QUEUED
 * .note = the one reader of this mark is `isPhoneTextReasonBehind`; its test runs on this output
 * .note = this is the one writer of a reason that starts `behind `; any other reason that did would
 *         read as a trail, never a stalled head, and its sender would never be told
 */
export const asPhoneTextMarkOfHead = (input: {
  head: { alias: string; stalled: boolean };
}): { stalled: boolean; reason: string | null } => {
  if (input.head.stalled)
    return { stalled: true, reason: `behind ${input.head.alias}` };
  return { stalled: false, reason: null };
};
