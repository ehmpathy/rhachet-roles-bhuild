/**
 * .what = the tether words a grove's last line may open with, as `asPhoneExchangeLogLine` writes them
 * .why = only a tether line says how the tether stands; a text line on a grove says naught of it
 */
const TETHER_WORDS = [
  'tether open',
  'tether lost',
  'tether quiet',
  'tether closed',
  'no answer',
  'answered, but its reader did not start',
];

/**
 * .what = the pid prefix the exchange stamps on each line it logs
 */
const PATTERN_PID_PREFIX = /^\[\d+\] /;

/**
 * .what = for each grove, the last tether line the current exchange logged for it, or null
 * .why = a director must see each grove's tether as it stands, not only that the exchange is LIVE:
 *        a forest that lacks a crew's grove, or a grove that never answered, reads healthy otherwise
 * .note = only the lines since the last `exchange up` count, so a prior exchange's tether can not
 *         read as one the current exchange keeps open
 */
export const asPhoneTetherLinesOfLog = (input: {
  logText: string;
  groves: string[];
}): { grove: string; line: string | null }[] => {
  const lines = Array.from(input.logText.split('\n'), (line) =>
    line.replace(PATTERN_PID_PREFIX, ''),
  );
  const indexUp = lines.reduce(
    (found, line, index) => (line.startsWith('exchange up') ? index : found),
    -1,
  );
  const linesOfLife = lines.slice(indexUp + 1);
  return Array.from(input.groves, (grove) => ({
    grove,
    line:
      linesOfLife
        .filter((line) => isTetherLineOf({ line, grove }))
        .pop()
        ?.slice(`${grove}: `.length) ?? null,
  }));
};

/**
 * .what = whether a log line is a tether line of one grove
 */
const isTetherLineOf = (input: { line: string; grove: string }): boolean => {
  const prefix = `${input.grove}: `;
  if (!input.line.startsWith(prefix)) return false;
  const rest = input.line.slice(prefix.length);
  return TETHER_WORDS.some((words) => rest.startsWith(words));
};
