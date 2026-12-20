import { promises as fs } from 'fs';
import { now, subDuration } from 'iso-time';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';
import { PhoneTextReceipt } from '@src/domain.objects/phone/PhoneTextReceipt';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { getAllPhoneTextReceipts } from './getAllPhoneTextReceipts';

const GROVE_SELF = 'grove-sandpine-v20260901';
const LAPTOP = 'pop-os';
const TREE = 'notebook';

const genEntry = (input: {
  uuid: string;
  reason: string | null;
}): PhoneMailboxEntry => ({
  path: `/mailbox/text.${input.uuid}.out.json`,
  record: new PhoneTextRecord({
    uuid: input.uuid,
    way: 'out',
    group: null,
    re: null,
    from: `phone://grove=${GROVE_SELF}/tree=svc-lessons/clone=mechanic`,
    to: `phone://grove=${LAPTOP}/tree=${TREE}/clone=director`,
    what: 'lesson reminder for bert is ready',
    status: 'QUEUED',
    reason: input.reason,
  }),
});

const genReceipt = (input: {
  uuid: string;
  answer: 'KEPT' | 'REFUSED';
  reason: string | null;
}): PhoneTextReceipt =>
  new PhoneTextReceipt({
    text: { uuid: input.uuid },
    tree: TREE,
    takenBy: LAPTOP,
    takenAt: subDuration(now(), { seconds: 40 }),
    answer: input.answer,
    reason: input.reason,
  });

describe('getAllPhoneTextReceipts', () => {
  given(
    '[case1] [i014] a thread of three spooled texts and one not spooled, two taken',
    () => {
      when('[t0] the thread reads its receipts off the spool', () => {
        const result = useThen('it reads each receipt', async () => {
          const spoolDir = genTempDir({ slug: 'phone-text-receipts-case1' });
          await daoPhoneSpool.genReceipt({
            spoolDir,
            grove: LAPTOP,
            receipt: genReceipt({
              uuid: 'text1',
              answer: 'KEPT',
              reason: null,
            }),
          });
          await daoPhoneSpool.genReceipt({
            spoolDir,
            grove: LAPTOP,
            receipt: genReceipt({
              uuid: 'text2',
              answer: 'REFUSED',
              reason: 'no tree notebook on pop-os',
            }),
          });
          // a receipt for a text the thread does not spool must never be read for it
          await daoPhoneSpool.genReceipt({
            spoolDir,
            grove: LAPTOP,
            receipt: genReceipt({
              uuid: 'text4',
              answer: 'KEPT',
              reason: null,
            }),
          });
          return getAllPhoneTextReceipts(
            {
              entries: [
                genEntry({ uuid: 'text1', reason: `spooled for ${LAPTOP}` }),
                genEntry({ uuid: 'text2', reason: `spooled for ${LAPTOP}` }),
                genEntry({ uuid: 'text3', reason: `spooled for ${LAPTOP}` }),
                genEntry({
                  uuid: 'text4',
                  reason: 'the receiver is at a modal',
                }),
              ],
            },
            { spoolDir, groveSelf: GROVE_SELF },
          );
        });

        then('only the taken, spooled texts carry a receipt', () => {
          expect(Object.keys(result).sort()).toEqual(['text1', 'text2']);
        });

        then('a kept text names its taker and an age of about 40s', () => {
          const kept = result.text1;
          if (kept?.answer !== 'KEPT') throw new Error('text1 must read KEPT');
          expect(kept.takenBy).toEqual(LAPTOP);
          expect(kept.seconds).toBeGreaterThanOrEqual(39);
          expect(kept.seconds).toBeLessThan(50);
        });

        then('a refused text carries its reason', () => {
          const refused = result.text2;
          if (refused?.answer !== 'REFUSED')
            throw new Error('text2 must read REFUSED');
          expect(refused.reason).toEqual('no tree notebook on pop-os');
        });
      });
    },
  );

  given('[case2] a spool with no dir for the laptop yet', () => {
    when('[t0] the thread reads its receipts', () => {
      const result = useThen('it reads naught', async () =>
        getAllPhoneTextReceipts(
          {
            entries: [
              genEntry({ uuid: 'text1', reason: `spooled for ${LAPTOP}` }),
            ],
          },
          {
            spoolDir: genTempDir({ slug: 'phone-text-receipts-case2' }),
            groveSelf: GROVE_SELF,
          },
        ),
      );

      then('no receipt is read, and no error is thrown', () => {
        expect(result).toEqual({});
      });
    });
  });

  given(
    '[case3] a spooled text whose receipt is in a shape this grove does not know',
    () => {
      when('[t0] the thread reads its receipts', () => {
        const result = useThen(
          'it reads the receipt as unreadable',
          async () => {
            const spoolDir = genTempDir({ slug: 'phone-text-receipts-case3' });
            const dir = join(spoolDir, `grove=${LAPTOP}`, `tree=${TREE}`);
            await fs.mkdir(dir, { recursive: true });
            await fs.writeFile(
              join(dir, 'text1.receipt.json'),
              '{"v":99,"receipt":{}}\n',
            );
            // a reader claimed text2 by its rename, and its laptop has not yet answered
            await fs.writeFile(join(dir, 'text2.offered.json'), '{}\n');
            return getAllPhoneTextReceipts(
              {
                entries: [
                  genEntry({ uuid: 'text1', reason: `spooled for ${LAPTOP}` }),
                  genEntry({ uuid: 'text2', reason: `spooled for ${LAPTOP}` }),
                ],
              },
              { spoolDir, groveSelf: GROVE_SELF },
            );
          },
        );

        then(
          'the unreadable one reads taken, with the cause, never as absent',
          () => {
            expect(result.text1).toEqual({
              answer: 'UNREADABLE',
              takenBy: LAPTOP,
              cause: 'phone spool receipt has an unknown shape',
            });
          },
        );

        then('the offered one, with no receipt yet, reads offered', () => {
          expect(result.text2).toEqual({
            answer: 'OFFERED',
            offeredTo: LAPTOP,
          });
        });
      });
    },
  );
});
