/**
 * .what = cli entry point for the phone.auth skill
 * .why  = a human sets up an outside app (a slack workspace) once, so a seat can text a human
 *         there; the secret goes from the human's keyboard into the keyrack, never into a file
 *
 * usage:
 *   phone.auth get
 *   phone.auth get --reach phone://slack=<workspace>
 *   phone.auth gen --reach phone://slack=<workspace> --vault <vault>
 *   phone.auth set --reach phone://slack=<workspace> --key <key>
 *   phone.auth del --reach phone://slack=<workspace>
 *
 * guarantee:
 *   - gen, set, and del need a human at a terminal, else exit 2
 *   - gen asks for each absent key at keyrack's own hidden prompt, then proves the keys work
 *   - set overwrites one key already set, on its own vault, then proves the keys work
 *   - get never prints a secret; it names each key and the vault it is on
 */
import { z } from 'zod';

import { asPhoneAuthReach } from '@src/domain.operations/phone/auth/asPhoneAuthReach';
import { delPhoneAuth } from '@src/domain.operations/phone/auth/delPhoneAuth';
import { genPhoneAuth } from '@src/domain.operations/phone/auth/genPhoneAuth';
import { getAllPhoneAuthKeyMarks } from '@src/domain.operations/phone/auth/getAllPhoneAuthKeyMarks';
import { getAllPhoneAuthReachesOfGrove } from '@src/domain.operations/phone/auth/getAllPhoneAuthReachesOfGrove';
import { setPhoneAuth } from '@src/domain.operations/phone/auth/setPhoneAuth';
import { delPhoneDaemonReceiver } from '@src/domain.operations/phone/daemon/delPhoneDaemonReceiver';
import { genPhoneDaemonReceiver } from '@src/domain.operations/phone/daemon/genPhoneDaemonReceiver';
import { getAllPhoneDaemonReceivers } from '@src/domain.operations/phone/daemon/getAllPhoneDaemonReceivers';
import { getOnePhoneDaemon } from '@src/domain.operations/phone/daemon/getOnePhoneDaemon';
import { asPhoneAuthGetAllOutput } from '@src/domain.operations/phone/render/asPhoneAuthGetAllOutput';
import { asPhoneAuthOutput } from '@src/domain.operations/phone/render/asPhoneAuthOutput';
import { getCliArgs } from '@src/infra/cli';

import { assertPhoneFlagGiven } from './phone/assertPhoneFlagGiven';
import { assertPhoneVerbKnown } from './phone/assertPhoneVerbKnown';
import { getOnePhoneDaemonDir } from './phone/getOnePhoneDaemonDir';
import { getPhoneContextFromEnv } from './phone/getPhoneContextFromEnv';
import { withPhoneRefusalVibe } from './phone/withPhoneRefusalVibe';

const schemaOfArgs = z.object({
  named: z.object({
    help: z.boolean().optional(),
    h: z.boolean().optional(),
    reach: z.union([z.string(), z.boolean()]).optional(),
    vault: z.union([z.string(), z.boolean()]).optional(),
    key: z.union([z.string(), z.boolean()]).optional(),

    // rhachet passthrough args (optional, ignored)
    repo: z.string().optional(),
    role: z.string().optional(),
    skill: z.string().optional(),
    s: z.string().optional(),
  }),
  ordered: z.array(z.string()).default([]),
});

const HELP_TEXT = `
🦫 here's how to hook the phone up to an app

💧 phone.auth --help
   ├─ usage
   │  ├─ phone.auth get                                   each root this grove has set up
   │  ├─ phone.auth get --reach <reach>                   which keys are set, and on which vault
   │  ├─ phone.auth gen --reach <reach> --vault <vault>   set each absent key, then prove they work
   │  ├─ phone.auth set --reach <reach> --key <key>       overwrite one set key (a rotated token)
   │  └─ phone.auth del --reach <reach>                   remove the keys
   │
   ├─ the inputs
   │  ├─ --reach phone://slack=<workspace>   the app and its root
   │  ├─ --vault <vault>                     os.secure · os.daemon · 1password · aws.params
   │  │  └─ absent on gen: it asks which, at the terminal
   │  └─ --key <key>                         one key of the root, e.g. PHONE_SLACK_BOT_TOKEN
   │
   ├─ for example
   │  ├─ rhx phone.auth gen --reach phone://slack=sandpine --vault os.secure
   │  └─ rhx phone.contacts set --address phone://slack=sandpine/member=bert --for @:<clone>
   │
   └─ gen, set, and del need a human at the terminal; each secret is typed at keyrack's prompt
`.trim();

const _cliPhoneAuth = async (): Promise<void> => {
  const { named, ordered } = getCliArgs({ schema: schemaOfArgs });
  const verb = ordered[0] ?? null;

  // handle --help, or an absent verb
  if (named.help || named.h || !verb) {
    console.log(HELP_TEXT);
    return;
  }

  // refuse a verb the phone does not know, or a call with no reach
  assertPhoneVerbKnown({
    skill: 'phone.auth',
    verb,
    known: ['get', 'gen', 'set', 'del'],
    usage: [
      'get [--reach <reach>]',
      'gen --reach <reach> --vault <vault>',
      'set --reach <reach> --key <key>',
      'del --reach <reach>',
    ],
  });
  const context = {
    ...getPhoneContextFromEnv({ env: process.env, roster: 'memo' }),
    // the guide a human reads before keyrack's prompt goes to stdout: `rhachet run` streams stdout
    // live but buffers stderr and drops it when the skill exits 0, so a stderr guide never shows
    log: (line: string) => console.log(line),
  };
  const daemonDir = getOnePhoneDaemonDir({ env: process.env });

  // read all: a bare get lists each root this grove has proven
  if (verb === 'get' && named.reach === undefined) {
    const { receivers } = await getAllPhoneDaemonReceivers({ daemonDir });
    const reaches = await getAllPhoneAuthReachesOfGrove(
      { reaches: receivers },
      context,
    );
    console.log(asPhoneAuthGetAllOutput({ grove: context.groveSelf, reaches }));
    return;
  }

  const reach = assertPhoneFlagGiven({
    skill: 'phone.auth',
    verb,
    flag: 'reach',
    raw: named.reach,
    takes: 'an app and its root, phone://slack=<workspace>',
    usage: `${verb} --reach phone://slack=<workspace>`,
  });

  // read
  if (verb === 'get') {
    const { adapter, reach: reachCanonical } = asPhoneAuthReach(
      { raw: reach },
      context,
    );
    const keys = await getAllPhoneAuthKeyMarks(
      {
        keys: adapter.auth.keys({ reach: reachCanonical }),
        reach: reachCanonical,
      },
      context,
    );
    const { receivers } = await getAllPhoneDaemonReceivers({ daemonDir });
    const isProven = receivers.some((one) => one.reach === reachCanonical);
    // a proven root is heard only while the grove daemon runs; say whether it is live
    const { lock } = await getOnePhoneDaemon({ daemonDir });
    console.log(
      asPhoneAuthOutput({
        verb,
        reach: reachCanonical,
        keys,
        isProven,
        daemon: lock?.state === 'LIVE' ? 'LIVE' : 'DOWN',
      }),
    );
    return;
  }

  // set up
  if (verb === 'gen') {
    // no --vault opens the ask; a bare --vault is a slip, refused like any flag with no value
    const vault =
      named.vault === undefined
        ? null
        : assertPhoneFlagGiven({
            skill: 'phone.auth',
            verb,
            flag: 'vault',
            raw: named.vault,
            takes: 'a keyrack vault, e.g. os.secure',
            usage: `gen --reach ${reach} --vault <vault>`,
          });
    const { adapter, ...result } = await genPhoneAuth(
      { reach, vault },
      context,
    );
    // a proven root is a receiver the grove daemon runs
    await genPhoneDaemonReceiver({
      daemonDir,
      receiver: { adapter, reach: result.reach },
    });
    console.log(asPhoneAuthOutput({ verb, ...result }));
    return;
  }

  // overwrite one key
  if (verb === 'set') {
    const key = assertPhoneFlagGiven({
      skill: 'phone.auth',
      verb,
      flag: 'key',
      raw: named.key,
      takes: 'one key of the root, e.g. PHONE_SLACK_BOT_TOKEN',
      usage: `set --reach ${reach} --key <key>`,
    });
    const { adapter, ...result } = await setPhoneAuth({ reach, key }, context);
    // a proven root is a receiver the grove daemon runs; idempotent, as gen
    await genPhoneDaemonReceiver({
      daemonDir,
      receiver: { adapter, reach: result.reach },
    });
    console.log(asPhoneAuthOutput({ verb, ...result }));
    return;
  }

  // remove
  const { adapter, ...result } = await delPhoneAuth({ reach }, context);
  // a revoked root runs no receiver; the grove daemon stops it on its next pass
  await delPhoneDaemonReceiver({
    daemonDir,
    receiver: { adapter, reach: result.reach },
  });
  console.log(asPhoneAuthOutput({ verb: 'del', ...result }));
};

export const cliPhoneAuth = withPhoneRefusalVibe(_cliPhoneAuth);
