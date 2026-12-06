/**
 * .what = the ok:false words that are slack's own faults, each with whether slack may have the post
 * .why = a declared record type lets the reader index it by any word slack sends, with no cast
 */
const ERRORS_OF_FAULT: Readonly<
  Record<string, { readonly mayHaveLanded: boolean } | undefined>
> = {
  internal_error: { mayHaveLanded: true },
  fatal_error: { mayHaveLanded: true },
  service_unavailable: { mayHaveLanded: false },
  ratelimited: { mayHaveLanded: false },
};

/**
 * .what = the bounds the slack adapter enforces
 * .why = each one is a fact about slack or a guard of the phone; named once, so a refusal and a
 *        test cite one value
 */
export const PHONE_SLACK_LIMITS = {
  /**
   * .what = how long one slack api call may take before it is abandoned
   * .why = slack answers in well under a second; a call past this is a hung socket, and a send
   *        must settle rather than hang a seat
   */
  callTimeoutMs: 10_000,

  /**
   * .what = the shape of a workspace name: the subdomain of `<workspace>.slack.com`
   * .why = slack's own rule for a workspace url; any other shape names no workspace
   */
  workspacePattern: /^[a-z0-9][a-z0-9-]{0,62}$/,

  /**
   * .what = the shape of a member or channel name: the human's own label for a contact
   * .why = the name lands in a reach and a key name, so it is one plain lowercase segment
   */
  namePattern: /^[a-z0-9][a-z0-9._-]{0,79}$/,

  /**
   * .what = the ok:false words that are slack's own faults, never a verdict on the token or the id
   * .why = slack answers 200 with `ok:false` for both its no and its own trouble; these words are
   *        trouble, so they settle FAULTED (exit 1, a rerun), not REFUSED (exit 2, a human's fix)
   * .note = `mayHaveLanded` says whether slack may have the post: a server that broke mid-call may,
   *         a server that was never up, or a limit that turned the call away, does not
   */
  errorsOfFault: ERRORS_OF_FAULT,

  /**
   * .what = the wait named when slack says `ratelimited` in a body, which carries no retry-after
   * .why = a 429 names its own wait in a header; an ok:false body does not, so one wait is named here
   */
  ratelimitedWaitS: 30,

  /**
   * .what = the most chars slack takes in one post's text, after the escape
   * .why = slack refuses a longer text (`msg_too_long`), and the escape grows `&` `<` `>` up to
   *        five times, so a text under the phone's own 8000 cap can still pass this one; the post
   *        is refused here, before any call, with the split as its fix
   */
  postTextCharsMax: 40_000,
} as const;
