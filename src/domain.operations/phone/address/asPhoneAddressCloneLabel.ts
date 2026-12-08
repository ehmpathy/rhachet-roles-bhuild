/**
 * .what = the clone segment of a full address, for a short label; the whole address if none
 * .why = a count of senders reads at a glance by seat name (`director (4)`); the full address is
 *        shown where a reply needs it
 */
export const asPhoneAddressCloneLabel = (input: { address: string }): string =>
  /\/clone=([^/]+)$/.exec(input.address)?.[1] ?? input.address;
