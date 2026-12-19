import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

/**
 * .what = the clone name a wake comes from; no seat answers to it
 */
export const PHONE_WAKE_FROM_CLONE = 'bulletin';

/**
 * .what = the prefix of a wake's words, ahead of its key
 */
export const PHONE_WAKE_PREFIX = 'bulletin.wake|';

/**
 * .what = one wake, as a QUEUED `in` text for a seat's phone inbox
 * .why = a seat parked at its prompt runs no hook, so it reads no bulletin post. the wake rides
 *        the phone daemon, which says it into the pane once the seat is idle; the say is a
 *        prompt, so the seat's own onTalk hook shows the post
 *
 * .note = the wake comes from `clone=bulletin` in the seat's own tree: the board serves this repo
 *         alone, and the wake reaches no seat the board does not. a sender in the seat's own tree
 *         passes no contact check, which is the reach the board already has
 * .note = the words carry the post's seen key (`slug|said-at`) and author, never its body: the
 *         body stays on the board, read by the seat's own hook
 * .note = the caller supplies the uuid, so the cast stays deterministic
 */
export const asPhoneWakeRecord = (input: {
  uuid: string;
  grove: string;
  tree: string;
  seat: string;
  post: { slug: string; saidAt: string; author: string };
}): PhoneTextRecord =>
  new PhoneTextRecord({
    uuid: input.uuid,
    way: 'in',
    group: null,
    re: null,
    from: `phone://grove=${input.grove}/tree=${input.tree}/clone=${PHONE_WAKE_FROM_CLONE}`,
    to: `phone://grove=${input.grove}/tree=${input.tree}/clone=${input.seat}`,
    what: `${PHONE_WAKE_PREFIX}${input.post.slug}|${input.post.saidAt}|${input.post.author}`,
    status: 'QUEUED',
    reason: null,
  });
