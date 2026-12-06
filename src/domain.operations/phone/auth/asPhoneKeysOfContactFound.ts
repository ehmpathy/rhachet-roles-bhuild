import { isPhoneKeyFound } from './isPhoneKeyFound';

/**
 * .what = the contact keys the keyrack had, each with the vault it sits on; the secret is dropped
 * .why = a send refused for a wrong id clears these keys by name and vault, with no second read of
 *        the keyrack, and no secret rides past the read
 */
export const asPhoneKeysOfContactFound = (input: {
  keys: {
    key: string;
    reach: string;
    found: { secret: string; vault: string } | null;
  }[];
}): { key: string; reach: string; vault: string }[] =>
  input.keys.filter(isPhoneKeyFound).map((one) => ({
    key: one.key,
    reach: one.reach,
    vault: one.found.vault,
  }));
