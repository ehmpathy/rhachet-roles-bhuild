/**
 * .what = whether two canonical addresses name seats on one grove
 * .why = one daemon serves every tree of a grove, so a QUEUED text to any seat on this grove
 *        waits on the same daemon; an address into an outside app (`phone://slack=...`) is on no grove
 */
export const isPhoneAddressOnGroveOf = (input: {
  address: string;
  of: string;
}): boolean => {
  const asGroveKey = (address: string): string | null => {
    if (!address.startsWith('phone://grove=')) return null;
    const at = address.indexOf('/tree=');
    return at < 0 ? null : address.slice(0, at);
  };
  const groveKey = asGroveKey(input.address);
  return groveKey !== null && groveKey === asGroveKey(input.of);
};
