import type { PhoneSlackMessageEvent } from './asPhoneSlackFrame';
import { asPhoneSlackThreadOfReply } from './asPhoneSlackThreadOfReply';
import {
  asPhoneSlackNoticeOfHeard,
  PHONE_SLACK_NOTICE_OF_UNROUTED,
} from './setPhoneSlackNotice';

/**
 * .what = the notice a human's line earns where it was written, or null for none
 * .why = a human never waits on a reply that will not come, and a fresh line meant for another
 *        seat is seen at once; a line that needs no word gets none
 *
 * .note = a channel line: none, since a channel is for posts and a notice there would speak to all
 * .note = a dm line no seat took: the unrouted notice
 * .note = a fresh dm line a seat took: the seat's address, since the human chose no thread (F40)
 * .note = a thread reply a seat took: none, since the thread already names the seat
 */
export const asPhoneSlackNoticeOfLanded = (input: {
  event: Pick<PhoneSlackMessageEvent, 'channelType' | 'threadTs' | 'ts'>;
  landed: { seat: string | null };
}): string | null => {
  if (input.event.channelType !== 'im') return null;
  if (!input.landed.seat) return PHONE_SLACK_NOTICE_OF_UNROUTED;
  const isFresh = asPhoneSlackThreadOfReply({ event: input.event }) === null;
  if (!isFresh) return null;
  return asPhoneSlackNoticeOfHeard({ seat: input.landed.seat });
};
