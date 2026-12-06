import { promises as fs } from 'fs';
import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { daoPhoneDaemonReceivers } from './index';

const SANDPINE = { adapter: 'slack', reach: 'phone://slack=sandpine' };
const DUNES = { adapter: 'slack', reach: 'phone://slack=dunes' };

describe('daoPhoneDaemonReceivers', () => {
  given('[case1] a grove daemon dir with no receivers', () => {
    when('[t0] two receivers register, one twice, then one drops', () => {
      const result = useThen('the list tracks each pair once', async () => {
        const daemonDir = join(
          genTempDir({ slug: 'dao-phone-daemon-receivers-case1' }),
          'phone.daemon',
        );
        const before = await daoPhoneDaemonReceivers.getAll({ daemonDir });
        await daoPhoneDaemonReceivers.findsert({
          daemonDir,
          receiver: SANDPINE,
        });
        await daoPhoneDaemonReceivers.findsert({ daemonDir, receiver: DUNES });
        await daoPhoneDaemonReceivers.findsert({
          daemonDir,
          receiver: SANDPINE,
        });
        const both = await daoPhoneDaemonReceivers.getAll({ daemonDir });
        await daoPhoneDaemonReceivers.del({ daemonDir, receiver: SANDPINE });
        await daoPhoneDaemonReceivers.del({ daemonDir, receiver: SANDPINE });
        const after = await daoPhoneDaemonReceivers.getAll({ daemonDir });
        return { before, both, after };
      });

      then('an absent dir reads as no receivers', () => {
        expect(result.before).toEqual({ receivers: [], unreadable: [] });
      });

      then('each pair is listed once, sorted', () => {
        expect(result.both.receivers).toEqual([DUNES, SANDPINE]);
      });

      then('a drop removes one pair; a second drop is a no-op', () => {
        expect(result.after.receivers).toEqual([DUNES]);
      });
    });
  });

  given('[case2] a receivers dir with one file that does not parse', () => {
    when('[t0] the receivers are read', () => {
      const result = useThen(
        'the good pair is read, the bad file named',
        async () => {
          const daemonDir = join(
            genTempDir({ slug: 'dao-phone-daemon-receivers-case2' }),
            'phone.daemon',
          );
          await daoPhoneDaemonReceivers.findsert({
            daemonDir,
            receiver: SANDPINE,
          });
          const bad = join(daemonDir, 'receivers', 'zzzz.json');
          await fs.writeFile(bad, '{ not json');
          return {
            found: await daoPhoneDaemonReceivers.getAll({ daemonDir }),
            bad,
          };
        },
      );

      then('one bad file stops no other receiver', () => {
        expect(result.found.receivers).toEqual([SANDPINE]);
        expect(result.found.unreadable).toEqual([result.bad]);
      });
    });
  });

  given('[case3] a registered receiver the daemon reports on', () => {
    when(
      '[t0] the daemon writes a rest, then a listen, then the pair drops',
      () => {
        const result = useThen('the last status is read back', async () => {
          const daemonDir = join(
            genTempDir({ slug: 'dao-phone-daemon-receivers-case3' }),
            'phone.daemon',
          );
          await daoPhoneDaemonReceivers.findsert({
            daemonDir,
            receiver: SANDPINE,
          });
          const before = await daoPhoneDaemonReceivers.getOneStatus({
            daemonDir,
            receiver: SANDPINE,
          });
          await daoPhoneDaemonReceivers.setStatus({
            daemonDir,
            receiver: SANDPINE,
            status: {
              status: 'RESTING',
              why: 'no slack app token for phone://slack=sandpine',
              fix: 'a human runs: rhx phone.auth gen --reach phone://slack=sandpine',
            },
          });
          const rested = await daoPhoneDaemonReceivers.getOneStatus({
            daemonDir,
            receiver: SANDPINE,
          });
          await daoPhoneDaemonReceivers.setStatus({
            daemonDir,
            receiver: SANDPINE,
            status: { status: 'LIVE', why: null, fix: null },
          });
          const live = await daoPhoneDaemonReceivers.getOneStatus({
            daemonDir,
            receiver: SANDPINE,
          });
          const listed = await daoPhoneDaemonReceivers.getAll({ daemonDir });
          await daoPhoneDaemonReceivers.del({ daemonDir, receiver: SANDPINE });
          const after = await daoPhoneDaemonReceivers.getOneStatus({
            daemonDir,
            receiver: SANDPINE,
          });
          return { before, rested, live, listed, after };
        });

        then('a receiver the daemon has not reported on reads null', () => {
          expect(result.before).toEqual(null);
        });

        then('a rest reads back with its why and fix', () => {
          expect(result.rested).toEqual({
            status: 'RESTING',
            why: 'no slack app token for phone://slack=sandpine',
            fix: 'a human runs: rhx phone.auth gen --reach phone://slack=sandpine',
          });
        });

        then('a later listen overwrites it', () => {
          expect(result.live).toEqual({ status: 'LIVE', why: null, fix: null });
        });

        then('the status file is never read as a registration', () => {
          expect(result.listed).toEqual({
            receivers: [SANDPINE],
            unreadable: [],
          });
        });

        then('a drop removes the status too', () => {
          expect(result.after).toEqual(null);
        });
      },
    );
  });
});
