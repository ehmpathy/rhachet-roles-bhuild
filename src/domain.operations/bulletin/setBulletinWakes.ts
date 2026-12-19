import { basename } from 'path';

import type { SdkGitWorktree } from '@src/access/sdks/sdkGitWorktree';
import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';

import { asPhoneReasonOfError } from '../phone/daemon/asPhoneReasonOfError';
import { isPhoneDeliveryFault } from '../phone/daemon/isPhoneDeliveryFault';
import type { PhoneContext } from '../phone/PhoneContext';
import { genPhoneWake } from '../phone/wake/genPhoneWake';
import { isCloneReachedByBulletinTag } from './isCloneReachedByBulletinTag';

/**
 * .what = drops one wake into the phone inbox of every seat a post's tag reaches, in every
 *         worktree of this repo, and names the trees whose daemon must say them
 * .why = a seat parked at its prompt runs no hook, so a post never reaches it on its own (F8)
 *
 * .note = a tree whose roster read fails, or a seat whose inbox write fails, is named in
 *         `faults`, never thrown: the post has already landed, and a wake is a doorbell, never the
 *         record. a fault of any unknown shape is a defect, and halts loud
 * .note = idempotent: each wake's uuid is derived from (tree, seat, post), so a re-run for one
 *         post writes no second wake
 */
export const setBulletinWakes = async (
  input: {
    tag: string;
    post: { slug: string; saidAt: string; author: string };
  },
  context: Pick<PhoneContext, 'groveSelf' | 'sdkClone'> & {
    sdkGitWorktree: SdkGitWorktree;
  },
): Promise<{ woken: string[]; treeDirsToWake: string[]; faults: string[] }> => {
  // .note = deliberate mutation: local accumulators, filled in one pass over the trees and returned
  const woken: string[] = [];
  const treeDirsToWake: string[] = [];
  const faults: string[] = [];

  for (const treeDir of context.sdkGitWorktree.getAllTreeDirs()) {
    // read this tree's roster; a known fault names the tree and moves on
    const tree = basename(treeDir);
    const roster = await getAllClonesOrFault({ treeDir }, context);
    if (roster.fault)
      faults.push(`${tree}: roster unreadable (${roster.fault})`);
    const { clones } = roster;

    // drop one wake into the inbox of each seat the tag reaches
    const seats = clones.filter((clone) =>
      isCloneReachedByBulletinTag({ clone, tag: input.tag }),
    );
    for (const clone of seats) {
      const seat = clone.slug ?? clone.serial;
      try {
        await genPhoneWake({
          treeDir,
          grove: context.groveSelf,
          tree,
          seat,
          post: input.post,
        });
        woken.push(`${seat} in ${tree}`);
      } catch (error) {
        const caught = { error };
        if (!isPhoneDeliveryFault(caught)) throw error;
        faults.push(
          `${seat} in ${tree}: inbox write failed (${asPhoneReasonOfError(caught)})`,
        );
      }
    }
    if (seats.length > 0) treeDirsToWake.push(treeDir);
  }
  return { woken, treeDirsToWake, faults };
};

/**
 * .what = one tree's roster, or the known fault that kept it unread
 * .why = a roster read that faults must not stop the wakes of the other trees; a defect of any
 *        other shape is rethrown, and halts loud
 */
const getAllClonesOrFault = async (
  input: { treeDir: string },
  context: Pick<PhoneContext, 'sdkClone'>,
): Promise<{ clones: PhoneTreeClone[]; fault: string | null }> => {
  try {
    const clones = await context.sdkClone.getAllClones(input);
    return { clones, fault: null };
  } catch (error) {
    const caught = { error };
    if (!isPhoneDeliveryFault(caught)) throw error;
    // a fault's reason is its bare headline, so the line a poster reads stays one line
    return { clones: [], fault: asPhoneReasonOfError(caught) };
  }
};
