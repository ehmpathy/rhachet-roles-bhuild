import { genDirSelfIgnored } from '@src/infra/fs/genDirSelfIgnored';

import { getOnePhoneCacheDir } from './getOnePhoneCacheDir';

/**
 * .what = findserts the cache root with a self-ignore, so no mailbox file can be staged
 * .why = a tree whose `.agent/.cache/` is not already ignored would otherwise show every text
 *        in its diff
 */
export const genPhoneCacheDir = async (input: {
  treeDir: string;
}): Promise<string> => {
  const dir = getOnePhoneCacheDir(input);
  genDirSelfIgnored({ dir });
  return dir;
};
