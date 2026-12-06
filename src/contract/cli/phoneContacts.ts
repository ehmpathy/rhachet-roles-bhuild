/**
 * .what = cli entry point for the phone.contacts skill
 * .why  = who a clone may text beyond its own tree; a grant is per clone, and gated by the
 *         tree's `phone.contacts.uses` meter unless a human runs it
 *
 * usage:
 *   phone.contacts get [--for @:<clone>]
 *   phone.contacts set --address <address> [--for @:<clone>]
 *   phone.contacts del --address <address> [--for @:<clone>]
 *   phone.contacts get --reach phone://slack=<workspace> --members [--search <words>]
 *   phone.contacts get --reach phone://slack=<workspace> --channels [--search <words>]
 *
 * guarantee:
 *   - runs only inside an enrolled clone; changes that clone's contacts alone (F11, F12)
 *   - set and del are idempotent; a grant checks the peer's grove and tree exist
 *   - a clone's set or del fails loud (exit 2) while its tree meter is not allowed
 */
import { z } from 'zod';

import { assertPhoneContactsLookupAllowed } from '@src/domain.operations/phone/contacts/assertPhoneContactsLookupAllowed';
import { getAllPhoneContacts } from '@src/domain.operations/phone/contacts/getAllPhoneContacts';
import { getOnePhoneContactsLookup } from '@src/domain.operations/phone/contacts/getOnePhoneContactsLookup';
import { setPhoneContact } from '@src/domain.operations/phone/contacts/setPhoneContact';
import { asPhoneContactsGetOutput } from '@src/domain.operations/phone/render/asPhoneContactsGetOutput';
import { asPhoneContactsLookupOutput } from '@src/domain.operations/phone/render/asPhoneContactsLookupOutput';
import { asPhoneContactsSetOutput } from '@src/domain.operations/phone/render/asPhoneContactsSetOutput';
import { getOnePhoneSelf } from '@src/domain.operations/phone/self/getOnePhoneSelf';
import { getCliArgs } from '@src/infra/cli';
import { getAllCliArgValuesOrOne } from '@src/infra/cli/getAllCliArgValuesOrOne';

import { asPhoneAddressesUnique } from './phone/asPhoneAddressesUnique';
import { asPhoneFlagValue } from './phone/asPhoneFlagValue';
import { asPhoneForCloneName } from './phone/asPhoneForCloneName';
import { asPhoneLookupArgs } from './phone/asPhoneLookupArgs';
import { assertPhoneFlagGiven } from './phone/assertPhoneFlagGiven';
import { assertPhoneForCloneAllowed } from './phone/assertPhoneForCloneAllowed';
import { assertPhoneVerbKnown } from './phone/assertPhoneVerbKnown';
import { getPhoneContextFromEnv } from './phone/getPhoneContextFromEnv';
import { isPhoneCallerHuman } from './phone/isPhoneCallerHuman';
import { withPhoneRefusalVibe } from './phone/withPhoneRefusalVibe';

const schemaOfArgs = z.object({
  named: z.object({
    help: z.boolean().optional(),
    h: z.boolean().optional(),
    address: z.union([z.string(), z.boolean()]).optional(),
    for: z.union([z.string(), z.boolean()]).optional(),

    // the lookup of an outside app's members or channels, which rides get
    reach: z.union([z.string(), z.boolean()]).optional(),
    members: z.boolean().optional(),
    channels: z.boolean().optional(),
    search: z.union([z.string(), z.boolean()]).optional(),

    // rhachet passthrough args (optional, ignored)
    repo: z.string().optional(),
    role: z.string().optional(),
    skill: z.string().optional(),
    s: z.string().optional(),
  }),
  ordered: z.array(z.string()).default([]),
});

const HELP_TEXT = `
🦫 here's who you may reach

💧 phone.contacts --help
   ├─ usage
   │  ├─ phone.contacts get [--for @:<clone>]                       this clone's contacts + own tree, with reach status
   │  ├─ phone.contacts set --address <address> [--for @:<clone>]   grant; idempotent; --address repeats
   │  ├─ phone.contacts del --address <address> [--for @:<clone>]   revoke; idempotent; --address repeats
   │  ├─ phone.contacts get --reach <reach> --members [--search <words>]    who is in a slack workspace
   │  └─ phone.contacts get --reach <reach> --channels [--search <words>]   which public channels it has
   │
   ├─ the lookup
   │  ├─ --reach phone://slack=<workspace>   the workspace to read; its token is in the keyrack (rhx phone.auth gen)
   │  ├─ --search <words>                    each word, in any case, in the handle, real name, or display name (members), or the name, topic, or purpose (channels)
   │  ├─ each line ends with the phone.contacts set command that adds it
   │  ├─ a channel the app is not in needs an invite before a send: /invite @bhuild phone
   │  └─ a human, or a clone whose meter is allowed; the names print here and are kept nowhere
   │
   ├─ the addresses
   │  ├─ phone://grove=<grove>/tree=<tree>/clone=<clone>   a clone
   │  ├─ phone://slack=<workspace>/member=<name>          a human, by slack dm
   │  └─ phone://slack=<workspace>/channel=<name>         a slack channel
   │
   └─ who may set and del
      ├─ a human, or a clone whose meter is allowed: rhx phone.contacts.uses get
      ├─ but a slack address is set by a human alone, from his own terminal in the seat's tree, --for @:<clone>, after rhx phone.auth gen
      └─ --for names the seat: a slug, a full serial, or the first 8 hex of a serial; a clone may name only itself
`.trim();

const _cliPhoneContacts = async (): Promise<void> => {
  const { named, ordered } = getCliArgs({ schema: schemaOfArgs });
  const verb = ordered[0] ?? null;

  // handle --help, or an absent verb
  if (named.help || named.h || !verb) {
    console.log(HELP_TEXT);
    return;
  }

  // refuse a verb the phone does not know, before any clone lookup
  assertPhoneVerbKnown({
    skill: 'phone.contacts',
    verb,
    known: ['get', 'set', 'del'],
    usage: ['get', 'set --address <address>', 'del --address <address>'],
  });

  // cast the lookup flags, before any clone lookup; null where none is asked
  const lookup = asPhoneLookupArgs({
    verb,
    members: named.members,
    channels: named.channels,
    search: named.search,
    reach: named.reach,
  });

  // refuse a grant or revoke that names no peer, before any clone lookup; --address repeats
  const addressesGiven =
    verb === 'get'
      ? null
      : getAllCliArgValuesOrOne({
          key: 'address',
          argv: process.argv,
          parsed: asPhoneFlagValue(named.address),
        });
  const asAddressGiven = (raw: string | boolean | undefined) =>
    assertPhoneFlagGiven({
      skill: 'phone.contacts',
      verb,
      flag: 'address',
      raw,
      takes: 'a peer address, phone://grove=<grove>/tree=<tree>/clone=<clone>',
      usage: `${verb} --address <address>`,
    });
  const addresses =
    addressesGiven === null
      ? null
      : asPhoneAddressesUnique({ addresses: addressesGiven }).map(
          asAddressGiven,
        );
  if (addresses !== null && addresses.length === 0)
    asAddressGiven(named.address);
  const duplicates =
    addresses === null ? 0 : addressesGiven!.length - addresses.length;

  // find the clone this verb runs as
  const context = {
    ...getPhoneContextFromEnv({ env: process.env, roster: 'memo' }),
    // the guide a human reads before keyrack's prompt goes to stdout: `rhachet run` streams stdout
    // live but buffers stderr and drops it when the skill exits 0, so a stderr guide never shows
    log: (line: string) => console.log(line),
  };
  const serialOwn = process.env.RHACHET_CLONE_SERIAL || null;
  const isHuman = isPhoneCallerHuman({ env: process.env });

  // a lookup lists an outside app's members or channels; it sits behind the contacts meter, which
  // a human needs not, and its names go to this terminal alone
  if (lookup) {
    if (!isHuman) {
      const seat = await getOnePhoneSelf(
        { serial: serialOwn, forClone: null, pitch: null },
        context,
      );
      await assertPhoneContactsLookupAllowed({
        isHuman,
        treeDir: seat.treeDir,
      });
    }
    const { reach, result } = await getOnePhoneContactsLookup(lookup, context);
    console.log(
      asPhoneContactsLookupOutput({ reach, search: lookup.search, result }),
    );
    return;
  }
  const forClone = asPhoneForCloneName({ raw: named.for });
  const self = await getOnePhoneSelf(
    {
      serial: serialOwn,
      forClone,
      pitch: verb === 'get' ? null : 'meter',
    },
    context,
  );
  // a clone acts only as itself; a human names any seat of the tree
  if (forClone !== null)
    assertPhoneForCloneAllowed({ self, serialOwn, isHuman });

  // read
  if (addresses === null) {
    const result = await getAllPhoneContacts({ self }, context);
    console.log(asPhoneContactsGetOutput({ self, ...result }));
    return;
  }

  // grant or revoke each address in turn; each is idempotent, so a rerun converges
  const mode = verb === 'set' ? 'grant' : 'revoke';
  for (const [index, address] of addresses.entries()) {
    // a blank line between trees, so each address reads as its own block
    if (index > 0) console.log('');
    const result = await setPhoneContact(
      {
        mode,
        address,
        self,
        isHuman,
      },
      context,
    );
    console.log(
      asPhoneContactsSetOutput({
        mode,
        ...result,
        // the repeat note rides the last block, once every address has converged
        duplicates: index === addresses.length - 1 ? duplicates : 0,
      }),
    );
  }
};

export const cliPhoneContacts = withPhoneRefusalVibe(_cliPhoneContacts);
