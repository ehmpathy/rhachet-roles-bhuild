import { given, then, useThen, when } from 'test-fns';

import { genProcessHangupHandlers } from './genProcessHangupHandlers';

describe('genProcessHangupHandlers', () => {
  given('[case1] a worker that reloads on SIGHUP', () => {
    when(
      '[t0] SIGHUP fires, the handlers are removed, then SIGHUP fires again',
      () => {
        const result = useThen('each signal is counted', async () => {
          const calls = { count: 0 };
          const listenersBefore = process.listenerCount('SIGHUP');
          const { delHandlers } = genProcessHangupHandlers({
            onHangup: () => {
              calls.count += 1;
            },
          });
          const listenersLive = process.listenerCount('SIGHUP');
          process.emit('SIGHUP', 'SIGHUP');
          delHandlers();
          process.emit('SIGHUP', 'SIGHUP');
          return {
            count: calls.count,
            listenersBefore,
            listenersLive,
            listenersAfter: process.listenerCount('SIGHUP'),
          };
        });

        then('the handler runs once, for the signal it was live for', () => {
          expect(result.count).toEqual(1);
        });

        then(
          'one listener is added while live, which stops the default exit, and removed after',
          () => {
            expect(result.listenersLive).toEqual(result.listenersBefore + 1);
            expect(result.listenersAfter).toEqual(result.listenersBefore);
          },
        );
      },
    );
  });
});
