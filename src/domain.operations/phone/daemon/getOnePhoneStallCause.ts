import { MalfunctionError } from 'helpful-errors';

import type { PhoneStallCause } from '@src/domain.objects/phone/PhoneStallCause';

import { isPhoneCloneNamed } from '../peer/isPhoneCloneNamed';
import { asPhoneStallCause } from './asPhoneStallCause';
import type { PhoneDaemonContext } from './PhoneDaemonContext';

/**
 * .what = reads the likely cause of a stall: when the seat's host spawned, against when its
 *         tree's rhachet was installed; null for a withheld kind the host's age can not explain
 * .why = only a box that reads as typed text is judged by the host's screen classifier, so only
 *        that kind names a host suspect. a read that faults names the cause unread, never a
 *        guess, and never halts the tick
 *
 * .note = a fault of either read (the roster, the install) reads as unread, and its message goes
 *         to the daemon log, so the operator sees why while the reason stays short, and the stall
 *         still names its bound, check, and cure. any error but a MalfunctionError is a defect: it
 *         is rethrown to the tick, whose fault path logs it and keeps the withheld clock and any
 *         stall mark, so even a defect here never resets the bound
 * .note = a tick memoizes its roster and its delivery lookup reads it first, so a roster read that
 *         fails there faults the lookup before any say; this guard keeps a later read safe all
 *         the same
 */
export const getOnePhoneStallCause = async (
  input: { withheld: string; treeDir: string; clone: string },
  context: PhoneDaemonContext,
): Promise<PhoneStallCause | null> => {
  // a modal or an unrecognized screen reads the same on every build: no host suspect
  if (input.withheld !== 'input-region-dirty') return null;

  // the roster names when the seat's host spawned
  const roster = await asReadOrFault(
    context.sdkClone.getAllClones({ treeDir: input.treeDir }),
  );
  if (roster.fault) {
    context.log(`stall cause unread: ${roster.fault.message}`);
    return { kind: 'unread', why: 'rhachet clone list failed' };
  }

  // the install names when the tree's rhachet landed
  const install = await asReadOrFault(
    context.sdkClone.getOneInstall({ treeDir: input.treeDir }),
  );
  if (install.fault) {
    context.log(`stall cause unread: ${install.fault.message}`);
    return {
      kind: 'unread',
      why: "the seat tree's rhachet install read failed",
    };
  }

  // compare the two
  const seat = roster.value.find((clone) =>
    isPhoneCloneNamed({ clone, name: input.clone }),
  );
  return asPhoneStallCause({
    spawnedAt: seat?.spawnedAt ?? null,
    install: install.value,
  });
};

/**
 * .what = a read's value, or the MalfunctionError it faulted with; any other error is rethrown
 * .why = the cause read must tell a fault of the world (unread) from a defect (halt loud)
 */
const asReadOrFault = <T>(
  read: Promise<T>,
): Promise<
  { value: T; fault: null } | { value: null; fault: MalfunctionError }
> =>
  read.then(
    (value) => ({ value, fault: null }),
    (error: unknown) => {
      if (!(error instanceof MalfunctionError)) throw error;
      return { value: null, fault: error };
    },
  );
