/**
 * .what = the reach of one root of one app: `slack` + `sandpine` → `phone://slack=sandpine`
 * .why = the send, the grant, and `phone.auth` all name the root's keys by this reach, so its
 *        shape has one owner and a key set at grant time is found at send time
 */
export const asPhoneAuthReachOfRoot = (input: {
  adapter: string;
  root: string;
}): string => `phone://${input.adapter}=${input.root}`;
