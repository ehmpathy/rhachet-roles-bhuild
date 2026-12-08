/**
 * .what = did this write first mark the text stalled
 * .why = the sender is told once, on the edge from unmarked to stalled; a later tick, or a daemon
 *        restart, reads the mark already there, and tells naught
 * .note = a seat that flaps (withheld, dead, withheld) clears the mark on the dead tick and sets it
 *         again on the next, so the sender is told once per edge, twice per flap; the clock is kept,
 *         so each notice still names a real stall past the bound (case14)
 */
export const isPhoneTextStallNewlyMarked = (input: {
  before: { stalled: boolean };
  after: { stalled: boolean };
}): boolean => input.after.stalled && !input.before.stalled;
