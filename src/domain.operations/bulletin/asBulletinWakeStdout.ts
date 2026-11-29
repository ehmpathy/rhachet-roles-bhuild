/**
 * .what = the lines the wake prints after a post: one `woke:` line, then one stderr line per fault
 * .why = `bulletin set` echoes the stdout line into its own tree, and a human reads each fault
 *        line to know which seat sees the post only at its next prompt
 *
 * .note = the count is of wakes queued, and the line says so: whether a seat is idle is known only
 *         when the daemon says the wake, so the line names both outcomes a queued wake can have.
 *         with no seat reached, it names where the post is read instead
 * .note = with no wake queued and a fault, the cause is the fault, so the line points at the fault
 *         lines rather than claim no live seat was reached
 */
export const asBulletinWakeStdout = (input: {
  woken: string[];
  faults: string[];
}): { stdout: string; stderr: string[] } => ({
  stdout: asWokeLine(input),
  stderr: input.faults.flatMap((fault) => [
    `💥 MalfunctionError: posted, but could not wake ${fault}. it sees the post at its next prompt`,
  ]),
});

/**
 * .what = the one `woke:` line, by the count of wakes queued and whether a fault cut it short
 */
const asWokeLine = (input: { woken: string[]; faults: string[] }): string => {
  if (input.woken.length > 0)
    return `woke: ${input.woken.length} seat${input.woken.length === 1 ? '' : 's'} queued (a parked seat reads it at once; a busy one at its next prompt)`;
  if (input.faults.length > 0)
    return 'woke: 0 seats queued (a fault kept the wake from its seats; see the lines below)';
  return 'woke: 0 seats queued (no live seat is reached; each reads the post at its next start)';
};
