import { asRadioNestedLines } from '../asRadioNestedLines';

/**
 * .what = the last fix of a miss where as-human may send: the gh login, on purpose
 */
export const FIX_FINAL_AS_HUMAN =
  'send as yourself, on purpose: --auth as-human';

/**
 * .what = the last fix of a miss on a box whose git email is ehmpath, where as-human refuses
 */
export const FIX_FINAL_AS_AMBIENT =
  'send under the gh login, on purpose: --auth as-ambient';

/**
 * .what = the message for an as-ehmpath send that found no ehmpath token
 * .why = a miss must name each spot it checked, what each held, and the fix, so a caller
 *        knows why the robot could not send and what to do now
 *
 * .note = the last fix is a choice made on purpose, never the robot's fallback: `--auth
 *         as-human` where that value may send, `--auth as-ambient` on an ehmpath box
 *
 * .note = auth null means the send named no --auth (the ehmpath-first default), so the header
 *         names the default rather than a value the caller never typed; the default also tries
 *         as-human, so its header says no token at all, not only no ehmpath token
 *
 * .note = fixFinal null where no value sent on purpose would pay (the spot fixes stand alone)
 */
export const getEhmpathAuthMissMessage = (input: {
  auth: string | null;
  misses: { row: string; fix: string | null }[];
  fixFinal: string | null;
}): string => {
  const fixesOfSpots = input.misses.flatMap((miss) =>
    miss.fix ? [miss.fix] : [],
  );
  const fixFinal = input.fixFinal
    ? [fixesOfSpots.length ? `or ${input.fixFinal}` : input.fixFinal]
    : [];
  const headline = input.auth
    ? `--auth ${input.auth} found no ehmpath token`
    : 'the default auth (no --auth) found no token';
  return [
    headline,
    '',
    asRadioNestedLines({
      head: 'checked',
      lines: input.misses.map((miss) => miss.row),
    }),
    '',
    asRadioNestedLines({
      head: 'fix',
      lines: [...fixesOfSpots, ...fixFinal],
    }),
  ].join('\n');
};
