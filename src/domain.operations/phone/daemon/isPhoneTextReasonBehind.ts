/**
 * .what = is this reason the mark of a text that waits behind a stalled head
 * .why = a trail's stall is its head's, not its own; the reader of the mark must agree with its
 *        one writer, `asPhoneTextMarkOfHead`, so the test of this reader runs on that writer's
 *        output and goes red if either drifts
 * .note = matches any alias width; a stall reason of a head opens with `withheld`, never `behind`
 */
export const isPhoneTextReasonBehind = (input: {
  reason: string | null;
}): boolean => /^behind \S+$/.test(input.reason ?? '');
