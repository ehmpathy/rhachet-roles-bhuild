import { ConstraintError } from 'helpful-errors';

import type { PhoneContext } from '../PhoneContext';
import { asPhoneErrorHeadline } from '../render/asPhoneErrorHeadline';
import { asPhoneTreeLines } from '../render/asPhoneTreeLines';
import { genPhoneRefusal } from '../render/genPhoneRefusal';
import { asPhoneAuthGenCommand } from './asPhoneAuthGenCommand';
import { asPhoneAuthReach } from './asPhoneAuthReach';
import { asPhoneKeyrackSetCommand } from './asPhoneKeyrackSetCommand';
import { asPhoneKeyrackSetFailNodes } from './asPhoneKeyrackSetFailNodes';
import { asPhoneVaultChoice } from './asPhoneVaultChoice';
import { getAllPhoneAuthKeys } from './getAllPhoneAuthKeys';
import { PHONE_AUTH_VAULTS, type PhoneAuthVault } from './PHONE_AUTH_VAULTS';

/**
 * .what = the guided setup of one app root: the steps, each key typed at keyrack's hidden prompt
 *         onto the vault the human picked, then a call that proves the keys work
 * .why = only a human provisions a credential: the secret goes from the human's keyboard into the
 *        keyrack, and never passes through this process, a file, or a log
 *
 * .note = idempotent: a key already set is kept, and the proof runs again, so a rerun checks the
 *         setup. a key set wrong is set anew by the command the refusal names
 */
export const genPhoneAuth = async (
  input: { reach: string; vault: string | null },
  context: PhoneContext & { log?: (line: string) => void },
): Promise<{
  adapter: string;
  reach: string;
  keys: { key: string; label: string; vault: string; isNew: boolean }[];
  proof: string;
  warn: string | null;
}> => {
  const { adapter, reach } = asPhoneAuthReach({ raw: input.reach }, context);
  const log = context.log ?? (() => {});

  // only a human at a terminal provisions a key
  if (!context.isTty)
    throw genPhoneRefusal({
      vibe: 'bummer, only a human sets a key',
      headline: `phone.auth gen needs a human at the terminal, for its hidden prompt`,
      nodes: [
        {
          text: `a human runs, in a terminal: ${asPhoneAuthGenCommand({ reach, vault: null })}`,
        },
        {
          text: 'or sets each key direct, in the vault that fits this grove',
          children: [
            { vault: 'aws.params', where: 'on a grove in the camp' },
            { vault: 'os.secure', where: 'otherwise' },
          ].map((one) => ({
            text: one.where,
            children: adapter.auth.keys({ reach }).map((key) => ({
              text: asPhoneKeyrackSetCommand({
                key: key.key,
                reach: key.reach ?? reach,
                vault: one.vault,
              }),
            })),
          })),
        },
        {
          text: `then a human proves them at a terminal: ${asPhoneAuthGenCommand({ reach, vault: null })}`,
        },
      ],
    });

  // the human names the vault, by flag or at the ask; there is no default
  const { vault, picked } = await getOnePhoneAuthVault(
    { flag: input.vault },
    { ...context, log },
  );
  if (!vault)
    throw genPhoneRefusal({
      vibe: 'bummer, that vault is not on the list',
      headline:
        input.vault !== null
          ? `--vault ${input.vault} is not a vault the phone can use`
          : `"${picked}" is not a vault the phone can use`,
      nodes: [
        {
          text: 'pick one',
          children: PHONE_AUTH_VAULTS.map((one) => ({
            text: `${one.vault} — ${one.note}`,
          })),
        },
        {
          text: `e.g. ${asPhoneAuthGenCommand({ reach, vault: 'os.secure' })}`,
        },
      ],
    });

  // each key: kept when set, else typed at keyrack's hidden prompt
  const keysBefore = await getAllPhoneAuthKeys({ adapter, reach }, context);
  const commands = keysBefore.map((key) => ({
    key,
    command: asPhoneKeyrackSetCommand({
      key: key.key,
      reach: key.reach,
      vault,
    }),
  }));
  if (keysBefore.some((key) => key.vault === null)) {
    log(`🦫 set up ${reach}`);
    asPhoneTreeLines({ nodes: adapter.auth.steps({ reach }) }).forEach((line) =>
      log(line),
    );
  }
  // .note = deliberate mutation: one prompt at a time, in key order
  const keys: { key: string; label: string; vault: string; isNew: boolean }[] =
    [];
  for (const { key, command } of commands) {
    if (key.vault !== null) {
      keys.push({
        key: key.key,
        label: key.label,
        vault: key.vault,
        isNew: false,
      });
      continue;
    }
    log(`🦫 paste ${key.label}, at keyrack's prompt`);
    const { exitCode } = await context.shxTty(command);
    if (exitCode !== 0)
      throw genPhoneRefusal({
        vibe: 'bummer, the keyrack did not take it',
        headline: `the set of ${key.label} exited ${exitCode}`,
        nodes: asPhoneKeyrackSetFailNodes({ command }),
      });
    keys.push({ key: key.key, label: key.label, vault, isNew: true });
  }

  // the proof: one call that only works with the keys just set
  const { proof, warn } = await adapter.auth
    .prove({ reach }, context)
    .catch((error: unknown) => {
      // only the adapter's own refusal is the keys' fault; a malfunction or defect keeps its class
      if (!(error instanceof ConstraintError)) throw error;
      const hint = error.metadata?.hint;
      throw genPhoneRefusal({
        vibe: 'bummer, the keys did not work',
        headline: asPhoneErrorHeadline({ error }),
        nodes: [
          ...(typeof hint === 'string' ? [{ text: hint }] : []),
          {
            // a rerun keeps a set key, so a wrong one is set anew here
            text: 'a wrong key? set it anew, then rerun this',
            children: commands.map(({ command }) => ({ text: command })),
          },
        ],
      });
    });
  return { adapter: adapter.name, reach, keys, proof, warn };
};

/**
 * .what = the vault the human picked: the flag when named, else the answer to one ask
 * .why = the right vault depends on where the grove sits, which only the human knows; the ask
 *        names each vault and when each fits, so a bare `phone.auth gen` needs no rerun
 */
const getOnePhoneAuthVault = async (
  input: { flag: string | null },
  context: Pick<PhoneContext, 'ttyAsk'> & { log: (line: string) => void },
): Promise<{ vault: PhoneAuthVault | null; picked: string }> => {
  if (input.flag !== null)
    return {
      vault: asPhoneVaultChoice({ answer: input.flag }),
      picked: input.flag,
    };
  context.log('🦫 which vault should keep it?');
  context.log(
    '   ├─ on a grove in the camp, pick aws.params; otherwise, os.secure',
  );
  PHONE_AUTH_VAULTS.forEach((one, at) =>
    context.log(
      `   ${at === PHONE_AUTH_VAULTS.length - 1 ? '└─' : '├─'} ${at + 1}. ${one.vault} — ${one.note}`,
    ),
  );
  const { answer } = await context.ttyAsk({ question: '   vault: ' });
  return { vault: asPhoneVaultChoice({ answer }), picked: answer.trim() };
};
