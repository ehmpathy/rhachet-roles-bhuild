import { getError, given, then, when } from 'test-fns';

import { assertPhoneSendsUnderCap } from './assertPhoneSendsUnderCap';
import { PHONE_ADAPTER_SENDS_CAP } from './PHONE_ADAPTER_SENDS_CAP';

describe('assertPhoneSendsUnderCap', () => {
  const nowMs = 100_000;
  const genSends = (count: number) =>
    Array.from({ length: count }, () => ({ atMs: nowMs - 30_000 }));

  given('[case1] a seat under the cap', () => {
    when('[t0] the cap is checked', () => {
      then('no refusal is thrown', () => {
        expect(() =>
          assertPhoneSendsUnderCap({
            sends: genSends(PHONE_ADAPTER_SENDS_CAP.count - 1),
            nowMs,
          }),
        ).not.toThrow();
      });
    });
  });

  given('[case2] a seat at the cap', () => {
    when('[t0] the cap is checked', () => {
      then('the refusal names the count and the wait', async () => {
        const error = await getError(async () =>
          assertPhoneSendsUnderCap({
            sends: genSends(PHONE_ADAPTER_SENDS_CAP.count),
            nowMs,
          }),
        );
        expect(error.message).toContain(
          'sent 300 of 300 texts to outside apps this minute',
        );
        expect(error.message).toContain('the next one may go in 30 s');
      });
    });
  });
});
