import type { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';
import type { PhoneCredential } from '@src/domain.objects/phone/PhoneCredential';

import { asPhoneSlackAddressFromAdapter } from './asPhoneSlackAddressFromAdapter';

/**
 * .what = whether a slack line was written by the contact it came back to
 * .why = a seat hears only a human a human granted it [i007]; in slack, that human is one member,
 *        and slack names the writer of every line by member id, so the writer must equal the
 *        member id the human set for that contact
 *
 * .note = a channel admits no one: anyone who joins can write there, so a channel grants a seat a
 *         place to post, never a voice to hear. it is refused by declaration, never by the luck
 *         that a channel id and a member id differ
 * .note = an absent member id refuses: with no id to compare, no writer is proven
 * .note = the `why` names the check, never an id
 */
export const asPhoneSlackContactAdmission = (input: {
  address: PhoneAddressOfAdapter;
  writer: { exid: string };
  credentials: PhoneCredential[];
}): { isAdmitted: true } | { isAdmitted: false; why: string } => {
  // a channel is for posts only
  const slack = asPhoneSlackAddressFromAdapter({ address: input.address });
  if (slack.kind !== 'member')
    return {
      isAdmitted: false,
      why: 'a channel grants a place to post, never a voice to hear',
    };

  // the writer must be the member the human set
  const member = input.credentials.find(
    (one) => one.role === 'target' && one.reach === input.address.canonical,
  );
  if (!member)
    return {
      isAdmitted: false,
      why: 'the contact has no id to prove a writer',
    };
  if (member.secret !== input.writer.exid)
    return { isAdmitted: false, why: 'the writer is not the granted contact' };
  return { isAdmitted: true };
};
