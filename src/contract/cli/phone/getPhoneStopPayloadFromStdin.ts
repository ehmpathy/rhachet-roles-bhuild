import type { Readable } from 'stream';

import { asPhoneStopPayload } from './asPhoneStopPayload';

/**
 * .what = how long the stop waits for claude's payload on stdin before it reads none
 * .why = a pipe that never closes must not spend the hook's 30s budget
 */
const STDIN_WAIT_MS = 2000;

/**
 * .what = the ledger key a stop uses when its payload could not be read
 * .why = a why-not is named once per session; with no session to key on, the stop keys on this
 *        one, so the why-not is named once and never on every stop
 */
const SESSION_OF_PAYLOAD_UNREADABLE = 'payload-unreadable';

/**
 * .what = the two facts the stop hook reads from claude's Stop payload on stdin
 * .why = the ledger and the no-loop guard each need a fact only the Stop payload carries
 *
 * .note = a tty (a human runs the hook by hand) reads no stdin; stdin is read for at most 2s, so
 *         the hook never hangs; the parse is `asPhoneStopPayload`
 * .note = a read that faults, or that the 2s cut off mid-payload, is named on stderr and read as
 *         a first stop keyed on `payload-unreadable`: the why-not still reaches the seat, once,
 *         and the fixed key means a fault on every stop can not trap it
 * .note = a payload that reads whole but names no session (claude renamed or retyped the field)
 *         takes the same fixed key, and is named on stderr: a drift can not void the ledger's
 *         once-per-session dedupe, so it can not trap the seat either
 */
export const getPhoneStopPayloadFromStdin = async (context: {
  log: (line: string) => void;
  stdin: Readable & { isTTY?: boolean };
}): Promise<{ session: string | null; isStopAgain: boolean }> => {
  const stdin = context.stdin;
  if (stdin.isTTY) return { session: null, isStopAgain: false };
  const read = await new Promise<{ text: string; fault: string | null }>(
    (done) => {
      // .note = deliberate mutation: chunks gather as stdin streams them
      const chunks: Buffer[] = [];
      const finish = (fault: string | null) => {
        clearTimeout(timer);
        done({ text: Buffer.concat(chunks).toString('utf8'), fault });
      };
      const timer = setTimeout(() => {
        stdin.destroy();
        finish(chunks.length > 0 ? 'cut off at 2s, mid-payload' : null);
      }, STDIN_WAIT_MS);
      stdin.on('data', (chunk: Buffer) => chunks.push(chunk));
      stdin.on('end', () => finish(null));
      stdin.on('error', (error: Error) => finish(error.message));
    },
  );
  if (read.fault) {
    context.log(
      `💥 MalfunctionError: the stop payload on stdin was unreadable (${read.fault}); read as a first stop, its why-not named once`,
    );
    return { session: SESSION_OF_PAYLOAD_UNREADABLE, isStopAgain: false };
  }

  // a payload arrived but names no session: claude's shape drifted, so key on the fixed one
  const payload = asPhoneStopPayload({ text: read.text });
  if (payload.session !== null || read.text.trim() === '') return payload;
  context.log(
    '💥 MalfunctionError: the stop payload on stdin named no session_id; this stop still tells each queued text',
  );
  context.log(
    '   └─ fix: match the session key the phone hook reads to the Stop payload claude sends',
  );
  return {
    session: SESSION_OF_PAYLOAD_UNREADABLE,
    isStopAgain: payload.isStopAgain,
  };
};
