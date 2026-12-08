/**
 * .what = the first 8 characters of a clone serial: enough to tell one clone apart in a tree
 * .why = a full serial is 36 characters; a line a seat reads names it short, the same way at
 *        every site, as `@:<short-serial>` takes it
 */
export const asPhoneSerialShort = (input: { serial: string }): string =>
  input.serial.slice(0, 8);
