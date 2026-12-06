/**
 * .what = the vault a root's keys sit on, or null when any key is absent
 * .why = a contact's id goes onto the same vault as its workspace's keys; a root with an absent key
 *        is not set up, so it names no vault
 */
export const asPhoneAuthVaultOfKeys = (input: {
  keys: { found: { vault: string } | null }[];
}): string | null => {
  if (!input.keys.every((one) => one.found)) return null;
  return input.keys[0]?.found?.vault ?? null;
};
