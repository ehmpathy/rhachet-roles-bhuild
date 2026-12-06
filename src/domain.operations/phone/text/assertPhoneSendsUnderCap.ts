import { genPhoneRefusal } from '../render/genPhoneRefusal';
import { asPhoneSecondsUntilFree } from './asPhoneSecondsUntilFree';
import { PHONE_ADAPTER_SENDS_CAP } from './PHONE_ADAPTER_SENDS_CAP';

/**
 * .what = throws the refusal of a seat that already sent its cap of adapter texts in the window
 * .why = a seat in a loop is stopped before it floods a human; the refusal names the wait
 */
export const assertPhoneSendsUnderCap = (input: {
  sends: { atMs: number }[];
  nowMs: number;
}): void => {
  if (input.sends.length < PHONE_ADAPTER_SENDS_CAP.count) return;
  throw genPhoneRefusal({
    vibe: 'whoa, slow the current',
    headline: `this seat sent ${input.sends.length} of ${PHONE_ADAPTER_SENDS_CAP.count} texts to outside apps this minute`,
    nodes: [
      {
        text: `the next one may go in ${asPhoneSecondsUntilFree(input)} s`,
      },
      { text: 'a seat in a loop? stop it; else wait' },
    ],
  });
};
