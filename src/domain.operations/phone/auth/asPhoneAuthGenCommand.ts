/**
 * .what = the `phone.auth gen` command line for one reach, as a human types it
 * .why = refusals, fixes, and renders all name this command; one written form means a rename of
 *        the skill or a flag changes every site at once
 *
 * .note = a null vault prints the `<vault>` placeholder, which the human fills
 */
export const asPhoneAuthGenCommand = (input: {
  reach: string;
  vault: string | null;
}): string =>
  `rhx phone.auth gen --reach ${input.reach} --vault ${input.vault ?? '<vault>'}`;
