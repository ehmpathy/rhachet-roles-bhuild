import { ConstraintError } from 'helpful-errors';
import { getError, given, then, when } from 'test-fns';

import { PHONE_EXCHANGE_SPANS } from '@src/domain.operations/phone/exchange/PHONE_EXCHANGE_SPANS';

import { asPhoneExchangeSpansOfEnv } from './asPhoneExchangeSpansOfEnv';

describe('asPhoneExchangeSpansOfEnv', () => {
  given('[case1] no PHONE_EXCHANGE_HEARTBEAT_MS, or an empty one', () => {
    when('[t0] the spans are read', () => {
      then('they are the defaults', () => {
        expect(asPhoneExchangeSpansOfEnv({ env: {} })).toEqual(
          PHONE_EXCHANGE_SPANS,
        );
        expect(
          asPhoneExchangeSpansOfEnv({
            env: { PHONE_EXCHANGE_HEARTBEAT_MS: '' },
          }),
        ).toEqual(PHONE_EXCHANGE_SPANS);
      });
    });
  });

  given('[case2] a whole PHONE_EXCHANGE_HEARTBEAT_MS', () => {
    when('[t0] the spans are read', () => {
      then('the heartbeat is that value, and the rest stay', () => {
        expect(
          asPhoneExchangeSpansOfEnv({
            env: { PHONE_EXCHANGE_HEARTBEAT_MS: '1000' },
          }),
        ).toEqual({ ...PHONE_EXCHANGE_SPANS, heartbeatMs: 1000 });
      });
    });
  });

  given('[case3] a PHONE_EXCHANGE_HEARTBEAT_MS that is no whole ms', () => {
    when('[t0] the spans are read', () => {
      then('each is refused, the var named', async () => {
        for (const raw of ['0', '-5', '1.5', 'soon', '1e3']) {
          const error = await getError(async () =>
            asPhoneExchangeSpansOfEnv({
              env: { PHONE_EXCHANGE_HEARTBEAT_MS: raw },
            }),
          );
          expect(error).toBeInstanceOf(ConstraintError);
          expect(error.message).toContain('PHONE_EXCHANGE_HEARTBEAT_MS');
        }
      });
    });
  });
});
