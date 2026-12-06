import { getOnePhoneAdapter } from '../adapters/getOnePhoneAdapter';
import type { PhoneAdapterAny } from '../adapters/PhoneAdapter';
import { asPhoneContactsSetCommand } from '../contacts/asPhoneContactsSetCommand';
import type { PhoneContext } from '../PhoneContext';
import { genPhoneRefusal } from '../render/genPhoneRefusal';
import { asPhoneAuthReachOfRoot } from './asPhoneAuthReachOfRoot';
import { asPhoneRootOfReach } from './asPhoneRootOfReach';

/**
 * .what = casts a `--reach` into its adapter and root: `phone://slack=sandpine` → slack, sandpine
 * .why = `phone.auth` sets up one root of one app; a reach with more parts names a contact, which
 *        `phone.contacts set` owns, so it is refused here with the command that fits
 */
export const asPhoneAuthReach = (
  input: { raw: string },
  context: Pick<PhoneContext, 'adapters'>,
): { adapter: PhoneAdapterAny; root: string; reach: string } => {
  const raw = input.raw.trim();
  const parsed = asPhoneRootOfReach({ reach: raw });

  // a tail with a `<key>=<value>` segment names a contact; a lone slash at the end does not
  const isContact = parsed !== null && /\/[a-z]+=[^/]+/.test(parsed.rest);
  if (!parsed || parsed.rest !== '')
    throw genPhoneRefusal({
      vibe: 'bummer, that reach is not one place',
      headline: `--reach ${raw} is not phone://<app>=<root>`,
      nodes: [
        { text: 'e.g. --reach phone://slack=sandpine' },
        {
          text: isContact
            ? `a contact is set up apart: ${asPhoneContactsSetCommand({ address: raw, forClone: '<clone>' })}`
            : 'the root is lowercase letters, digits, and dashes',
        },
      ],
    });
  const adapter = getOnePhoneAdapter({ name: parsed.adapter, raw }, context);
  return {
    adapter,
    root: parsed.root,
    reach: asPhoneAuthReachOfRoot(parsed),
  };
};
