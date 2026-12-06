import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { z } from 'zod';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import type { PhoneInboundText } from '@src/domain.objects/phone/PhoneInboundText';

import type { PhoneContext } from '../PhoneContext';
import { asPhoneErrorHeadline } from '../render/asPhoneErrorHeadline';
import { setPhoneTextFromInbound } from './setPhoneTextFromInbound';

/**
 * .what = the answer the seat's own grove gives to a relayed inbound text
 * .note = NO_TREE and TWO_TREES come from the grove connection itself, before the inbox runs: the
 *         tree the thread names is gone from that grove, or two dirs answer to it. each is as
 *         final as a reply no seat admits, so each settles unrouted, never a resend loop
 */
const schemaOfRelayAnswer = z.union([
  z.object({ outcome: z.literal('ROUTED'), seat: z.string() }),
  z.object({ outcome: z.enum(['UNROUTED', 'NO_TREE', 'TWO_TREES']) }),
]);

/**
 * .what = routes one inbound text: into a seat on this grove, or relayed to the grove of the seat
 *         its thread names
 * .why = slack spreads one app's events across every socket the app keeps open, so a reply may land
 *        on any grove. the thread's first post names its seat in full, so the grove that hears the
 *        reply passes it on, the way one cell tower hands a call to the next
 *        (define.phone-reply-relay)
 *
 * .note = a text whose home is this grove, or names none, routes here, as it always did
 * .note = a relayed text is routed by the seat's own grove, through the same `setPhoneTextFromInbound`:
 *         that grove finds the `out` copy by the thread and admits the writer [i007]. the home is
 *         a hint of where to look, never a grant
 * .note = a relay the grove connection faults on throws: the receiver leaves the envelope unacked,
 *         rests, and slack sends the reply again, to whichever socket is open. no queue of its own:
 *         a dead tailnet stops every cross-grove act, and is the fault to fix
 * .note = no loop: the seat's grove names itself as the home, so it routes there, never relays back
 */
export const setPhoneTextFromInboundOrRelay = async (
  input: { treeDirs: string[]; text: PhoneInboundText },
  context: Pick<
    PhoneContext,
    'adapters' | 'keyrackGet' | 'shx' | 'groveSelf' | 'sdkGrove'
  > & { log: (line: string) => void },
): Promise<
  | {
      outcome: 'ROUTED';
      treeDir: string;
      clone: string;
      entry: PhoneMailboxEntry;
    }
  | { outcome: 'RELAYED'; grove: string; seat: string }
  | { outcome: 'UNROUTED' }
> => {
  // a home on this grove, or none: route here
  const { home } = input.text;
  if (!home || home.grove === context.groveSelf)
    return setPhoneTextFromInbound(input, context);

  // a home on another grove: relay it there, over the grove connection
  const raw = await context.sdkGrove
    .call({
      grove: home.grove,
      tree: home.tree,
      verb: 'put',
      payload: { kind: 'inbound', grove: home.grove, text: input.text },
    })
    .catch((error: unknown) => {
      // only the grove connection's own faults are named here; all else halts as it came
      if (
        !(error instanceof MalfunctionError) &&
        !(error instanceof ConstraintError)
      )
        throw error;
      context.log(
        `inbound relay failed: adapter=${input.text.adapter} exid=${input.text.exid} → grove=${home.grove} tree=${home.tree}; ${asPhoneErrorHeadline({ error })}`,
      );
      throw new MalfunctionError('the inbound relay to its grove failed', {
        grove: home.grove,
        tree: home.tree,
        exid: input.text.exid,
        fault: asPhoneErrorHeadline({ error }),
        hint: `slack sends the reply again; check this grove reaches ${home.grove} over the tailnet`,
      });
    });
  const answer = schemaOfRelayAnswer.safeParse(raw);
  if (!answer.success)
    throw new MalfunctionError(
      'the grove answered a relay with an unknown shape',
      {
        grove: home.grove,
        exid: input.text.exid,
      },
    );
  if (answer.data.outcome !== 'ROUTED') {
    context.log(
      `inbound relayed, unrouted there (${answer.data.outcome}): adapter=${input.text.adapter} exid=${input.text.exid} → grove=${home.grove} tree=${home.tree}`,
    );
    return { outcome: 'UNROUTED' };
  }
  context.log(
    `inbound relayed: adapter=${input.text.adapter} exid=${input.text.exid} → grove=${home.grove} tree=${home.tree}`,
  );
  return { outcome: 'RELAYED', grove: home.grove, seat: answer.data.seat };
};
