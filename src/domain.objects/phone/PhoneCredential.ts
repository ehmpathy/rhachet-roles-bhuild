/**
 * .what = one credential the keyrack granted for a send, read once before the post
 * .why = a send reads each key it needs one time, ahead of the post, and hands the values to the
 *        adapter; a relock mid-send then cannot throw from inside the post, where a throw reads as
 *        a text the far end may have taken
 *
 * .note = the secret goes to the one adapter that posts with it, and is never logged or stored
 */
export interface PhoneCredential {
  /**
   * the keyrack key name, e.g. PHONE_SLACK_BOT_TOKEN
   */
  key: string;

  /**
   * what the key does in a post: the `bearer` proves the app, the `target` names where the text goes
   */
  role: 'bearer' | 'target';

  /**
   * the reach the key was read at
   */
  reach: string;

  /**
   * the value the keyrack granted
   */
  secret: string;
}
