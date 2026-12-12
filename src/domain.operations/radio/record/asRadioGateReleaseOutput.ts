import { asHeldStateLines } from './asHeldStateLines';
import { asHeldStates, type HeldEntry } from './asHeldStates';
import { asRadioQueueFixLines } from './asRadioQueueFixLines';
import { asRadioReplayWarnLines } from './asRadioReplayWarnLines';
import { asRadioTaskRecordLabel } from './asRadioTaskRecordLabel';
import { asRadioTaskRepoSlug } from './asRadioTaskRepoSlug';
import { asRadioTreeLines } from './asRadioTreeLines';
import { asStateAhead } from './asStateAhead';

/**
 * .what = the release gate's verdict over the undelivered radio tasks of a tree
 * .why  = `git.release` asks "has every task left this tree?"; a refusal must name each
 *         task, why it waits, and the moves that free it, so the clone acts without a search
 *
 * .note = `isBlocked` is false when none is undelivered, true when one or more is; the contract
 *         layer maps it to the seam's exit code. a record that cannot be read never reaches
 *         here: the strict read fails loud first
 * .note = each record's reason reads `waits: …`, the form the seam nests under its gate
 * .note = the params of the reused operations keep their extant names (`held`, `state`)
 */
export const asRadioGateReleaseOutput = (input: {
  queued: HeldEntry[];
}): { isBlocked: boolean; stdout: string } => {
  const { queued } = input;
  if (queued.length === 0)
    return {
      isBlocked: false,
      stdout: '🦫 radio queue drained: naught undelivered',
    };

  const noun = queued.length === 1 ? 'task' : 'tasks';
  const waits = asHeldStates({ held: queued });
  const branches = Array.from(queued, (entry, index) => {
    const [lineWait, ...linesMove] = asHeldStateLines({
      entry,
      state: waits[index]!,
      stateAhead: asStateAhead({ held: queued, states: waits, entry }),
      lead: 'waits',
    });
    return {
      line: `${entry.record.key} ${asRadioTaskRecordLabel(entry)} → ${asRadioTaskRepoSlug({ repo: entry.record.repo })}`,
      children: [
        lineWait!,
        ...linesMove,
        ...(entry.lift ? [`lift it (human): ${entry.lift}`] : []),
        // the record's own moves, as the queue list names them, so a repeat of a failed move is not offered
        ...asRadioReplayWarnLines({ record: entry.record }),
        ...asRadioQueueFixLines({
          record: entry.record,
          authOverride: null,
          detail: null,
        }),
      ],
    };
  });
  const stdout = [
    `🦫 release blocked: ${queued.length} radio ${noun} undelivered`,
    ...asRadioTreeLines({
      branches: [
        ...branches,
        {
          line: 'fix, pick one per record',
          children: [
            'rhx radio.task.queue drain — sends each record whose gate is open; a shut gate sends none, so lift it first, as its line says',
            'rhx radio.task.queue set --uuid <uuid> --auth as-human — amends the auth of one record',
            'rhx radio.task.queue del --uuid <uuid> --why "<why>" — drops one record UNSENT: its task never reaches the radio',
          ],
        },
      ],
    }),
  ].join('\n');
  return { isBlocked: true, stdout };
};
