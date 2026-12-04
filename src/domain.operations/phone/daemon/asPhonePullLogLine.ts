/**
 * .what = the one log line of a pull that had entries: how many were taken, and how many were left
 * .why = a reader of the daemon log learns what each pull did; an empty pull owes no line
 */
export const asPhonePullLogLine = (input: {
  grove: string;
  offered: number;
  taken: number;
}): string => {
  const left = input.offered - input.taken;
  const tail = left > 0 ? `, ${left} unreadable left in place` : '';
  return `pull from ${input.grove}: ${input.taken} taken${tail}`;
};
