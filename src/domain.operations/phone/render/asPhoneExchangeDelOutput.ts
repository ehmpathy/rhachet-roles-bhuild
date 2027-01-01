import { asPhoneOutput } from './asPhoneOutput';

/**
 * .what = the `phone.daemon del --exchange` output: whether this laptop's exchange is gone yet
 * .why = the exchange is laptop-wide and outlives every tree, so its stop is its own verb; every
 *        outcome says where the texts wait and how to start it again
 */
export const asPhoneExchangeDelOutput = (input: {
  outcome: 'ABSENT' | 'STOPPED' | 'STOPPING';
}): string =>
  asPhoneOutput({
    vibe: VIBE_OF_DEL[input.outcome],
    root: 'phone.daemon del --exchange',
    nodes: [
      { text: STATUS_OF_DEL[input.outcome] },
      {
        text: 'each grove keeps its spool for this laptop until a tether takes it',
      },
      { text: 'to start it again: rhx phone.daemon set' },
    ],
  });

const VIBE_OF_DEL = {
  ABSENT: 'the exchange already rests',
  STOPPED: 'the exchange lets go of its lines',
  STOPPING: 'the exchange coils its lines',
} as const;

const STATUS_OF_DEL = {
  ABSENT: 'exchange: DOWN; none ran on this laptop',
  STOPPED: 'exchange: DOWN; every tether closed',
  STOPPING: 'exchange: STOPPING; it closes its tethers, then releases its lock',
} as const;
