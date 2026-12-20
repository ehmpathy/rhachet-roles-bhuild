/**
 * .what = why a text for a tree is refused on this grove, with its cure; null when one tree answers
 * .why = a receiver-side gap the sender can not fix settles the text REFUSED at once and names the
 *        cure (i9); none and two dirs are the two such gaps a tree name can have
 */
export const asPhoneReasonOfTreeDirs = (input: {
  tree: string;
  grove: string;
  treeDirs: string[];
}): string | null => {
  if (input.treeDirs.length === 1) return null;
  if (input.treeDirs.length === 0)
    return `no tree ${input.tree} on ${input.grove}; enroll it there: rhx enroll --roles dispatcher; then send it fresh`;
  return `tree ${input.tree} names ${input.treeDirs.length} dirs on ${input.grove}; rename one of them there, then send it fresh`;
};
