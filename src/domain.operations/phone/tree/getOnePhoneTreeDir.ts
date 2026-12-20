import type { PhoneContext } from '../PhoneContext';
import { genPhoneRefusal } from '../render/genPhoneRefusal';
import { getAllPhoneTreeDirs } from './getAllPhoneTreeDirs';

/**
 * .what = finds the dir a tree name names on this grove, or null if no tree answers
 * .why = a tree is named by its dir name alone, unique on its grove (A1); the phone looks it up
 *        where the crew verbs put trees: `<gitRoot>/<org>/_worktrees/<tree>`, or a main checkout
 *        at `<gitRoot>/<org>/<tree>`
 *
 * .note = two dirs that answer one name are refused, never guessed: a text must reach one tree
 * .note = a caller with no own tree (an exchange that takes a text for a tree absent here) passes
 *         null for both self fields, and the search always runs
 */
export const getOnePhoneTreeDir = async (
  input: {
    tree: string;
    treeDirSelf: string | null;
    treeSelf: string | null;
  },
  context: Pick<PhoneContext, 'gitRoot'>,
): Promise<string | null> => {
  // a clone's own tree is known without a search
  if (input.treeDirSelf !== null && input.tree === input.treeSelf)
    return input.treeDirSelf;

  // search each org dir for a worktree or a main checkout of that name
  const found = await getAllPhoneTreeDirs({ tree: input.tree }, context);

  // one answer, none, or a refusal for two
  if (found.length <= 1) return found[0] ?? null;
  throw genPhoneRefusal({
    vibe: 'bummer, two trees answer to that name',
    headline: `tree ${input.tree} names ${found.length} dirs on this grove`,
    nodes: [
      { text: 'dirs', children: found.map((dir) => ({ text: dir })) },
      { text: 'a tree name must be unique on its grove; rename one of them' },
    ],
  });
};
