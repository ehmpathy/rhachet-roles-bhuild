import type { IsoDuration } from 'iso-time';

/**
 * .what = how often a daemon pulls from each grove its forest names
 * .why = one span, shared: the daemon runs its pull on it, and the sender's thread judges a puller
 *        quiet as a few multiples of it, so the advice tracks the real cadence
 */
export const PHONE_PULL_SPAN: IsoDuration = { seconds: 15 };
