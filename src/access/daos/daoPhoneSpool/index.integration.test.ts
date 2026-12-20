import { spawn } from 'child_process';
import { promises as fs } from 'fs';
import { asIsoTimeStamp, type IsoTimeStamp, now, subDuration } from 'iso-time';
import { basename, join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { PhoneTextReceipt } from '@src/domain.objects/phone/PhoneTextReceipt';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { daoPhoneSpool } from './index';

const GROVE = 'pop-os';
const TREE = 'svc-lessons.beav.feat-book-a-lesson';

const genRecord = (input: { uuid: string }): PhoneTextRecord =>
  new PhoneTextRecord({
    uuid: input.uuid,
    way: 'in',
    group: null,
    re: null,
    from: 'phone://grove=grove-sandpine-v20260901/tree=svc-lessons/clone=mechanic',
    to: `phone://grove=${GROVE}/tree=${TREE}/clone=director`,
    what: 'lesson reminder for kai is ready',
    status: 'QUEUED',
    reason: null,
  });

const genReceipt = (input: {
  uuid: string;
  takenAt: IsoTimeStamp;
  answer: 'KEPT' | 'REFUSED';
}): PhoneTextReceipt =>
  new PhoneTextReceipt({
    text: { uuid: input.uuid },
    tree: TREE,
    takenBy: GROVE,
    takenAt: input.takenAt,
    answer: input.answer,
    reason: input.answer === 'REFUSED' ? 'no phone.text sock here' : null,
  });

const AT = asIsoTimeStamp('2026-12-20T12:00:00.000Z');

/**
 * .what = a reader in its own process that checks, in a tight loop, that each text has its entry
 *         or its receipt, as a withdraw or a status read on the grove would
 * .note = it prints each uuid it once saw with neither, one per line, once the stop file appears
 */
const SCRIPT_WATCHER = `
const fs = require('fs');
const path = require('path');
const [dir, stop, count] = process.argv.slice(1);
const gaps = new Set();
while (!fs.existsSync(stop)) {
  for (let i = 0; i < Number(count); i++) {
    const uuid = 'text' + i;
    const isEntry = fs.existsSync(path.join(dir, uuid + '.json'));
    const isReceipt = fs.existsSync(path.join(dir, uuid + '.receipt.json'));
    if (!isEntry && !isReceipt) gaps.add(uuid);
  }
}
process.stdout.write([...gaps].join('\\n'));
`;

describe('daoPhoneSpool', () => {
  given('[case1] [i014] an entry the laptop answered', () => {
    when('[t0] it is marked taken, then marked taken again', () => {
      const result = useThen(
        'the receipt stands and the entry is gone',
        async () => {
          const spoolDir = genTempDir({ slug: 'dao-phone-spool-case1' });
          await daoPhoneSpool.gen({
            spoolDir,
            grove: GROVE,
            tree: TREE,
            record: genRecord({ uuid: 'text1' }),
          });
          const first = await daoPhoneSpool.setEntryAsTaken({
            spoolDir,
            grove: GROVE,
            receipt: genReceipt({ uuid: 'text1', takenAt: AT, answer: 'KEPT' }),
          });
          const repeat = await daoPhoneSpool.setEntryAsTaken({
            spoolDir,
            grove: GROVE,
            receipt: genReceipt({
              uuid: 'text1',
              takenAt: asIsoTimeStamp('2026-12-20T12:05:00.000Z'),
              answer: 'REFUSED',
            }),
          });
          const receipt = await daoPhoneSpool.getOneReceipt({
            spoolDir,
            grove: GROVE,
            tree: TREE,
            uuid: 'text1',
          });
          const names = await fs.readdir(
            join(spoolDir, `grove=${GROVE}`, `tree=${TREE}`),
          );
          return { first, repeat, receipt, names };
        },
      );

      then('the first mark removes the entry', () => {
        expect(result.first.isRemoved).toEqual(true);
      });

      then('the repeat is a no-op', () => {
        expect(result.repeat.isRemoved).toEqual(false);
      });

      then('the receipt keeps the first answer', () => {
        expect(result.receipt?.answer).toEqual('KEPT');
        expect(result.receipt?.takenAt).toEqual(AT);
        expect(result.receipt?.takenBy).toEqual(GROVE);
      });

      then('only the receipt is left', () => {
        expect(result.names).toEqual(['text1.receipt.json']);
      });
    });
  });

  given(
    '[case2] [i014] a watcher in another process while texts are marked taken',
    () => {
      when('[t0] eighty entries are marked taken', () => {
        const result = useThen(
          'no text is ever seen with neither entry nor receipt',
          async () => {
            const spoolDir = genTempDir({ slug: 'dao-phone-spool-case2' });
            const count = 80;
            for (let i = 0; i < count; i++)
              await daoPhoneSpool.gen({
                spoolDir,
                grove: GROVE,
                tree: TREE,
                record: genRecord({ uuid: `text${i}` }),
              });
            const dir = join(spoolDir, `grove=${GROVE}`, `tree=${TREE}`);
            const stop = join(spoolDir, '..', `${Date.now()}.case2.stop`);

            const watcher = spawn(process.execPath, [
              '-e',
              SCRIPT_WATCHER,
              dir,
              stop,
              String(count),
            ]);
            const chunks: Buffer[] = [];
            watcher.stdout.on('data', (chunk: Buffer) => chunks.push(chunk));
            const exited = new Promise((done) => watcher.on('exit', done));

            for (let i = 0; i < count; i++)
              await daoPhoneSpool.setEntryAsTaken({
                spoolDir,
                grove: GROVE,
                receipt: genReceipt({
                  uuid: `text${i}`,
                  takenAt: AT,
                  answer: 'KEPT',
                }),
              });

            await fs.writeFile(stop, '');
            await exited;
            const gaps = Buffer.concat(chunks)
              .toString()
              .split('\n')
              .filter((line) => line !== '');
            const names = await fs.readdir(dir);
            return { gaps, names, count };
          },
        );

        then('the watcher never saw a text with neither', () => {
          expect(result.gaps).toEqual([]);
        });

        then('every entry became a receipt', () => {
          expect(
            result.names.filter((name) => name.endsWith('.receipt.json'))
              .length,
          ).toEqual(result.count);
          expect(
            result.names.filter((name) => !name.endsWith('.receipt.json')),
          ).toEqual([]);
        });
      });
    },
  );

  given('[case3] [i014] receipts of a grove, 23h and 24h old', () => {
    when('[t0] the receipts taken until 24h ago are removed', () => {
      const result = useThen(
        'the 24h receipt goes and the 23h one stays',
        async () => {
          const spoolDir = genTempDir({ slug: 'dao-phone-spool-case3' });
          await daoPhoneSpool.genReceipt({
            spoolDir,
            grove: GROVE,
            receipt: genReceipt({
              uuid: 'text23h',
              takenAt: subDuration(AT, { hours: 23 }),
              answer: 'KEPT',
            }),
          });
          await daoPhoneSpool.genReceipt({
            spoolDir,
            grove: GROVE,
            receipt: genReceipt({
              uuid: 'text24h',
              takenAt: subDuration(AT, { hours: 24 }),
              answer: 'KEPT',
            }),
          });
          const { removed } = await daoPhoneSpool.delReceiptsTakenUntil({
            spoolDir,
            grove: GROVE,
            until: subDuration(AT, { hours: 24 }),
          });
          const names = await fs.readdir(
            join(spoolDir, `grove=${GROVE}`, `tree=${TREE}`),
          );
          return {
            removedNames: Array.from(removed, (path) => basename(path)),
            names,
          };
        },
      );

      then('the 24h receipt is removed', () => {
        expect(result.removedNames).toEqual(['text24h.receipt.json']);
      });

      then('the 23h receipt is kept', () => {
        expect(result.names).toEqual(['text23h.receipt.json']);
      });
    });
  });

  given('[case4] a grove with no spool dir yet', () => {
    when('[t0] its receipts are swept and one is read', () => {
      const result = useThen('naught is found and naught throws', async () => {
        const spoolDir = genTempDir({ slug: 'dao-phone-spool-case4' });
        const swept = await daoPhoneSpool.delReceiptsTakenUntil({
          spoolDir,
          grove: GROVE,
          until: now(),
        });
        const receipt = await daoPhoneSpool.getOneReceipt({
          spoolDir,
          grove: GROVE,
          tree: TREE,
          uuid: 'text1',
        });
        return { swept, receipt };
      });

      then('the sweep removes naught and the read finds naught', () => {
        expect(result.swept.removed).toEqual([]);
        expect(result.receipt).toEqual(null);
      });
    });
  });
});
