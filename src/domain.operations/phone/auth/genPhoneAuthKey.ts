import { ConstraintError } from 'helpful-errors';

import { asErrorCode } from '@src/infra/errors/asErrorCode';

import type { PhoneContext } from '../PhoneContext';
import { genPhoneRefusal } from '../render/genPhoneRefusal';
import { asKeyrackUnlockCause } from './asKeyrackUnlockCause';
import { getAllPhoneKeyAddresses } from './getAllPhoneKeyAddresses';
import { PHONE_KEYRACK } from './PHONE_KEYRACK';

/**
 * .what = the value of one phone key at one reach, from the keyrack; null when it is absent
 * .why = a key sits at its reach on a vault that can address one, or under a scoped name on one
 *        that cannot (F24); the read tries each place, and a locked vault is unlocked once
 *
 * .name = gen (not get): on the locked path it unlocks the vault, an idempotent write
 *
 * .note = the secret is returned to the one caller that sends with it, and never logged
 * .note = an unlock that works says one line on the log, so the human sees why the send paused
 */
export const genPhoneAuthKey = async (
  input: { key: string; reach: string },
  context: Pick<PhoneContext, 'keyrackGet' | 'shx'> & {
    log?: (line: string) => void;
  },
): Promise<{ secret: string; vault: string } | null> => {
  for (const address of getAllPhoneKeyAddresses(input)) {
    const found = await genPhoneAuthKeyAt({ address }, context);
    if (found) return found;
  }
  return null;
};

/**
 * .what = the value of one key at one exact place, or null when that place has none
 * .why = each place is read the same way (granted, absent, locked, blocked), so the caller walks
 *        the places in order and stops at the first that has the key
 */
const genPhoneAuthKeyAt = async (
  input: { address: { key: string; reach: string | null } },
  context: Pick<PhoneContext, 'keyrackGet' | 'shx'> & {
    log?: (line: string) => void;
  },
): Promise<{ secret: string; vault: string } | null> => {
  const get = () =>
    context.keyrackGet({
      for: { key: input.address.key },
      env: PHONE_KEYRACK.env,
      org: PHONE_KEYRACK.org,
      owner: PHONE_KEYRACK.owner,
      ...(input.address.reach ? { reach: input.address.reach } : {}),
    });

  // granted or absent decide at once
  const first = await get();
  if (first.attempt.status === 'granted')
    return {
      secret: first.attempt.grant.key.secret,
      vault: String(first.attempt.grant.source.vault),
    };
  if (first.attempt.status === 'absent') return null;

  // locked: unlock once, then read again
  if (first.attempt.status === 'locked') {
    const command = asUnlockCommand(input.address);
    await context.shx(command).catch((error: unknown) => {
      // a system fault (the rhx binary absent, a permission denial) carries an errno code: a
      // rerun of the unlock would fail the same way, so it is thrown whole, never as a refusal
      if (asErrorCode({ error }) !== null) throw error;
      throw genKeyrackLockedRefusal({
        command,
        cause: asKeyrackUnlockCause({
          fault: error instanceof Error ? error.message : String(error),
        }),
      });
    });
    const second = await get();
    if (second.attempt.status === 'granted') {
      context.log?.('🔓 unlocked keyrack');
      return {
        secret: second.attempt.grant.key.secret,
        vault: String(second.attempt.grant.source.vault),
      };
    }
    throw genKeyrackLockedRefusal({
      command,
      cause: `the unlock exited 0, yet the key reads ${second.attempt.status}`,
    });
  }

  // blocked: the keyrack refused it for a reason the human must clear
  throw new ConstraintError(
    `the keyrack refused ${input.address.key}: ${first.attempt.status}`,
    {
      key: input.address.key,
      hint: 'run: rhx keyrack status --owner ehmpath',
    },
  );
};

/**
 * .what = the keyrack unlock of one key at its reach, as a command line
 * .why = the same line runs the unlock and is named in the refusal, so the human reruns exactly it
 */
const asUnlockCommand = (input: {
  key: string;
  reach: string | null;
}): string =>
  [
    'rhx keyrack unlock',
    `--owner ${PHONE_KEYRACK.owner}`,
    `--env ${PHONE_KEYRACK.env}`,
    `--org ${PHONE_KEYRACK.org}`,
    `--key ${input.key}`,
    ...(input.reach ? [`--reach ${input.reach}`] : []),
  ].join(' ');

/**
 * .what = the refusal for a key the unlock could not grant, with what the unlock said
 * .why = the headline names only what was seen (a locked read, an unlock that did not grant); the
 *        cause says why, so a fault that is no lock is not steered to a rerun of the unlock
 * .note = the cause is keyrack's own words about the unlock; keyrack never prints a secret
 */
const genKeyrackLockedRefusal = (input: { command: string; cause: string }) =>
  genPhoneRefusal({
    vibe: 'bummer, the keyrack stayed shut',
    headline:
      'the keyrack read the key as locked, and the unlock did not grant it',
    nodes: [
      { text: `unlock fault: ${input.cause}` },
      { text: `fix: a human runs: ${input.command}` },
    ],
  });
