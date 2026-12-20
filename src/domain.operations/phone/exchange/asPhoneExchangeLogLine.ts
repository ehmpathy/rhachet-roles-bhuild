/**
 * .what = the tally of one tether's catch-up scan: each entry the scan offered lands in one bucket
 * .note = found = kept + refused + unreadable + faulted, so the open line always sums
 */
export type PhoneTetherScanTally = {
  found: number;
  kept: number;
  refused: number;
  unreadable: number;
  faulted: number;
};

/**
 * .what = each event the exchange and its tethers record in the exchange log
 */
export type PhoneExchangeLogEvent =
  | { kind: 'exchange.already'; pid: number | null }
  | { kind: 'exchange.up'; pid: number }
  | { kind: 'exchange.down'; pid: number }
  | { kind: 'reconcile.failed'; cause: string }
  | { kind: 'reconcile.done'; tethers: number; opened: number; closed: number }
  | { kind: 'forest.unread'; cause: string }
  | { kind: 'forest.record.unreadable'; grove: string }
  | { kind: 'tether.open'; grove: string; tally: PhoneTetherScanTally }
  | { kind: 'text.kept'; grove: string; uuid: string; tree: string }
  | {
      kind: 'text.refused';
      grove: string;
      uuid: string;
      tree: string;
      reason: string;
    }
  | { kind: 'text.faulted'; grove: string; uuid: string; cause: string }
  | { kind: 'entry.unreadable'; grove: string; cause: string; path: string }
  | { kind: 'tether.quiet'; grove: string; quietSeconds: number }
  | {
      kind: 'tether.lost';
      grove: string;
      headline: string;
      redialSeconds: number;
    }
  | {
      kind: 'tether.refused';
      grove: string;
      headline: string;
      redialSeconds: number;
    }
  | {
      kind: 'tether.unanswered';
      grove: string;
      headline: string;
      redialSeconds: number;
    }
  | { kind: 'tether.closed'; grove: string };

/**
 * .what = a count with its noun, singular for one
 */
const asCountWords = (input: {
  count: number;
  one: string;
  many: string;
}): string => `${input.count} ${input.count === 1 ? input.one : input.many}`;

/**
 * .what = the open line of a tether: what its catch-up scan found, and what became of each entry
 */
const asTetherOpenLine = (input: {
  grove: string;
  tally: PhoneTetherScanTally;
}): string => {
  const { found, kept, refused, unreadable, faulted } = input.tally;
  if (found === 0) return `${input.grove}: tether open; scan found no entries`;
  const parts = [
    kept > 0 ? `${kept} kept` : null,
    refused > 0 ? `${refused} refused` : null,
    unreadable > 0 ? `${unreadable} unreadable left in place` : null,
    faulted > 0 ? `${faulted} not taken, offered again on this tether` : null,
  ].filter((part): part is string => part !== null);
  return `${input.grove}: tether open; scan found ${asCountWords({ count: found, one: 'entry', many: 'entries' })}: ${parts.join(', ')}`;
};

/**
 * .what = the one line the exchange log records for an event
 * .why = the exchange log is what a human reads when `phone.daemon set` names it after a fault; one
 *        transformer owns every line, so its words are pinned by one snapshot suite and never drift
 */
export const asPhoneExchangeLogLine = (
  event: PhoneExchangeLogEvent,
): string => {
  if (event.kind === 'exchange.already')
    return `an exchange already runs (pid ${event.pid ?? 'unknown'}); to reconcile it: rhx phone.daemon set`;
  if (event.kind === 'exchange.up') return `exchange up (pid ${event.pid})`;
  if (event.kind === 'exchange.down') return `exchange down (pid ${event.pid})`;
  if (event.kind === 'reconcile.failed')
    return `reconcile failed: ${event.cause}; the next reconcile tries again: rhx phone.daemon set`;
  if (event.kind === 'reconcile.done')
    return `reconcile: ${asCountWords({ count: event.tethers, one: 'tether', many: 'tethers' })}; opened ${event.opened}, closed ${event.closed}`;
  if (event.kind === 'forest.unread')
    return `forest not read, tethers kept as they are: ${event.cause}; check it: rhx git.grove.list`;
  if (event.kind === 'forest.record.unreadable')
    return `${event.grove}: forest record unreadable, so no tether; re-register it, then: rhx phone.daemon set`;
  if (event.kind === 'tether.open') return asTetherOpenLine(event);
  if (event.kind === 'text.kept')
    return `${event.grove}: text ${event.uuid} kept for ${event.tree}`;
  if (event.kind === 'text.refused')
    return `${event.grove}: text ${event.uuid} refused for ${event.tree}: ${event.reason}`;
  if (event.kind === 'text.faulted')
    return `${event.grove}: text ${event.uuid} not taken, offered again on this tether: ${event.cause}`;
  if (event.kind === 'entry.unreadable')
    return `${event.grove}: ${event.cause}, at ${event.path} there; remove it on ${event.grove}, and its sender can resend`;
  if (event.kind === 'tether.quiet')
    return `${event.grove}: tether quiet for ${event.quietSeconds}s; closed to redial`;
  if (event.kind === 'tether.lost')
    return `${event.grove}: tether lost (${event.headline}); redial in ${event.redialSeconds}s`;
  if (event.kind === 'tether.refused')
    return `${event.grove}: answered, but its reader did not start (${event.headline}); fix it on ${event.grove}, and the redial in ${event.redialSeconds}s takes it`;
  if (event.kind === 'tether.unanswered')
    return `${event.grove}: no answer (${event.headline}); redial in ${event.redialSeconds}s; or wake it: rhx git.grove.wake ${event.grove}`;
  return `${event.grove}: tether closed`;
};
