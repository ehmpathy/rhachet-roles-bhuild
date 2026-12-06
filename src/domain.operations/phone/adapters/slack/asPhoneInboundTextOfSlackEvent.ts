import { PhoneInboundText } from '@src/domain.objects/phone/PhoneInboundText';

import type { PhoneSlackMessageEvent } from './asPhoneSlackFrame';
import { asPhoneSlackTextUnescaped } from './asPhoneSlackTextUnescaped';

/**
 * .what = the inbound text a human's slack line becomes, in the thread it answers
 * .why = the router speaks one shape for every adapter; slack's own fields stop here
 *
 * .note = the writer is the member id slack names; the router proves it against the grant [i007]
 * .note = the body is unescaped, so the seat reads the words the human typed
 */
export const asPhoneInboundTextOfSlackEvent = (input: {
  event: Pick<PhoneSlackMessageEvent, 'text' | 'ts'> & { user: string };
  reach: string;
  thread: { exid: string; home: PhoneInboundText['home'] };
}): PhoneInboundText =>
  new PhoneInboundText({
    adapter: 'slack',
    reach: input.reach,
    thread: { exid: input.thread.exid },
    home: input.thread.home,
    writer: { exid: input.event.user },
    what: asPhoneSlackTextUnescaped({ text: input.event.text }),
    exid: input.event.ts,
  });
