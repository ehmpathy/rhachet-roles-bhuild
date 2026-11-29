/**
 * .what = the cold read of the dispatcher's Stop reminder: the stock `radio.task.queue get --when
 *         hook.onStop` line, plus the 30 min bound over each queued record
 * .why  = the stock cli module pulls the drain and send path a `get` never calls, so a loaded box
 *         timed the stop out at its 10 s cut; this module loads only what the get path calls
 *
 * usage (by the bash front, stop.radio-held-reminder.sh, never by hand):
 *   node <pkg>/dist/contract/cli/radioTaskHeldReminder.js [<stale-at file>]
 *
 * guarantee:
 *   - stdout = the stock line, byte for byte, plus each record that waits on a human; naught when
 *     no record is queued
 *   - exit 2 = a record this worktree can move is past the bound: its age, owner, and next acts on stderr
 *   - exit 0 = no block; exit 1 = a fault, never 2, so a fault never blocks the stop
 *   - when a stale-at file is named, writes the epoch second the verdict goes stale (0 = never)
 *   - reads local files only: no network, no send
 *
 * .note = RADIO_HELD_REMINDER_NOW (epoch seconds) is the clock seam for the suite
 */
import { withEmojiSpaceShim } from 'emoji-space-shim';
import { asIsoTimeStamp, type IsoTimeStamp, now } from 'iso-time';
import path from 'path';

import { asRadioHeldOutput } from '@src/domain.operations/radio/record/asRadioHeldOutput';
import {
  type AgedRecord,
  asRadioHeldReminderVerdict,
} from '@src/domain.operations/radio/record/asRadioHeldReminderVerdict';
import { getAllRadioTaskRecordsHeldWithLift } from '@src/domain.operations/radio/record/getAllRadioTaskRecordsHeldWithLift';
import { getOneRadioTaskRecordAge } from '@src/domain.operations/radio/record/getOneRadioTaskRecordAge';
import { setRadioReminderStaleAt } from '@src/domain.operations/radio/record/setRadioReminderStaleAt';
import { asCliMalfunctionOutput } from '@src/infra/cli/asCliMalfunctionOutput';
import { withStopHookNeverBlocks } from '@src/infra/cli/withStopHookNeverBlocks';

/**
 * .what = the clock: the seam when it is a whole count of epoch seconds, else now
 * .why = the same read as the bash front's (`^[0-9]+$`), so the two halves never disagree on the
 *        clock; a malformed seam is ignored by both, never cast into an invalid instant
 */
const getNowFromEnv = (input: { env: NodeJS.ProcessEnv }): IsoTimeStamp => {
  const seam = input.env.RADIO_HELD_REMINDER_NOW ?? '';
  if (!/^[0-9]+$/.test(seam)) return now();
  return asIsoTimeStamp(new Date(Number(seam) * 1000));
};

/**
 * .what = the cache fault as a seat reads it: what failed, where, why, and the fix
 * .why = a bare errno names no move; the fix says what to clear and that no record is lost. the lead
 *        blank line sets this tree apart from the verdict tree above it
 */
const asStaleAtFaultText = (input: {
  staleFile: string;
  why: string;
}): string => {
  // the bash front passes a path through its own dir's `..` segments; a seat reads it clean
  const where = path.normalize(input.staleFile);
  return [
    '',
    '💥 MalfunctionError: the stop reminder kept no verdict; the next stop reads cold',
    `   ├─ where: ${where}`,
    `   ├─ why:   ${input.why}`,
    `   └─ fix:   make ${path.dirname(where)} a dir this user can write (a file or a read-only dir stands there). no record is lost; each stop reads cold until then`,
  ].join('\n');
};

/**
 * .what = keep the verdict's stale-at for the bash front, and say so when it could not
 * .why = the verdict is already reported and its exit code set; this write only lets the next stop
 *        skip node, so no fault here, a defect included, may throw past the reported verdict
 */
const setStaleAtBestEffort = (input: {
  staleFile: string;
  staleAt: IsoTimeStamp | null;
}): void => {
  try {
    const kept = setRadioReminderStaleAt({
      path: input.staleFile,
      staleAt: input.staleAt,
    });
    if (!kept.kept)
      console.error(
        asStaleAtFaultText({ staleFile: input.staleFile, why: kept.fault }),
      );
  } catch (error) {
    // a defect on the cache path: named loud, never allowed to soften the verdict above it
    console.error(
      asStaleAtFaultText({
        staleFile: input.staleFile,
        why: error instanceof Error ? error.message : String(error),
      }),
    );
  }
};

/**
 * .what = read the queued records, judge each against the bound, and report the verdict
 * .why  = one Stop hook run; the bash front keeps its output until an input or the clock moves
 */
const _cliRadioTaskHeldReminder = async (): Promise<void> => {
  const context = { cwd: process.cwd(), homeDir: process.env.HOME };
  const staleFile = process.argv[2] ?? null;
  const nowAt = getNowFromEnv({ env: process.env });

  // the stock line, from the same ops the stock get calls
  const queued = await getAllRadioTaskRecordsHeldWithLift({}, context);
  const stockLine = asRadioHeldOutput({ held: queued, mode: 'hook.onStop' });

  // each record beside its age, then the verdict
  const aged: AgedRecord[] = queued.map(({ record, lift, dir }) => ({
    record,
    lift,
    ...getOneRadioTaskRecordAge({ record, dir, now: nowAt }),
  }));
  const verdict = asRadioHeldReminderVerdict({ stockLine, aged });

  // report it first, so no cache fault can lose the reminder or soften a block
  if (verdict.stdout) console.log(verdict.stdout);
  if (verdict.stderr) console.error(verdict.stderr);
  process.exitCode = verdict.exitCode;

  // then let the bash front keep it; a write fault costs only the cache, and says so
  if (!staleFile) return;
  setStaleAtBestEffort({ staleFile, staleAt: verdict.staleAt });
};

/**
 * .what = the cold read, with the never-blocks guard composed in: a constraint keeps its header and
 *         exits 1, so a fault never blocks the stop
 */
export const cliRadioTaskHeldReminder = withStopHookNeverBlocks(
  _cliRadioTaskHeldReminder,
  { argv: ['hook.onStop'] }, // this module only ever runs as the Stop hook
);

// run when node loads this file as its entry; a malfunction prints as the cli index does, exit 1
if (require.main === module)
  void withEmojiSpaceShim({ logic: cliRadioTaskHeldReminder }).catch(
    (error: unknown) => {
      console.error(
        error instanceof Error
          ? asCliMalfunctionOutput({ error })
          : `💥 MalfunctionError: ${String(error)}`,
      );
      process.exit(1);
    },
  );
