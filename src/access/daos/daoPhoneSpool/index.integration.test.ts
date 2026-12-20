import { promises as fs } from 'fs';
import { asIsoTimeStamp } from 'iso-time';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { PhoneTextReceipt } from '@src/domain.objects/phone/PhoneTextReceipt';

import { daoPhoneSpool } from './index';

const GROVE = 'pop-os';
const TREE = 'svc-lessons.beav.feat-book-a-lesson';

const AT = asIsoTimeStamp('2026-12-20T12:00:00.000Z');

const genReceipt = (input: {
  takenAt: typeof AT;
  answer: 'KEPT' | 'REFUSED';
}): PhoneTextReceipt =>
  new PhoneTextReceipt({
    text: { uuid: 'text1' },
    tree: TREE,
    takenBy: GROVE,
    takenAt: input.takenAt,
    answer: input.answer,
    reason: input.answer === 'REFUSED' ? 'no clone answers here' : null,
  });

describe('daoPhoneSpool', () => {
  given('[case1] [i014] a receipt written, then written again', () => {
    when('[t0] the second write carries another answer', () => {
      const result = useThen('the first answer stands', async () => {
        const spoolDir = genTempDir({ slug: 'dao-phone-spool-case1' });
        await daoPhoneSpool.genReceipt({
          spoolDir,
          grove: GROVE,
          receipt: genReceipt({ takenAt: AT, answer: 'KEPT' }),
        });
        await daoPhoneSpool.genReceipt({
          spoolDir,
          grove: GROVE,
          receipt: genReceipt({
            takenAt: asIsoTimeStamp('2026-12-20T12:05:00.000Z'),
            answer: 'REFUSED',
          }),
        });
        const found = await daoPhoneSpool.getOneReceipt({
          spoolDir,
          grove: GROVE,
          tree: TREE,
          uuid: 'text1',
        });
        const receipt = found?.receipt ?? null;
        const names = await fs.readdir(
          join(spoolDir, `grove=${GROVE}`, `tree=${TREE}`),
        );
        return { receipt, names };
      });

      then('the receipt keeps the first answer', () => {
        expect(result.receipt?.answer).toEqual('KEPT');
        expect(result.receipt?.takenAt).toEqual(AT);
        expect(result.receipt?.takenBy).toEqual(GROVE);
      });

      then('one receipt file is left, and no temp file', () => {
        expect(result.names).toEqual(['text1.receipt.json']);
      });
    });
  });

  given('[case2] a grove with no spool dir yet', () => {
    when('[t0] a receipt is read', () => {
      const result = useThen('naught is found and naught throws', async () => ({
        receipt: await daoPhoneSpool.getOneReceipt({
          spoolDir: genTempDir({ slug: 'dao-phone-spool-case2' }),
          grove: GROVE,
          tree: TREE,
          uuid: 'text1',
        }),
      }));

      then('the read finds naught', () => {
        expect(result.receipt).toEqual(null);
      });
    });
  });

  given('[case3] a receipt in a shape this reader does not know', () => {
    when('[t0] it is read', () => {
      const result = useThen('it is named unreadable, never none', async () => {
        const spoolDir = genTempDir({ slug: 'dao-phone-spool-case3' });
        const dir = join(spoolDir, `grove=${GROVE}`, `tree=${TREE}`);
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(
          join(dir, 'text1.receipt.json'),
          '{"v":99,"receipt":{}}\n',
        );
        await fs.writeFile(join(dir, 'text2.receipt.json'), '{"v":');
        const read = (uuid: string) =>
          daoPhoneSpool.getOneReceipt({
            spoolDir,
            grove: GROVE,
            tree: TREE,
            uuid,
          });
        return { shapeUnknown: await read('text1'), torn: await read('text2') };
      });

      then('a newer shape reads unreadable, with its cause', () => {
        expect(result.shapeUnknown).toEqual({
          receipt: null,
          unreadable: 'phone spool receipt has an unknown shape',
        });
      });

      then('a torn file reads unreadable, as not json', () => {
        expect(result.torn).toEqual({
          receipt: null,
          unreadable: 'phone spool receipt is not json',
        });
      });
    });
  });
});
