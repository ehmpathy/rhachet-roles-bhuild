import { asIsoTimeStamp, type IsoTimeStamp } from 'iso-time';
import { join } from 'path';

/**
 * .what = the bundle that changed last, by its path in the tree, with when; null if none
 * .why = a tree may keep several compiled bundles; the newest one is what a fresh clone runs, so
 *        it is the one a clone's spawn instant is set beside
 */
export const asPhoneTreeBundleNewest = (input: {
  files: { name: string; mtimeMs: number }[];
  dirRel: string;
}): { path: string; changedAt: IsoTimeStamp } | null => {
  // an mtime tie goes to the name first in sort order, so the pick never rests on dir order
  const newest = input.files.reduce<{ name: string; mtimeMs: number } | null>(
    (best, file) =>
      !best ||
      file.mtimeMs > best.mtimeMs ||
      (file.mtimeMs === best.mtimeMs && file.name < best.name)
        ? file
        : best,
    null,
  );
  if (!newest) return null;
  return {
    path: join(input.dirRel, newest.name),
    changedAt: asIsoTimeStamp(new Date(newest.mtimeMs)),
  };
};
