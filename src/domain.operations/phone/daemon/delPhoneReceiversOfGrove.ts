import type {
  PhoneReceiverOne,
  PhoneReceiversLive,
} from './genPhoneReceiversLive';
import { isPhoneReceiverLive } from './isPhoneReceiverLive';

/**
 * .what = stops every live receiver, as the daemon exits
 * .why = a receiver is a live socket; a daemon that ends must not leave one open behind it
 *
 * .note = deliberate mutation: it empties the run loop's own receivers, so a second call stops none
 */
export const delPhoneReceiversOfGrove = async (input: {
  live: PhoneReceiversLive;
}): Promise<void> => {
  const lives = Object.values(input.live.byKey);
  for (const key of Object.keys(input.live.byKey)) delete input.live.byKey[key];
  const livesOpen = lives.filter((live): live is PhoneReceiverOne =>
    isPhoneReceiverLive({ live }),
  );

  await Promise.all(livesOpen.map((live) => live.stop()));
};
