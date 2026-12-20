import type {
  PhoneTether,
  PhoneTetherFault,
  PhoneTetherLine,
} from '@src/access/sdks/sdkPhoneGrove';

import { asPhoneErrorHeadline } from '../render/asPhoneErrorHeadline';
import {
  asPhoneExchangeLogLine,
  type PhoneTetherScanTally,
} from './asPhoneExchangeLogLine';
import type { PhoneExchangeContext } from './PhoneExchangeContext';
import { setPhoneSpoolEntryIntoInbox } from './setPhoneSpoolEntryIntoInbox';

/**
 * .what = the spans of a tether: the reader's beat and scan, and the bounds of the redial backoff
 * .note = a tether silent for `quietBeats` beats is closed and redialed: ssh's own keepalive covers
 *         a dead route, this covers a reader that froze while its ssh lived (i009)
 */
export type PhoneTetherSpans = {
  heartbeatMs: number;
  scanMs: number;
  redialMinMs: number;
  redialMaxMs: number;
  quietBeats: number;
};

/**
 * .what = waits a span, or less if the tether is told to stop
 */
const sleepUnlessStopped = async (input: {
  ms: number;
  control: { isStopped: boolean };
}): Promise<void> => {
  const until = Date.now() + input.ms;
  while (!input.control.isStopped && Date.now() < until)
    await new Promise((done) => setTimeout(done, Math.min(100, input.ms)));
};

/**
 * .what = counts one outcome of the catch-up scan; an entry offered after the scan counts naught
 * .why = the scan tally is logged once, at the catch-up end; each outcome names its one counter
 * .note = deliberate mutation: the tally is local to one tether life
 */
const addToScanTally = (input: {
  tally: PhoneTetherScanTally;
  outcome: keyof PhoneTetherScanTally;
  isScan: boolean;
}): void => {
  if (!input.isScan) return;
  input.tally[input.outcome] += 1;
};

/**
 * .what = whether a tether has been silent past its allowance of beats (i009)
 */
const isTetherQuiet = (input: {
  quietMs: number;
  spans: PhoneTetherSpans;
}): boolean => input.quietMs > input.spans.quietBeats * input.spans.heartbeatMs;

/**
 * .what = a span in whole seconds, never under `floor`, as a log line names it
 */
const asSecondsWhole = (input: { ms: number; floor: number }): number =>
  Math.max(input.floor, Math.round(input.ms / 1000));

/**
 * .what = the next redial span: the min once a reader was heard, else double, capped at the max
 */
const asRedialMsNext = (input: {
  ms: number;
  isHeard: boolean;
  spans: PhoneTetherSpans;
}): number =>
  input.isHeard
    ? input.spans.redialMinMs
    : Math.min(input.ms * 2, input.spans.redialMaxMs);

/**
 * .what = one life of a tether: open it, take each entry it offers, and return how it ended
 * .note = entries are taken one at a time, in the order they came down, so the acks go up in order
 * .note = an entry belongs to the scan when it came down before the `caught-up` line; that is read
 *         at its arrival, never when its take runs, so the tally does not hang on the chain's pace
 * .note = deliberate mutation: the tally, the last-line clock, the link, and the entry chain are
 *         local to this one life, written only by its own callbacks
 */
const runOneTetherLife = async (
  input: {
    grove: string;
    control: { isStopped: boolean };
    spans: PhoneTetherSpans;
  },
  context: PhoneExchangeContext,
): Promise<{
  isHeard: boolean;
  headline: string;
  fault: PhoneTetherFault | 'open';
}> => {
  const tally: PhoneTetherScanTally = {
    found: 0,
    kept: 0,
    refused: 0,
    unreadable: 0,
    faulted: 0,
  };
  const life = { lastLineAt: Date.now(), isHeard: false, isScanDone: false };
  const link: { tether: PhoneTether | null } = { tether: null };

  // the entry chain starts only once the tether is linked, so an entry's ack always has a tether
  // to go up, however fast the first line comes down
  const linked = { done: (): void => undefined };
  const chain = {
    tail: new Promise<void>((done) => {
      linked.done = done;
    }),
  };

  // take one entry into its seat, then send its answer up; an unreadable entry gets no answer
  const takeEntry = async (offer: {
    line: Extract<PhoneTetherLine, { kind: 'entry' }>;
    isScan: boolean;
  }): Promise<void> => {
    const { line, isScan } = offer;
    const answer = await setPhoneSpoolEntryIntoInbox(
      { grove: input.grove, tree: line.tree, uuid: line.uuid, json: line.json },
      context,
    );
    if (!answer) {
      addToScanTally({ tally, outcome: 'unreadable', isScan });
      return;
    }
    link.tether?.ack({ tree: line.tree, uuid: line.uuid, ...answer });
    addToScanTally({ tally, outcome: answer.answer, isScan });
    if (isScan) return;
    context.log(
      asPhoneExchangeLogLine(
        answer.answer === 'kept'
          ? {
              kind: 'text.kept',
              grove: input.grove,
              uuid: line.uuid,
              tree: line.tree,
            }
          : {
              kind: 'text.refused',
              grove: input.grove,
              uuid: line.uuid,
              tree: line.tree,
              reason: answer.reason,
            },
      ),
    );
  };

  // each line down: a beat marks the reader heard; the catch-up end logs the tally; an entry queues
  const onLine = (line: PhoneTetherLine): void => {
    life.lastLineAt = Date.now();
    if (line.kind === 'heartbeat') {
      life.isHeard = true;
      return;
    }
    if (line.kind === 'caught-up') {
      life.isScanDone = true;
      chain.tail = chain.tail.then(() =>
        context.log(
          asPhoneExchangeLogLine({
            kind: 'tether.open',
            grove: input.grove,
            tally,
          }),
        ),
      );
      return;
    }
    const isScan = !life.isScanDone;
    addToScanTally({ tally, outcome: 'found', isScan });
    chain.tail = chain.tail
      .then(() => takeEntry({ line, isScan }))
      .catch((error: unknown) => {
        addToScanTally({ tally, outcome: 'faulted', isScan });
        context.log(
          asPhoneExchangeLogLine({
            kind: 'text.faulted',
            grove: input.grove,
            uuid: line.uuid,
            cause: asPhoneErrorHeadline({ error }),
          }),
        );
      });
  };

  // open the tether; a grove the registry does not name ends this life at once, with its cause
  const opened = await context.sdkTether
    .open({
      grove: input.grove,
      laptop: context.groveSelf,
      heartbeatMs: input.spans.heartbeatMs,
      scanMs: input.spans.scanMs,
      onLine,
    })
    .then(
      (tether) => ({ tether, headline: null }),
      (error: unknown) => ({
        tether: null,
        headline: asPhoneErrorHeadline({ error }),
      }),
    );
  if (!opened.tether)
    return {
      isHeard: false,
      headline: opened.headline ?? 'no tether',
      fault: 'open',
    };
  const tether = opened.tether;
  link.tether = tether;
  linked.done();

  // close the tether once, when told to stop or once it goes quiet
  const closer = { isClosed: false };
  const closeOnce = (): void => {
    if (closer.isClosed) return;
    closer.isClosed = true;
    tether.close();
  };
  const watch = setInterval(() => {
    if (input.control.isStopped) return closeOnce();
    const quietMs = Date.now() - life.lastLineAt;
    if (closer.isClosed || !isTetherQuiet({ quietMs, spans: input.spans }))
      return;
    context.log(
      asPhoneExchangeLogLine({
        kind: 'tether.quiet',
        grove: input.grove,
        quietSeconds: asSecondsWhole({ ms: quietMs, floor: 0 }),
      }),
    );
    closeOnce();
  }, 100);
  const exit = await tether.exited;
  clearInterval(watch);
  await chain.tail;
  return { isHeard: life.isHeard, headline: exit.headline, fault: exit.fault };
};

/**
 * .what = the log kind for a tether life that ended: lost once heard; refused when the grove
 *         answered but its reader never spoke; else unanswered
 * .why = a wake cures an ssh fault only; a reader that refused to start needs its own fix on the
 *        grove, so it must never be logged as a grove that gave no answer
 */
const asTetherEndKind = (input: {
  isHeard: boolean;
  fault: PhoneTetherFault | 'open';
}): 'tether.lost' | 'tether.refused' | 'tether.unanswered' => {
  if (input.isHeard) return 'tether.lost';
  if (input.fault === 'reader') return 'tether.refused';
  return 'tether.unanswered';
};

/**
 * .what = keeps one tether to one grove open until told to stop: dial, take, and redial with backoff
 * .why = a laptop takes no inbound port; this loop is how a grove's texts reach it. a tether that
 *        dies is redialed, and each new reader offers every entry again, the catch-up scan (i005)
 * .note = the backoff doubles from the min to the max while the grove does not answer, and drops
 *         back to the min once a reader is heard
 * .note = deliberate mutation: the redial span is local to this loop
 */
export const runPhoneTether = async (
  input: {
    grove: string;
    control: { isStopped: boolean };
    spans: PhoneTetherSpans;
  },
  context: PhoneExchangeContext,
): Promise<void> => {
  const redial = { ms: input.spans.redialMinMs };
  while (!input.control.isStopped) {
    const life = await runOneTetherLife(input, context);
    if (input.control.isStopped) break;
    if (life.isHeard) redial.ms = input.spans.redialMinMs;
    context.log(
      asPhoneExchangeLogLine({
        kind: asTetherEndKind(life),
        grove: input.grove,
        headline: life.headline,
        redialSeconds: asSecondsWhole({ ms: redial.ms, floor: 1 }),
      }),
    );
    await sleepUnlessStopped({ ms: redial.ms, control: input.control });
    redial.ms = asRedialMsNext({
      ms: redial.ms,
      isHeard: life.isHeard,
      spans: input.spans,
    });
  }
  context.log(
    asPhoneExchangeLogLine({ kind: 'tether.closed', grove: input.grove }),
  );
};
