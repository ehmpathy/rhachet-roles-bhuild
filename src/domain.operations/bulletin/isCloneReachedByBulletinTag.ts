import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';

/**
 * .what = does a post with this tag reach this clone
 * .why = a wake must reach exactly the seats the board shows the post to, and no others
 *
 * .note = `@all` reaches every clone; `role=<slug>` reaches a clone whose roster slug is `<slug>`.
 *         a DEAD clone is never reached: no pane is left to say into, and its next start reads the
 *         board through its onBoot hook
 */
export const isCloneReachedByBulletinTag = (input: {
  clone: Pick<PhoneTreeClone, 'slug' | 'reachState'>;
  tag: string;
}): boolean => {
  if (input.clone.reachState === 'DEAD') return false;
  if (input.tag === '@all') return true;
  if (!input.tag.startsWith('role=')) return false;
  return input.clone.slug === input.tag.slice('role='.length);
};
