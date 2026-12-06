import { join } from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { delPhoneDaemonReceiver } from './delPhoneDaemonReceiver';
import { genPhoneDaemonReceiver } from './genPhoneDaemonReceiver';
import { getAllPhoneDaemonReceivers } from './getAllPhoneDaemonReceivers';

const SANDPINE = { adapter: 'slack', reach: 'phone://slack=sandpine' };

describe('genPhoneDaemonReceiver', () => {
  given('[case1] a grove daemon dir with no receivers', () => {
    when('[t0] a receiver is registered, twice, then dropped, twice', () => {
      const result = useThen('each step reads back', async () => {
        const daemonDir = join(
          genTempDir({ slug: 'gen-phone-daemon-receiver-case1' }),
          'phone.daemon',
        );
        await genPhoneDaemonReceiver({ daemonDir, receiver: SANDPINE });
        const once = await getAllPhoneDaemonReceivers({ daemonDir });
        await genPhoneDaemonReceiver({ daemonDir, receiver: SANDPINE });
        const twice = await getAllPhoneDaemonReceivers({ daemonDir });
        await delPhoneDaemonReceiver({ daemonDir, receiver: SANDPINE });
        const dropped = await getAllPhoneDaemonReceivers({ daemonDir });
        const dropAgain = await delPhoneDaemonReceiver({
          daemonDir,
          receiver: SANDPINE,
        }).then(
          () => null,
          (error: unknown) => error,
        );
        return { once, twice, dropped, dropAgain };
      });

      then('the receiver is listed', () => {
        expect(result.once.receivers).toEqual([SANDPINE]);
      });

      then('a second gen lists it once', () => {
        expect(result.twice.receivers).toEqual([SANDPINE]);
      });

      then('a del leaves no receivers', () => {
        expect(result.dropped.receivers).toEqual([]);
      });

      then('a second del does not throw', () => {
        expect(result.dropAgain).toBeNull();
      });
    });
  });
});
