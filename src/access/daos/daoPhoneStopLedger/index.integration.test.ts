import { promises as fs } from 'fs';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { daoPhoneStopLedger } from './index';

const getLedgerDir = (treeDir: string): string =>
  join(
    treeDir,
    '.agent/.cache/repo=bhuild/role=dispatcher/skill=phone.notifications',
  );

describe('daoPhoneStopLedger', () => {
  given('[case1] a tree with no ledger', () => {
    const treeDir = genTempDir({ slug: 'phone-stop-ledger-empty' });

    when('[t0] a session is read', () => {
      const result = useThen('it reads empty', async () => ({
        named: await daoPhoneStopLedger.getAll({
          treeDir,
          session: 'session-a',
        }),
      }));
      then('naught is named', () => {
        expect(result.named).toEqual([]);
      });
    });
  });

  given('[case2] a session that names keys twice', () => {
    const treeDir = genTempDir({ slug: 'phone-stop-ledger-twice' });

    when('[t0] keys are added, then added again with one new', () => {
      const result = useThen('the ledger keeps each key once', async () => {
        await daoPhoneStopLedger.gen({
          treeDir,
          session: 'session-a',
          keys: ['b:roster-slow', 'a:roster-slow'],
        });
        await daoPhoneStopLedger.gen({
          treeDir,
          session: 'session-a',
          keys: ['a:roster-slow', 'c:roster-slow'],
        });
        return {
          named: await daoPhoneStopLedger.getAll({
            treeDir,
            session: 'session-a',
          }),
          other: await daoPhoneStopLedger.getAll({
            treeDir,
            session: 'session-b',
          }),
        };
      });
      then('each key is named once, sorted', () => {
        expect(result.named).toEqual([
          'a:roster-slow',
          'b:roster-slow',
          'c:roster-slow',
        ]);
      });
      then('another session names naught', () => {
        expect(result.other).toEqual([]);
      });
    });
  });

  given('[case3] a session id that would climb out of its dir', () => {
    const treeDir = genTempDir({ slug: 'phone-stop-ledger-climb' });

    when('[t0] keys are added', () => {
      const result = useThen('the ledger stays in its dir', async () => {
        await daoPhoneStopLedger.gen({
          treeDir,
          session: '../../escape',
          keys: ['a:roster-slow'],
        });
        return { files: await fs.readdir(getLedgerDir(treeDir)) };
      });
      then('the file name has no path part', () => {
        expect(result.files).toEqual(['session=______escape.json']);
      });
    });
  });

  given('[case4] a ledger file a writer left unparseable', () => {
    const treeDir = genTempDir({ slug: 'phone-stop-ledger-bad' });

    when('[t0] the session is read', () => {
      const result = useThen('it reads empty', async () => {
        await fs.mkdir(getLedgerDir(treeDir), { recursive: true });
        await fs.writeFile(
          join(getLedgerDir(treeDir), 'session=session-a.json'),
          '{ not json',
        );
        return {
          named: await daoPhoneStopLedger.getAll({
            treeDir,
            session: 'session-a',
          }),
        };
      });
      then('naught is named, so the worst case is one more notice', () => {
        expect(result.named).toEqual([]);
      });
    });
  });
});
