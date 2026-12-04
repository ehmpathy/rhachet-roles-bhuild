import { asPhoneReasonAwaitsPull } from './asPhoneReasonAwaitsPull';

/**
 * .what = the grove whose pull a sent text awaits, or null when it awaits no pull
 * .why = a text spooled for a puller (a laptop) stays QUEUED on the sender's grove until that grove
 *        pulls it; the sender's thread names the age of that grove's last pull, so it must know
 *        which texts wait on one, and on which grove
 * .note = a stored `to` is always the full address, so the grove is read from it; the reason must
 *         then be exactly the one `asPhoneReasonAwaitsPull` writes for that grove
 */
export const asPhoneTextPullGrove = (input: {
  record: { way: string; status: string; reason: string | null; to: string };
}): string | null => {
  const { record } = input;
  if (record.way !== 'out' || record.status !== 'QUEUED') return null;
  const grove = /^phone:\/\/grove=([^/]+)\//.exec(record.to)?.[1] ?? null;
  if (grove === null) return null;
  if (record.reason !== asPhoneReasonAwaitsPull({ grove })) return null;
  return grove;
};
