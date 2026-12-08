import type { PhoneSelfAtStop } from '../self/getOnePhoneSelfAtStop';

/**
 * .what = the seats whose queued texts a stop could not tell, from all seats that have any
 * .why = a named seat tells its own texts, and other seats' texts are theirs: it names none. a
 *        seat the stop could not name names what waits: every seat when the roster is unknown,
 *        else only the seats no live clone owns, since a live clone's stop tells its own
 * .note = a slugless seat's own mailbox (keyed by its serial) was told; it is left out
 */
export const asPhoneSeatsUnsaidAtStop = <
  TSeat extends { clone: string },
>(input: {
  seats: TSeat[];
  seat: PhoneSelfAtStop;
}): TSeat[] => {
  const { seat } = input;
  if (seat.kind === 'named') return [];
  if (!seat.roster) return input.seats;
  const keyOwn = seat.kind === 'slugless' ? seat.self.address.clone : null;
  const owned = new Set(
    seat.roster
      .filter((clone) => clone.reachState !== 'DEAD')
      .flatMap((clone) => [clone.slug ?? clone.serial, clone.serial]),
  );
  return input.seats.filter(
    (one) => one.clone !== keyOwn && !owned.has(one.clone),
  );
};
