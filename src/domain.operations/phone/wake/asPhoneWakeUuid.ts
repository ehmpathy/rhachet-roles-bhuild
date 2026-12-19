import { createHash } from 'crypto';

/**
 * .what = the uuid of the one wake a post owes one seat in one tree
 * .why = the inbox findserts by uuid, so a uuid derived from (tree, seat, post) makes a re-drop of
 *        the same post a no-op; a new post (a new said-at) owes a new wake
 *
 * .note = shaped as a version-5 uuid: the first 32 hex of a sha256, with the version and variant
 *         nibbles set
 */
export const asPhoneWakeUuid = (input: {
  tree: string;
  seat: string;
  post: { slug: string; saidAt: string };
}): string => {
  const hex = createHash('sha256')
    .update(
      `bulletin.wake|${input.tree}|${input.seat}|${input.post.slug}|${input.post.saidAt}`,
    )
    .digest('hex');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `5${hex.slice(13, 16)}`,
    `8${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join('-');
};
