import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';

/**
 * .what = the text a reply threads under: the first `out` copy of the thread the answered text sits
 *         in, found by a walk back along each `re` at the same address
 * .why = an outside app threads on its first post. the human's own line, or a seat's earlier reply,
 *        sits inside that thread with an id of its own; a reply posted under that id would start a
 *        second thread no `out` copy owns, so a later answer in it could route to no seat
 *
 * .note = the walk stays at one address, so a chain never leaves the thread for a clone text
 * .note = with no `out` copy on the walk, the answered text itself is returned, and the reply gate
 *         speaks for it as before
 * .note = the walk is bounded by the count of entries, so a cycle of `re` links can not loop
 */
export const asPhoneReplyRoot = (input: {
  re: PhoneMailboxEntry;
  entries: PhoneMailboxEntry[];
  address: string;
}): PhoneMailboxEntry => {
  const byUuid = Object.fromEntries(
    input.entries.map((entry) => [entry.record.uuid, entry]),
  );
  const root = getOneOutOfChain({
    entry: input.re,
    byUuid,
    address: input.address,
    stepsLeft: input.entries.length,
  });
  return root ?? input.re;
};

/**
 * .what = whether a text was sent to, or came from, this address
 */
const isPhoneTextAtAddress = (input: {
  entry: PhoneMailboxEntry;
  address: string;
}): boolean =>
  input.entry.record.to === input.address ||
  input.entry.record.from === input.address;

/**
 * .what = the earliest `out` copy on the walk back from this text, or null if the walk meets none
 */
const getOneOutOfChain = (input: {
  entry: PhoneMailboxEntry;
  byUuid: Record<string, PhoneMailboxEntry>;
  address: string;
  stepsLeft: number;
}): PhoneMailboxEntry | null => {
  const self = input.entry.record.way === 'out' ? input.entry : null;
  const parent = input.entry.record.re
    ? (input.byUuid[input.entry.record.re] ?? null)
    : null;
  const isParentInThread =
    parent !== null &&
    input.stepsLeft > 0 &&
    isPhoneTextAtAddress({ entry: parent, address: input.address });
  if (!parent || !isParentInThread) return self;
  const earlier = getOneOutOfChain({
    entry: parent,
    byUuid: input.byUuid,
    address: input.address,
    stepsLeft: input.stepsLeft - 1,
  });
  return earlier ?? self;
};
