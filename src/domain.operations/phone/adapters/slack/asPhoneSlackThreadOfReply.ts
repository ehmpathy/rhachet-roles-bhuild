import type { PhoneSlackMessageEvent } from './asPhoneSlackFrame';

/**
 * .what = the thread a reply names, or null for a line that is no thread reply
 * .why = a thread's own first line names itself as its thread, and answers no one
 */
export const asPhoneSlackThreadOfReply = (input: {
  event: Pick<PhoneSlackMessageEvent, 'threadTs' | 'ts'>;
}): string | null => {
  const { threadTs, ts } = input.event;
  if (!threadTs || threadTs === ts) return null;
  return threadTs;
};
