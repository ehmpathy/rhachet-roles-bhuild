import { PHONE_KEYRACK } from '../auth/PHONE_KEYRACK';

/**
 * .what = the command a human runs to unlock a locked phone key
 * .why = a locked mark is only useful with the move that clears it
 */
export const asPhoneAuthUnlockCommand = (): string =>
  `rhx keyrack unlock --owner ${PHONE_KEYRACK.owner} --env ${PHONE_KEYRACK.env}`;
