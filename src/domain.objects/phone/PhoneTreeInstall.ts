import type { IsoTimeStamp } from 'iso-time';

/**
 * .what = the rhachet a tree has installed, as the phone sees it
 * .why = the phone's own vocabulary for a tree's install, so domain code never reads the rhachet
 *        adapter's types; the sdk's install read fits this shape at the boundary, as the roster
 *        fits `PhoneTreeClone`
 */
export interface PhoneTreeInstall {
  /**
   * the version of rhachet the tree resolves
   */
  version: string;

  /**
   * when that rhachet was installed into the tree: the mtime of its resolved package dir
   */
  installedAt: IsoTimeStamp;
}
