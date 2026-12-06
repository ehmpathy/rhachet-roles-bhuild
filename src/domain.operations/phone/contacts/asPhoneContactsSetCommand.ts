/**
 * .what = the `phone.contacts set` command line for one address, as a human types it
 * .why = refusals, fixes, and renders all name this command; one written form means a rename of
 *        the skill or a flag changes every site at once
 *
 * .note = `forClone` names the seat, for a human who runs it from his own terminal in the seat's
 *         tree; null names no seat
 */
export const asPhoneContactsSetCommand = (input: {
  address: string;
  forClone: string | null;
}): string =>
  `rhx phone.contacts set --address ${input.address}${input.forClone === null ? '' : ` --for @:${input.forClone}`}`;
