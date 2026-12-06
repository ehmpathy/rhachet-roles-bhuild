import { given, then, useThen, when } from 'test-fns';

import { PhoneAddress } from '@src/domain.objects/phone/PhoneAddress';
import { PhonePeer } from '@src/domain.objects/phone/PhonePeer';
import { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';

import { asPhonePeerRefusal } from './asPhonePeerRefusal';
import type { PhoneReach } from './getOnePhoneReach';

const TREE_OWN =
  '/home/bert/git/sandpine/_worktrees/svc-lessons.beav.feat-ratings';
const TREE_OTHER =
  '/home/bert/git/sandpine/_worktrees/svc-lessons.beav.feat-coachbook';

const SELF = new PhoneSelf({
  serial: '4c1e8b27-9a0f-4d2e-8b31-6f7a0c5d2e19',
  treeDir: TREE_OWN,
  address: new PhoneAddress({
    grove: 'bert-laptop',
    tree: 'svc-lessons.beav.feat-ratings',
    clone: 'mechanic',
  }),
});

const REACH_EMPTY: PhoneReach = {
  contacts: [],
  inbound: [],
  groupMates: [],
  ownTree: [],
  contactsUnreadable: null,
};

/**
 * .what = a peer on this grove, in the given tree dir, by the given clone slug
 */
const genPeer = (input: {
  treeDir: string;
  tree: string;
  clone: string;
  serial: string;
}): PhonePeer =>
  new PhonePeer({
    address: new PhoneAddress({
      grove: 'bert-laptop',
      tree: input.tree,
      clone: input.clone,
    }),
    treeDir: input.treeDir,
    serial: input.serial,
    reachState: 'LIVE',
  });

describe('asPhonePeerRefusal', () => {
  given('[case1] a clone with no contacts', () => {
    when('[t0] the peer is a clone in its own tree', () => {
      const result = useThen('it is judged', () => ({
        refusal: asPhonePeerRefusal({
          peer: genPeer({
            treeDir: TREE_OWN,
            tree: 'svc-lessons.beav.feat-ratings',
            clone: 'foreman',
            serial: '9b2d7e41-0c3a-4f8e-a1b6-2e5d9c7f0a13',
          }),
          self: SELF,
          reach: REACH_EMPTY,
          meter: null,
          group: 1,
        }),
      }));

      then('it is admitted with no contact', () => {
        expect(result.refusal).toBeNull();
      });
    });

    when('[t1] the peer has the same slug, in another tree', () => {
      const result = useThen('it is judged', () => ({
        refusal: asPhonePeerRefusal({
          peer: genPeer({
            treeDir: TREE_OTHER,
            tree: 'svc-lessons.beav.feat-coachbook',
            clone: 'foreman',
            serial: '5e8a1c30-7d4b-4a2f-9c61-0b3e8d2f4a57',
          }),
          self: SELF,
          reach: REACH_EMPTY,
          meter: null,
          group: 1,
        }),
      }));

      then('it is refused as not a contact', () => {
        expect(result.refusal).not.toBeNull();
        expect(result.refusal?.message).toContain('is not a contact');
      });
    });

    when('[t2] the peer is this clone itself', () => {
      const result = useThen('it is judged', () => ({
        refusal: asPhonePeerRefusal({
          peer: genPeer({
            treeDir: TREE_OWN,
            tree: 'svc-lessons.beav.feat-ratings',
            clone: 'mechanic',
            serial: SELF.serial,
          }),
          self: SELF,
          reach: REACH_EMPTY,
          meter: null,
          group: 1,
        }),
      }));

      then('it is refused, though it sits in the own tree', () => {
        expect(result.refusal?.message).toContain('is this clone');
      });
    });
  });
});
