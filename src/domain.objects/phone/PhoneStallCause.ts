/**
 * .what = the likely cause of a stall, as the seat's host age shows it
 * .why = the daemon reads it and the render names it, so it lives apart from both
 *
 * .note = stale = the host spawned before its tree's rhachet was installed, so it may run an
 *         older screen classifier · current = the host spawned after, so its classifier is the
 *         tree's own · unread = the host's age could not be read
 */
export type PhoneStallCause =
  | { kind: 'stale'; version: string }
  | { kind: 'current'; version: string }
  | { kind: 'unread'; why: string };
