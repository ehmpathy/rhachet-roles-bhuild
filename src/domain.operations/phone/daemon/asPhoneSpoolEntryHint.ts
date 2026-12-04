/**
 * .what = where a spooled entry sits on its grove, as a human reads it in a log: the path under the
 *         grove's own spool, named for the puller and the tree
 * .why = an entry this reader can not parse is left in place; the log names the path so the human
 *        can remove it on that grove, and its sender can resend
 */
export const asPhoneSpoolEntryHint = (input: {
  puller: string;
  tree: string;
  uuid: string;
}): string =>
  `phone.spool/grove=${input.puller}/tree=${input.tree}/${input.uuid}.json`;
