import { ConstraintError } from 'helpful-errors';

import { PHONE_EXCHANGE_SPANS } from '@src/domain.operations/phone/exchange/PHONE_EXCHANGE_SPANS';
import type { PhoneTetherSpans } from '@src/domain.operations/phone/exchange/runPhoneTether';

/**
 * .what = the exchange's tether spans, with the heartbeat taken from PHONE_EXCHANGE_HEARTBEAT_MS
 *         when it is set
 * .why = a half-open tether is closed after three silent beats; at the 30s default that is 90s, so
 *        a proof of it, or a laptop on a link that drops quietly, may want a shorter beat
 * .note = the beat goes down to the grove reader with each dial, so one value governs both sides;
 *         the sender's quiet bound stays on the default, since the sender's grove can not read it
 * .note = a value that is not a whole number of ms above zero is refused, the var named
 */
export const asPhoneExchangeSpansOfEnv = (input: {
  env: NodeJS.ProcessEnv;
}): PhoneTetherSpans => {
  const raw = input.env.PHONE_EXCHANGE_HEARTBEAT_MS;
  if (raw === undefined || raw === '') return PHONE_EXCHANGE_SPANS;
  const heartbeatMs = Number(raw);
  if (
    !/^\d+$/.test(raw) ||
    !Number.isSafeInteger(heartbeatMs) ||
    heartbeatMs < 1
  )
    throw new ConstraintError(
      'PHONE_EXCHANGE_HEARTBEAT_MS must be a whole number of ms above zero',
      {
        given: raw,
        hint: 'unset it for the 30000ms default, or set it as PHONE_EXCHANGE_HEARTBEAT_MS=5000',
      },
    );
  return { ...PHONE_EXCHANGE_SPANS, heartbeatMs };
};
