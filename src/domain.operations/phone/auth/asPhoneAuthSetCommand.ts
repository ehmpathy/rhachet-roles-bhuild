/**
 * .what = the `phone.auth set` command line for one key at one reach, as a human types it
 * .why = refusals, fixes, and renders all name this command, beside `asPhoneAuthGenCommand`; one
 *        written form means a rename of the skill or a flag changes every site at once
 */
export const asPhoneAuthSetCommand = (input: {
  reach: string;
  key: string;
}): string => `rhx phone.auth set --reach ${input.reach} --key ${input.key}`;
