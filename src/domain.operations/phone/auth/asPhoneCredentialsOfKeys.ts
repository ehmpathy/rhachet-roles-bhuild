import type { PhoneCredential } from '@src/domain.objects/phone/PhoneCredential';

import { isPhoneKeyFound } from './isPhoneKeyFound';

/**
 * .what = the credentials of the keys a read found; an absent key adds none
 * .why = the send hands the adapter the values it read once, so the post never reads the keyrack
 */
export const asPhoneCredentialsOfKeys = (input: {
  keys: {
    key: string;
    role: PhoneCredential['role'] | 'listen';
    reach: string;
    found: { secret: string; vault: string } | null;
  }[];
}): PhoneCredential[] =>
  input.keys
    .filter(isPhoneKeyFound)
    .filter(isPhoneKeyOfPost)
    .map((one) => ({
      key: one.key,
      role: one.role,
      reach: one.reach,
      secret: one.found.secret,
    }));

/**
 * .what = whether a key rides into a post
 * .why = a `listen` key is the receiver's socket token, and never rides into a post
 */
const isPhoneKeyOfPost = <TRead extends { role: string }>(
  read: TRead,
): read is TRead & { role: PhoneCredential['role'] } => read.role !== 'listen';
