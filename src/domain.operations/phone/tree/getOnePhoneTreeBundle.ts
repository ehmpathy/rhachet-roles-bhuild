import type { IsoTimeStamp } from 'iso-time';
import { join } from 'path';

import { getAllFilesWithMtimeInDir } from '@src/infra/fs/getAllFilesWithMtimeInDir';

import { asPhoneTreeBundleNewest } from './asPhoneTreeBundleNewest';

/**
 * .what = the dir a tree's installed rhachet keeps its compiled bundles in, relative to the tree
 */
const DIR_BUNDLE = join('node_modules', 'rhachet', 'bin');

/**
 * .what = the newest compiled rhachet bundle in a tree, with when it last changed; null if none
 * .why = a clone spawned before its tree's bundle was rebuilt may run the old code; the change
 *        instant, set beside the clone's spawn instant, says whether a clone may predate it
 * .note = any install rewrites the bundle, so a newer bundle proves only that the clone *may* be
 *         stale, never that it is
 */
export const getOnePhoneTreeBundle = async (input: {
  treeDir: string;
}): Promise<{ path: string; changedAt: IsoTimeStamp } | null> => {
  const files = await getAllFilesWithMtimeInDir({
    dir: join(input.treeDir, DIR_BUNDLE),
    suffix: '.bc',
  });
  return asPhoneTreeBundleNewest({ files, dirRel: DIR_BUNDLE });
};
