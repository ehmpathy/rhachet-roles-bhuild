/**
 * .what = the reason a sent text carries while it waits in a spool for its grove to pull it
 * .why = the send writes this reason and the thread reads it back to find which texts wait on a
 *        pull; one owner of the text keeps the writer and the reader from drift
 */
export const asPhoneReasonSpooled = (input: { grove: string }): string =>
  `spooled for ${input.grove}`;
