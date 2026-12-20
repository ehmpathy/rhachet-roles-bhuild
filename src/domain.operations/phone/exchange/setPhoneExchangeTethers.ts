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
  const listed = await context.sdkGroveList
    .getAll({ forestDir: context.forestDir })
    .catch((error: unknown) => {
      context.log(
        `forest not read, tethers kept as they are: ${String(error)}; check it: rhx git.grove.list`,
      );
      return undefined;
    });
  if (listed === undefined) return { opened: [], closed: [] };
  if (listed === null) {
    context.log(
      `forest not read, tethers kept as they are: no forest registry at ${context.forestDir}; check it: rhx git.grove.list`,
    );
    return { opened: [], closed: [] };
  }

  // a record the list can not read gets no tether, and is named
  for (const grove of listed.unreadable)
    context.log(
      `${grove}: forest record unreadable, so no tether; re-register it, then: rhx phone.daemon set`,
    );

  // this laptop never tethers to itself
  const groves = listed.groves.filter((grove) => grove !== context.groveSelf);

  // open a tether to each grove that has none
  const opened = groves.filter((grove) => !input.tethers[grove]);
  for (const grove of opened) {
    const control = { isStopped: false };
    input.tethers[grove] = {
      control,
      run: runPhoneTether({ grove, control, spans: input.spans }, context),
    };
  }

  // close the tether of each grove the forest no longer names
  const closed = Object.keys(input.tethers).filter(
    (grove) => !groves.includes(grove),
  );
  for (const grove of closed) {
    const tether = input.tethers[grove];
    if (!tether) continue;
    tether.control.isStopped = true;
    await tether.run;
    delete input.tethers[grove];
  }

  context.log(
    `reconcile: ${Object.keys(input.tethers).length} tethers; opened ${opened.length}, closed ${closed.length}`,
  );
  return { opened, closed };
};
