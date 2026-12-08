import { PassThrough } from 'stream';
import { given, then, useThen, when } from 'test-fns';

import { getPhoneStopPayloadFromStdin } from './getPhoneStopPayloadFromStdin';

/**
 * .what = a stand-in stdin, optionally a tty, and a log that keeps each line
 */
const genStdin = (input: { isTTY: boolean }) => {
  const stdin: PassThrough & { isTTY?: boolean } = new PassThrough();
  stdin.isTTY = input.isTTY;
  const logs: string[] = [];
  return { stdin, logs, log: (line: string) => logs.push(line) };
};

describe('getPhoneStopPayloadFromStdin', () => {
  given('[case1] a payload that streams whole, then closes', () => {
    when('[t0] the stop reads it', () => {
      const result = useThen('it reads the two facts', async () => {
        const { stdin, logs, log } = genStdin({ isTTY: false });
        const payload = getPhoneStopPayloadFromStdin({ log, stdin });
        stdin.end('{"session_id":"session-a","stop_hook_active":true}');
        return { payload: await payload, logs };
      });

      then('the session and the repeat stop are read', () => {
        expect(result.payload).toEqual({
          session: 'session-a',
          isStopAgain: true,
        });
        expect(result.logs).toEqual([]);
      });
    });
  });

  given('[case2] a tty, where a human runs the hook by hand', () => {
    when('[t0] the stop reads it', () => {
      const result = useThen('it reads no stdin', async () => {
        const { stdin, log } = genStdin({ isTTY: true });
        return getPhoneStopPayloadFromStdin({ log, stdin });
      });

      then('it is a first stop with no session', () => {
        expect(result).toEqual({ session: null, isStopAgain: false });
      });
    });
  });

  given('[case3] a pipe that faults mid-read', () => {
    when('[t0] the stop reads it', () => {
      const result = useThen('it names the fault', async () => {
        const { stdin, logs, log } = genStdin({ isTTY: false });
        const payload = getPhoneStopPayloadFromStdin({ log, stdin });
        stdin.write('{"session_id":"sess');
        stdin.destroy(new Error('EPIPE: broken pipe'));
        return { payload: await payload, logs };
      });

      then(
        'the stop is a first stop on the fixed key, so its why-not is named once',
        () => {
          expect(result.payload).toEqual({
            session: 'payload-unreadable',
            isStopAgain: false,
          });
        },
      );

      then('the fault is named on stderr', () => {
        expect(result.logs.join('\n')).toContain(
          '💥 MalfunctionError: the stop payload on stdin was unreadable (EPIPE: broken pipe)',
        );
      });

      then('the fault line, as a reader sees it, matches its snapshot', () => {
        expect(result.logs.length).toEqual(1);
        expect(result.logs.join('\n')).toMatchSnapshot();
      });
    });
  });

  given(
    '[case4] a pipe that streams part of a payload and never closes',
    () => {
      when('[t0] the stop reads it', () => {
        const result = useThen('it cuts off at 2s', async () => {
          const { stdin, logs, log } = genStdin({ isTTY: false });
          const payload = getPhoneStopPayloadFromStdin({ log, stdin });
          stdin.write('{"session_id":"sess');
          return { payload: await payload, logs };
        });

        then('the stop is a first stop on the fixed key', () => {
          expect(result.payload).toEqual({
            session: 'payload-unreadable',
            isStopAgain: false,
          });
        });

        then('the cut-off is named on stderr', () => {
          expect(result.logs.join('\n')).toContain(
            'cut off at 2s, mid-payload',
          );
        });

        then(
          'the cut-off line, as a reader sees it, matches its snapshot',
          () => {
            expect(result.logs.length).toEqual(1);
            expect(result.logs.join('\n')).toMatchSnapshot();
          },
        );
      });
    },
  );

  given(
    '[case6] a payload that reads whole but names no session (a drift of claude shape)',
    () => {
      when('[t0] the stop reads it', () => {
        const result = useThen('it keys on the fixed key', async () => {
          const { stdin, logs, log } = genStdin({ isTTY: false });
          const payload = getPhoneStopPayloadFromStdin({ log, stdin });
          stdin.end('{"sessionId":"session-a","stopHookActive":true}');
          return { payload: await payload, logs };
        });

        then(
          'the stop keys on payload-unreadable, so the ledger still names its why-not once',
          () => {
            expect(result.payload).toEqual({
              session: 'payload-unreadable',
              isStopAgain: false,
            });
          },
        );

        then('the drift is named on stderr', () => {
          expect(result.logs.join('\n')).toContain(
            '💥 MalfunctionError: the stop payload on stdin named no session_id',
          );
        });

        then(
          'the drift line and its fix branch, as a reader sees them, match their snapshot',
          () => {
            expect(result.logs.length).toEqual(2);
            expect(result.logs[1]).toContain('└─ fix: ');
            expect(result.logs.join('\n')).toMatchSnapshot();
          },
        );
      });
    },
  );

  given('[case5] a pipe that never writes and never closes', () => {
    when('[t0] the stop reads it', () => {
      const result = useThen('it cuts off at 2s with naught read', async () => {
        const { stdin, logs, log } = genStdin({ isTTY: false });
        return {
          payload: await getPhoneStopPayloadFromStdin({ log, stdin }),
          logs,
        };
      });

      then('it is a first stop with no session, and no fault named', () => {
        expect(result.payload).toEqual({ session: null, isStopAgain: false });
        expect(result.logs).toEqual([]);
      });
    });
  });
});
