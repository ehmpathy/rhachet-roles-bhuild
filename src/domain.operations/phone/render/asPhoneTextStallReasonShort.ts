import { asPhoneTextStallReasonParts } from './asPhoneTextStallReasonParts';

/**
 * .what = the short form of a stall reason, for a log line: its bound and its suspect alone
 * .why = the daemon logs one line per change; the full reason is in the record
 */
export const asPhoneTextStallReasonShort = (input: {
  reason: string;
}): string => {
  const [head, ...parts] = asPhoneTextStallReasonParts(input);
  const bound = head?.split(': ')[0];
  const suspect = parts.find((part) => part.startsWith('suspect: '));
  return [bound, suspect?.split(' — ')[0]].filter(Boolean).join('; ');
};
