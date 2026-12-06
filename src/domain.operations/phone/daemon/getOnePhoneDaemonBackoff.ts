import type { IsoDuration } from 'iso-time';

/**
 * .what = the rest a tree or a receiver takes after N faults in sequence: 3 s, doubled per fault,
 *         capped at 5 min; no rest after none
 * .why = one tree whose inbox throws, or one receiver that keeps on its fall, must not burn the
 *        grove daemon's tick on itself, nor be given up on; a clean pass resets the count to zero
 * .note = faults=1 → 3 s · 2 → 6 s · 3 → 12 s · … · 8 and past → 5 min
 */
export const getOnePhoneDaemonBackoff = (input: {
  faults: number;
}): IsoDuration => {
  if (input.faults <= 0) return { milliseconds: 0 };
  const milliseconds = Math.min(
    BACKOFF_FIRST_MS * 2 ** (input.faults - 1),
    BACKOFF_CAP_MS,
  );
  return { milliseconds };
};

const BACKOFF_FIRST_MS = 3_000;
const BACKOFF_CAP_MS = 5 * 60_000;
