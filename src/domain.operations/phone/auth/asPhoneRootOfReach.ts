/**
 * .what = the adapter and root a reach begins with: `phone://slack=sandpine` → slack, sandpine
 * .why = the build (`asPhoneAuthReachOfRoot`) and this parse sit side by side, so the shape of a
 *        reach has one owner; a reach with more parts (a contact) returns its tail in `rest`, and
 *        a string that is no reach returns null
 *
 * .note = `rest` is empty for a root reach, and `/member=bert` for a contact of that root
 */
export const asPhoneRootOfReach = (input: {
  reach: string;
}): { adapter: string; root: string; rest: string } | null => {
  const match =
    /^phone:\/\/([a-z][a-z0-9]*)=([a-z0-9][a-z0-9-]{0,62})((?:\/.*)?)$/.exec(
      input.reach,
    );
  if (!match) return null;
  return { adapter: match[1]!, root: match[2]!, rest: match[3]! };
};
