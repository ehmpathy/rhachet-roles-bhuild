import type { PhoneAddressOfAdapter } from '@src/domain.objects/phone/PhoneAddressOfAdapter';

import type { PhoneAdapter } from '../adapters/PhoneAdapter';
import type { PhoneContext } from '../PhoneContext';
import { asPhoneTreeLines } from '../render/asPhoneTreeLines';
import { genPhoneRefusal } from '../render/genPhoneRefusal';
import { asPhoneKeyrackSetCommand } from './asPhoneKeyrackSetCommand';
import { getAllPhoneAuthKeysOfReach } from './getAllPhoneAuthKeysOfReach';

/**
 * .what = each id a contact needs, in the keyrack: a key already set is kept, an absent one is
 *         typed by the human at keyrack's hidden prompt, onto the vault the workspace sits on
 * .why = the contact's id lives only in the keyrack, never in this process, a file, or a log; the
 *        human sees the steps to find the id just before the prompt asks for it
 *
 * .note = idempotent: a rerun with every id set asks for none
 */
export const genPhoneContactKeys = async (
  input: {
    adapter: PhoneAdapter;
    address: PhoneAddressOfAdapter;
    vault: string;
  },
  context: Pick<PhoneContext, 'keyrackGet' | 'shx' | 'shxTty'> & {
    log?: (line: string) => void;
  },
): Promise<{ keys: { key: string; label: string; reach: string }[] }> => {
  const { adapter, address, vault } = input;
  const log = context.log ?? (() => {});
  const keys = (adapter.contact?.keys({ address }) ?? []).map((key) => ({
    key: key.key,
    role: key.role,
    label: key.label,
    reach: key.reach ?? address.canonical,
  }));

  // one prompt at a time, in key order
  for (const key of keys) {
    const [found] = await getAllPhoneAuthKeysOfReach(
      { keys: [key], reach: key.reach },
      context,
    );
    if (found?.found) continue;
    log(`🦫 set ${key.label}, for ${address.canonical}`);
    asPhoneTreeLines({
      nodes: adapter.contact?.steps({ address }) ?? [],
    }).forEach((line) => log(line));
    const command = asPhoneKeyrackSetCommand({
      key: key.key,
      reach: key.reach,
      vault,
    });
    const { exitCode } = await context.shxTty(command);
    if (exitCode !== 0)
      throw genPhoneRefusal({
        vibe: 'bummer, the keyrack did not take it',
        headline: `the set of ${key.label} exited ${exitCode}`,
        nodes: [{ text: `run it by hand, then this again: ${command}` }],
      });
  }
  return { keys };
};
