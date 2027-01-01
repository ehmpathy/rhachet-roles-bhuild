import { join } from 'path';

/**
 * .what = every dir a tree name could live at, three per org dir under the git root
 * .why = the crew verbs put a tree at `<gitRoot>/<org>/_worktrees/<tree>` or a mirror at
 *        `<gitRoot>/<org>/_mirrors/<tree>`, and a main checkout sits at `<gitRoot>/<org>/<tree>`;
 *        each is checked under each org, as the grove connection checks a peer grove
 */
export const asPhoneTreeDirCandidates = (input: {
  gitRoot: string;
  orgNames: string[];
  tree: string;
}): string[] =>
  input.orgNames.flatMap((org) => [
    join(input.gitRoot, org, '_worktrees', input.tree),
    join(input.gitRoot, org, '_mirrors', input.tree),
    join(input.gitRoot, org, input.tree),
  ]);
