import { MalfunctionError } from 'helpful-errors';
import type { IsoDuration, IsoTimeStamp } from 'iso-time';
import { basename } from 'path';

import { getRhachetRosterTimeout } from '@src/access/sdks/sdkRhachetClone';
import { PhoneAddress } from '@src/domain.objects/phone/PhoneAddress';
import { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';
import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';

import { asPhoneErrorHeadline } from '../error/asPhoneErrorHeadline';
import type { PhoneContext } from '../PhoneContext';

/**
 * .what = why a stop could not name its seat
 * .note = each why past `no-serial` carries the serial, so the seat is told which clone it is
 *         even when the roster could not say which seat that clone sits in
 */
export type PhoneSelfUnnamedWhy =
  | { kind: 'no-serial' }
  | { kind: 'roster-slow'; serial: string; timeout: IsoDuration }
  | { kind: 'roster-failed'; serial: string; line: string }
  | { kind: 'absent'; serial: string };

/**
 * .what = the seat a stop runs as, or why it has none
 * .note = `slugless` is a seat keyed by its serial: its own mailbox is read, yet a text sent to
 *         its slug waits elsewhere, so the stop also looks past it
 */
export type PhoneSelfAtStop =
  | { kind: 'named'; self: PhoneSelf; roster: PhoneTreeClone[] }
  | {
      kind: 'slugless';
      self: PhoneSelf;
      roster: PhoneTreeClone[];
      spawnedAt: IsoTimeStamp | null;
    }
  | {
      kind: 'unnamed';
      why: PhoneSelfUnnamedWhy;
      roster: PhoneTreeClone[] | null;
    };

/**
 * .what = finds the seat a stop runs as, and names why when it can not
 * .why = `getOnePhoneSelf` refuses on any gap, which a verb a clone calls by hand should; a stop
 *        hook must instead say what it could not do, so every gap is a value here, never a throw
 *
 * .note = a roster read that fails, or outlasts its deadline, is a gap; any other fault throws
 * .note = a slow read names the deadline the read itself ran, from its fault
 */
export const getOnePhoneSelfAtStop = async (
  input: { serial: string | null; treeDir: string },
  context: {
    groveSelf: PhoneContext['groveSelf'];
    sdkClone: Pick<PhoneContext['sdkClone'], 'getAllClones'>;
  },
): Promise<PhoneSelfAtStop> => {
  // a shell with no serial names no seat; its roster is not read
  if (!input.serial)
    return { kind: 'unnamed', why: { kind: 'no-serial' }, roster: null };

  // read the roster; a slow or failed read is a gap the stop names
  const read = await context.sdkClone
    .getAllClones({ treeDir: input.treeDir })
    .catch((error: unknown) => {
      if (!(error instanceof MalfunctionError)) throw error;
      return error;
    });
  if (read instanceof MalfunctionError) {
    const timeout = getRhachetRosterTimeout(read);
    return {
      kind: 'unnamed',
      why: timeout
        ? { kind: 'roster-slow', serial: input.serial, timeout }
        : {
            kind: 'roster-failed',
            serial: input.serial,
            line: asPhoneRosterFaultLine({ error: read }),
          },
      roster: null,
    };
  }

  // find this clone on it
  const found = read.find((clone) => clone.serial === input.serial);
  if (!found)
    return {
      kind: 'unnamed',
      why: { kind: 'absent', serial: input.serial },
      roster: read,
    };
  const self = new PhoneSelf({
    serial: found.serial,
    treeDir: input.treeDir,
    address: new PhoneAddress({
      grove: context.groveSelf,
      tree: basename(input.treeDir),
      clone: found.slug ?? found.serial,
    }),
  });
  if (found.slug) return { kind: 'named', self, roster: read };
  return { kind: 'slugless', self, roster: read, spawnedAt: found.spawnedAt };
};

/**
 * .what = one plain line that names a failed roster read: its message, its exit code, and its
 *         first stderr line — `rhachet clone list failed (exit 1: <first stderr line>)`
 * .why = the `why:` line a seat reads must name the cause in one line, sans class and metadata
 */
const asPhoneRosterFaultLine = (input: { error: MalfunctionError }): string => {
  const { stderr, exitCode } = input.error.metadata ?? {};
  const first =
    typeof stderr === 'string'
      ? (stderr.split('\n').find((line) => line.trim()) ?? '').trim()
      : '';
  const exit = typeof exitCode === 'number' ? `exit ${exitCode}` : '';
  const headline = asPhoneErrorHeadline({ error: input.error });
  const detail = [exit, first].filter((part) => part).join(': ');
  return detail ? `${headline} (${detail})` : headline;
};
