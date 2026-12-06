import { ConstraintError } from 'helpful-errors';

import type { PhoneContext } from '../PhoneContext';
import { asPhoneErrorHeadline } from '../render/asPhoneErrorHeadline';
import { genPhoneRefusal } from '../render/genPhoneRefusal';
import { asPhoneAuthGenCommand } from './asPhoneAuthGenCommand';
import { asPhoneAuthReach } from './asPhoneAuthReach';
import { asPhoneAuthSetCommand } from './asPhoneAuthSetCommand';
import { asPhoneKeyrackSetCommand } from './asPhoneKeyrackSetCommand';
import { asPhoneKeyrackSetFailNodes } from './asPhoneKeyrackSetFailNodes';
import { getAllPhoneAuthKeys } from './getAllPhoneAuthKeys';

/**
 * .what = overwrites one key of an app root at keyrack's hidden prompt, on the vault that already
 *         has it, then proves the keys work
 * .why = a token rotated in the app (a reinstall, a revoke) must be replaced, and `gen` keeps a key
 *        already set; `set` is the one path that overwrites, and the slack refusals name it
 *
 * .note = the key must already be set: its vault is where it goes again. an absent key is gen's job,
 *         since only gen asks which vault should keep it
 */
export const setPhoneAuth = async (
  input: { reach: string; key: string },
  context: PhoneContext & { log?: (line: string) => void },
): Promise<{
  adapter: string;
  reach: string;
  key: { key: string; label: string; vault: string };
  proof: string;
  warn: string | null;
}> => {
  const { adapter, reach } = asPhoneAuthReach({ raw: input.reach }, context);
  const log = context.log ?? (() => {});

  // only a human at a terminal provisions a key
  if (!context.isTty)
    throw genPhoneRefusal({
      vibe: 'bummer, only a human sets a key',
      headline: 'phone.auth set needs a human at the terminal',
      nodes: [
        {
          text: `a human runs, in a terminal: ${asPhoneAuthSetCommand({ reach, key: input.key })}`,
        },
      ],
    });

  // the key must be one this root needs
  const keysBefore = await getAllPhoneAuthKeys({ adapter, reach }, context);
  const keyFound = keysBefore.find((one) => one.key === input.key) ?? null;
  if (!keyFound)
    throw genPhoneRefusal({
      vibe: 'which key?',
      headline: `--key ${input.key} is not a key of ${reach}`,
      nodes: [
        {
          text: 'pick one',
          children: keysBefore.map((one) => ({
            text: `${one.key} — ${one.label}`,
          })),
        },
      ],
    });

  // an absent key has no vault to overwrite on; gen asks which vault
  if (keyFound.vault === null)
    throw genPhoneRefusal({
      vibe: 'not set up yet',
      headline: `${keyFound.key} is not set, so there is naught to overwrite`,
      nodes: [
        {
          text: `a human sets it up first: ${asPhoneAuthGenCommand({ reach, vault: null })}`,
        },
      ],
    });

  // overwrite the one key, on its own vault, at keyrack's hidden prompt
  const command = asPhoneKeyrackSetCommand({
    key: keyFound.key,
    reach: keyFound.reach,
    vault: keyFound.vault,
  });
  log(
    `🦫 paste the new ${keyFound.label.replace(/^the /, '')}, at keyrack's prompt`,
  );
  const { exitCode } = await context.shxTty(command);
  if (exitCode !== 0)
    throw genPhoneRefusal({
      vibe: 'bummer, the keyrack did not take it',
      headline: `the set of ${keyFound.label} exited ${exitCode}`,
      nodes: asPhoneKeyrackSetFailNodes({ command }),
    });

  // the proof: one call that only works with the keys as they are now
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
            text: 'the key is overwritten; a wrong one is set anew by a rerun',
            children: [
              {
                text: asPhoneAuthSetCommand({ reach, key: keyFound.key }),
              },
            ],
          },
        ],
      });
    });

  return {
    adapter: adapter.name,
    reach,
    key: { key: keyFound.key, label: keyFound.label, vault: keyFound.vault },
    proof,
    warn,
  };
};
