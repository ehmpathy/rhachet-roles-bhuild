import { asPhoneErrorHeadline } from '../render/asPhoneErrorHeadline';
import { asPhoneExchangeLogLine } from './asPhoneExchangeLogLine';
import { delAllPhoneExchangeTethers } from './delAllPhoneExchangeTethers';
import { getAllPhoneGrovesToTether } from './getAllPhoneGrovesToTether';
import type { PhoneExchangeContext } from './PhoneExchangeContext';
import { type PhoneTetherSpans, runPhoneTether } from './runPhoneTether';

/**
 * .what = the tethers an exchange keeps open, by grove: each its stop control and its loop
 */
export type PhoneExchangeTethers = Record<
  string,
  { control: { isStopped: boolean }; run: Promise<void> }
>;

/**
 * .what = the groves of one list that a second list does not name
 */
const getAllGrovesAbsentFrom = (input: {
  groves: string[];
  from: string[];
}): string[] => input.groves.filter((grove) => !input.from.includes(grove));

/**
 * .what = reconciles the open tethers to the groves in this laptop's forest: one per grove, none
 *         for a grove the forest no longer names (i012)
 * .why = the forest has one owner, the supervisor; a grove woken joins it and a grove pruned leaves
 *        it, and the exchange follows on its next reconcile, with no clock and no path watch
 * .note = idempotent: an open tether is reused, never doubled; a re-run with the same forest opens
 *         and closes naught
 * .note = a forest the list can not read leaves every tether as it is, and the fault is logged with
 *         its cure; the next reconcile tries again
 * .note = deliberate mutation: `tethers` is the exchange's one keep of its open tethers, and this is
 *         its one writer
 */
export const setPhoneExchangeTethers = async (
  input: { tethers: PhoneExchangeTethers; spans: PhoneTetherSpans },
  context: PhoneExchangeContext,
): Promise<{ opened: string[]; closed: string[] }> => {
  // read the forest; a fault, or a registry that vanished, keeps the tethers as they are (i013)
  const read = await context.sdkGroveList
    .getAll({ forestDir: context.forestDir })
    .then(
      (listed) =>
        listed
          ? { listed, cause: null }
          : {
              listed: null,
              cause: `no forest registry at ${context.forestDir}`,
            },
      (error: unknown) => ({
        listed: null,
        cause: asPhoneErrorHeadline({ error }),
      }),
    );
  if (read.listed === null) {
    context.log(
      asPhoneExchangeLogLine({ kind: 'forest.unread', cause: read.cause }),
    );
    return { opened: [], closed: [] };
  }

  // a record the list can not read gets no tether, and is named
  for (const grove of read.listed.unreadable)
    context.log(
      asPhoneExchangeLogLine({ kind: 'forest.record.unreadable', grove }),
    );

  // open a tether to each grove that has none
  const groves = getAllPhoneGrovesToTether({
    groves: read.listed.groves,
    groveSelf: context.groveSelf,
  });
  const opened = getAllGrovesAbsentFrom({
    groves,
    from: Object.keys(input.tethers),
  });
  for (const grove of opened) {
    const control = { isStopped: false };
    input.tethers[grove] = {
      control,
      run: runPhoneTether({ grove, control, spans: input.spans }, context),
    };
  }

  // close the tether of each grove the forest no longer names
  const closed = getAllGrovesAbsentFrom({
    groves: Object.keys(input.tethers),
    from: groves,
  });
  await delAllPhoneExchangeTethers({ tethers: input.tethers, groves: closed });

  context.log(
    asPhoneExchangeLogLine({
      kind: 'reconcile.done',
      tethers: Object.keys(input.tethers).length,
      opened: opened.length,
      closed: closed.length,
    }),
  );
  return { opened, closed };
};
