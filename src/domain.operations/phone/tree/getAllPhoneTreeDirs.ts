import { getAllGitOrgNames } from '@src/infra/git/getAllGitOrgNames';
import { isGitRepoAt } from '@src/infra/git/isGitRepoAt';

import type { PhoneContext } from '../PhoneContext';
import { asPhoneTreeDirCandidates } from './asPhoneTreeDirCandidates';

/**
 * .what = every dir a tree name names on this grove: none, one, or (a defect of the grove) more
 * .why = a tree is named by its dir name alone (A1); the phone looks it up where the crew verbs put
 *        trees: `<gitRoot>/<org>/_worktrees/<tree>`, or a main checkout at `<gitRoot>/<org>/<tree>`.
 *        a caller that must answer a text, never throw on it, reads the count itself
 */
export const getAllPhoneTreeDirs = async (
  input: { tree: string },
  context: Pick<PhoneContext, 'gitRoot'>,
): Promise<string[]> => {
  const candidates = asPhoneTreeDirCandidates({
    gitRoot: context.gitRoot,
    orgNames: await getAllGitOrgNames({ gitRoot: context.gitRoot }),
    tree: input.tree,
  });
  return candidates.filter((dir) => isGitRepoAt({ dir }));
};
