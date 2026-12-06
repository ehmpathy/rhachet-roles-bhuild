import { PHONE_AUTH_VAULTS, type PhoneAuthVault } from './PHONE_AUTH_VAULTS';

/**
 * .what = casts the human's answer to the vault ask: a vault name, or its number in the list
 * .why = the ask lists each vault numbered; either a number or a name picks one, and any other
 *        answer is no pick at all, so the caller refuses rather than guess
 */
export const asPhoneVaultChoice = (input: {
  answer: string;
}): PhoneAuthVault | null => {
  const answer = input.answer.trim();
  const byName = PHONE_AUTH_VAULTS.find((one) => one.vault === answer);
  if (byName) return byName.vault;
  const byNumber = /^\d+$/.test(answer)
    ? PHONE_AUTH_VAULTS[Number(answer) - 1]
    : undefined;
  return byNumber?.vault ?? null;
};
