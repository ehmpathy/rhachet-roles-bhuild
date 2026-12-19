/**
 * .what = the cold read of the dispatcher's onStop reminder: the stock `radio.task.queue get --when
 *         hook.onStop` line, byte for byte, from a module that loads only the get path
 * .why  = the stock cli module pulls the drain and send path a `get` never calls, so a loaded box
 *         timed the stop out at its 10 s cut; this module loads only what the get path calls
 *
 * usage (by the bash front, stop.radio-held-reminder.sh, never by hand):
 *   node <pkg>/dist/contract/cli/radioTaskHeldReminder.js
 *
 * guarantee:
 *   - stdout = the stock line, byte for byte; naught when no record is queued
 *   - exit 0 on a clean read; a fault exits 1, as the stock does, never 2: it never blocks the stop
 *   - reads local files only: no network, no send
 */
import { withEmojiSpaceShim } from 'emoji-space-shim';
import { HelpfulError } from 'helpful-errors';

import { asRadioHeldOutput } from '@src/domain.operations/radio/record/asRadioHeldOutput';
import { getAllRadioTaskRecordsHeldWithLift } from '@src/domain.operations/radio/record/getAllRadioTaskRecordsHeldWithLift';
import { asCliMalfunctionOutput } from '@src/infra/cli/asCliMalfunctionOutput';
import { withStopHookNeverBlocks } from '@src/infra/cli/withStopHookNeverBlocks';

/**
 * .what = read the queued records and print the stock stop line
 * .why  = the same two ops, in the same order, as the stock `get --when hook.onStop` branch
 */
const _cliRadioTaskHeldReminder = async (): Promise<void> => {
  const context = { cwd: process.cwd(), homeDir: process.env.HOME };
  const held = await getAllRadioTaskRecordsHeldWithLift({}, context);
  const output = asRadioHeldOutput({ held, mode: 'hook.onStop' });
  if (output === null) return;
  console.log(JSON.stringify({ systemMessage: output }));
};

/**
 * .what = the cold read, with the stock never-blocks guard composed in: a constraint keeps its
 *         header and exits 1, so a fault never blocks the stop
 */
export const cliRadioTaskHeldReminder = withStopHookNeverBlocks(
  _cliRadioTaskHeldReminder,
  { argv: ['hook.onStop'] }, // this module only ever runs as the onStop hook
);

// run when node loads this file as its entry; a fault exits as the stock cli index's does: a
// helpful malfunction prints its message and frames, exit 1; any other error is node's own crash, exit 1
if (require.main === module)
  void withEmojiSpaceShim({ logic: cliRadioTaskHeldReminder }).catch(
    (error: unknown) => {
      if (!(error instanceof HelpfulError)) throw error;
      console.error(asCliMalfunctionOutput({ error }));
      process.exit(1);
    },
  );
