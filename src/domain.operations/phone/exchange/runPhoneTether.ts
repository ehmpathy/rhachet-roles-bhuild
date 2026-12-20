import type {
  PhoneTether,
  PhoneTetherLine,
} from '@src/access/sdks/sdkPhoneGrove';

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
 * .what = the tally of one tether's catch-up scan, for its open line in the log
 */
type TallyOfScan = {
  found: number;
  kept: number;
  refused: number;
  unreadable: number;
};

/**
 * .what = the open line of a tether: what its catch-up scan found, and what became of each
 */
const asOpenLogLine = (input: {
  grove: string;
  tally: TallyOfScan;
}): string => {
  const { found, kept, refused, unreadable } = input.tally;
  if (found === 0) return `${input.grove}: tether open; scan found no entries`;
  const parts = [
    kept > 0 ? `${kept} kept` : null,
    refused > 0 ? `${refused} refused` : null,
    unreadable > 0 ? `${unreadable} unreadable left in place` : null,
  ].filter((part): part is string => part !== null);
  return `${input.grove}: tether open; scan found ${found} ${found === 1 ? 'entry' : 'entries'}: ${parts.join(', ')}`;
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
 * .what = one life of a tether: open it, take each entry it offers, and return how it ended
 * .note = entries are taken one at a time, in the order they came down, so the acks go up in order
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
): Promise<{ isHeard: boolean; headline: string }> => {
  const tally: TallyOfScan = { found: 0, kept: 0, refused: 0, unreadable: 0 };
  const life = { lastLineAt: Date.now(), isHeard: false, isCaughtUp: false };
  const link: { tether: PhoneTether | null } = { tether: null };
  const chain = { tail: new Promise<void>((done) => done()) };

  // take one entry into its seat, then send its answer up; an unreadable entry gets no answer
  const takeEntry = async (
    line: Extract<PhoneTetherLine, { kind: 'entry' }>,
  ): Promise<void> => {
    const answer = await setPhoneSpoolEntryIntoInbox(
      { grove: input.grove, tree: line.tree, uuid: line.uuid, json: line.json },
      context,
    );
    if (!answer) {
      if (!life.isCaughtUp) tally.unreadable += 1;
      return;
    }
    link.tether?.ack({ tree: line.tree, uuid: line.uuid, ...answer });
    if (!life.isCaughtUp) {
      tally[answer.answer] += 1;
      return;
    }
    context.log(
      answer.answer === 'kept'
        ? `${input.grove}: text ${line.uuid} kept for ${line.tree}`
        : `${input.grove}: text ${line.uuid} refused for ${line.tree}: ${answer.reason}`,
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
      chain.tail = chain.tail.then(() => {
        life.isCaughtUp = true;
        context.log(asOpenLogLine({ grove: input.grove, tally }));
      });
      return;
    }
    if (!life.isCaughtUp) tally.found += 1;
    chain.tail = chain.tail
      .then(() => takeEntry(line))
      .catch((error: unknown) =>
        context.log(
          `${input.grove}: text ${line.uuid} not taken, offered again on the next dial: ${String(error)}`,
        ),
      );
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
        headline: error instanceof Error ? error.message : String(error),
      }),
    );
  if (!opened.tether)
    return { isHeard: false, headline: opened.headline ?? 'no tether' };
  const tether = opened.tether;
  link.tether = tether;

  // close the tether once told to stop, or once it goes quiet
  const watch = setInterval(() => {
    const quietMs = Date.now() - life.lastLineAt;
    if (input.control.isStopped) return tether.close();
    if (quietMs <= input.spans.quietBeats * input.spans.heartbeatMs) return;
    context.log(
      `${input.grove}: tether quiet for ${Math.round(quietMs / 1000)}s; closed to redial`,
    );
    life.lastLineAt = Date.now();
    tether.close();
  }, 100);
  const exit = await tether.exited;
  clearInterval(watch);
  await chain.tail;
  return { isHeard: life.isHeard, headline: exit.headline };
};

/**
 * .what = keeps one tether to one grove open until told to stop: dial, take, and redial with backoff
 * .why = a laptop takes no inbound port; this loop is how a grove's texts reach it. a tether that
 *        dies is redialed, and each new reader offers every entry again, the catch-up scan (i5)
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
    const seconds = Math.max(1, Math.round(redial.ms / 1000));
    context.log(
      life.isHeard
        ? `${input.grove}: tether lost (${life.headline}); redial in ${seconds}s`
        : `${input.grove}: no answer (${life.headline}); redial in ${seconds}s; or wake it: rhx git.grove.wake ${input.grove}`,
    );
    await sleepUnlessStopped({ ms: redial.ms, control: input.control });
    if (!life.isHeard)
      redial.ms = Math.min(redial.ms * 2, input.spans.redialMaxMs);
  }
  context.log(`${input.grove}: tether closed`);
};
