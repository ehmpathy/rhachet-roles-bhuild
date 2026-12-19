import {
  daoPhoneMailbox,
  type PhoneMailboxEntry,
} from '@src/access/daos/daoPhoneMailbox';

import { asPhoneWakeRecord } from './asPhoneWakeRecord';
import { asPhoneWakeUuid } from './asPhoneWakeUuid';

/**
 * .what = findserts the one wake a post owes one seat into that seat's phone inbox
 * .why = the phone's contract for a wake: a caller names the seat and the post, and the phone
 *        owns the record shape, its uuid, and the inbox
 *
 * .note = idempotent: the uuid is derived from (tree, seat, post), and the inbox findserts by it,
 *         so a re-drop of one post writes no second wake
 */
export const genPhoneWake = async (input: {
  treeDir: string;
  grove: string;
  tree: string;
  seat: string;
  post: { slug: string; saidAt: string; author: string };
}): Promise<PhoneMailboxEntry> =>
  daoPhoneMailbox.gen({
    treeDir: input.treeDir,
    clone: input.seat,
    record: asPhoneWakeRecord({
      uuid: asPhoneWakeUuid({
        tree: input.tree,
        seat: input.seat,
        post: input.post,
      }),
      grove: input.grove,
      tree: input.tree,
      seat: input.seat,
      post: input.post,
    }),
  });
