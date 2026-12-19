import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { PHONE_WAKE_FROM_CLONE, PHONE_WAKE_PREFIX } from './asPhoneWakeRecord';

/**
 * .what = the post a wake names, or null when the text is no wake
 * .why = the daemon and the render must tell a wake from a peer's text, by its sender and its
 *        words both, so a peer text whose words look like a wake is never read as one
 */
export const asPhoneWakeOfRecord = (input: {
  record: Pick<PhoneTextRecord, 'from' | 'what'>;
}): { slug: string; saidAt: string; author: string } | null => {
  if (!input.record.from.endsWith(`/clone=${PHONE_WAKE_FROM_CLONE}`))
    return null;
  if (!input.record.what.startsWith(PHONE_WAKE_PREFIX)) return null;
  const [slug, saidAt, ...authorParts] = input.record.what
    .slice(PHONE_WAKE_PREFIX.length)
    .split('|');
  if (!slug || !saidAt) return null;
  return { slug, saidAt, author: authorParts.join('|') };
};
