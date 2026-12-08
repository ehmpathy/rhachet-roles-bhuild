import { genTempDir, given, then, useThen, when } from 'test-fns';

import { daoPhoneMailbox } from '@src/access/daos/daoPhoneMailbox';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { setPhoneTextOutMirrorOnDisk } from './setPhoneTextOutMirrorOnDisk';

const UUID = '3c92356c-0000-4000-8000-000000000001';
const REASON_STALLED =
  'withheld 10m+: peer input box reads as typed text; suspect: stale host bundle; check: in tree svc-lessons → rhx clone get @:mechanic --what buffer; cure: a ghost → tear the seat down and re-enroll it';

/**
 * .what = the director's `out` copy of a text it sent to a crew mechanic on a peer grove
 */
const genOutCopy = (): PhoneTextRecord =>
  new PhoneTextRecord({
    uuid: UUID,
    way: 'out',
    group: null,
    re: null,
    from: 'phone://grove=bert-laptop/tree=notebook/clone=director',
    to: 'phone://grove=grove-sandpine-v20260901/tree=svc-lessons/clone=mechanic',
    what: 'swell at noon',
    status: 'QUEUED',
    reason: null,
    stalled: false,
  });

describe('setPhoneTextOutMirrorOnDisk', () => {
  given(
    '[case1] the inbox verb set, as a peer grove mirrors a stall onto the sender',
    () => {
      when('[t0] a stall, its re-run, its release, and an absent copy', () => {
        const result = useThen('each mirror returns its reply', async () => {
          const treeDir = genTempDir({ slug: 'phone-out-mirror-case1' });
          await daoPhoneMailbox.gen({
            treeDir,
            clone: 'director',
            record: genOutCopy(),
          });
          const getOutCopy = async () =>
            (
              await daoPhoneMailbox.getOneByUuid({
                treeDir,
                clone: 'director',
                uuid: UUID,
                way: 'out',
              })
            )?.record ?? null;

          // the peer marks the head stalled
          const replyStall = await setPhoneTextOutMirrorOnDisk({
            treeDir,
            clone: 'director',
            uuid: UUID,
            status: 'QUEUED',
            reason: REASON_STALLED,
            stalled: true,
          });
          const outStalled = await getOutCopy();

          // the same mark again, as a retry of the wire call
          const replyRerun = await setPhoneTextOutMirrorOnDisk({
            treeDir,
            clone: 'director',
            uuid: UUID,
            status: 'QUEUED',
            reason: REASON_STALLED,
            stalled: true,
          });

          // the peer clears and says the text
          const replyLanded = await setPhoneTextOutMirrorOnDisk({
            treeDir,
            clone: 'director',
            uuid: UUID,
            status: 'DELIVERED',
            reason: null,
            stalled: false,
          });
          const outLanded = await getOutCopy();

          // a mirror for a text this seat never sent
          const replyAbsent = await setPhoneTextOutMirrorOnDisk({
            treeDir,
            clone: 'director',
            uuid: 'a1b2c3d4-0000-4000-8000-000000000002',
            status: 'QUEUED',
            reason: REASON_STALLED,
            stalled: true,
          });

          return {
            replyStall,
            replyRerun,
            replyLanded,
            replyAbsent,
            outStalled,
            outLanded,
          };
        });

        then('the stall lands on the out copy, with its reason', () => {
          expect(result.replyStall).toEqual({ outcome: 'SET' });
          expect(result.outStalled?.stalled).toEqual(true);
          expect(result.outStalled?.reason).toEqual(REASON_STALLED);
          expect(result.outStalled?.status).toEqual('QUEUED');
        });

        then('a re-run of the same mark is a no-op', () => {
          expect(result.replyRerun).toEqual({ outcome: 'SAME' });
        });

        then('the release clears the mark', () => {
          expect(result.replyLanded).toEqual({ outcome: 'SET' });
          expect(result.outLanded?.status).toEqual('DELIVERED');
          expect(result.outLanded?.stalled).toEqual(false);
          expect(result.outLanded?.reason).toEqual(null);
        });

        then('a copy this seat never sent reads ABSENT', () => {
          expect(result.replyAbsent).toEqual({ outcome: 'ABSENT' });
        });

        then('the replies and the out copy read as snapped', () => {
          expect({
            replies: {
              stall: result.replyStall,
              rerun: result.replyRerun,
              landed: result.replyLanded,
              absent: result.replyAbsent,
            },
            outStalled: { ...result.outStalled },
            outLanded: { ...result.outLanded },
          }).toMatchSnapshot();
        });
      });
    },
  );
});
