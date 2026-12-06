import { asPhoneAuthGenCommand } from '../auth/asPhoneAuthGenCommand';
import type { PhoneAuthKeyMark } from '../auth/getAllPhoneAuthKeyMarks';
import { asPhoneContactsSetCommand } from '../contacts/asPhoneContactsSetCommand';
import { asPhoneAuthKeyMarkText } from './asPhoneAuthKeyMarkText';
import { asPhoneAuthUnlockCommand } from './asPhoneAuthUnlockCommand';
import { asPhoneOutput } from './asPhoneOutput';
import type { PhoneTreeNode } from './asPhoneTreeLines';

/**
 * .what = the line that tells a human, at setup, what hears a reply
 * .why = `phone.auth gen` registers the receiver but starts no daemon; a human who replies in
 *        slack with no daemon up would meet silence, so the setup names the one command to start it
 */
const PHONE_AUTH_REPLIES_NOTE =
  'replies reach a seat while the grove daemon runs; start it: rhx phone.daemon set';

/**
 * .what = the output of `phone.auth get | gen | set | del`: each key of a reach, its vault, and the proof
 * .why = the human reads which key is set where, and that it works, at a glance; a secret is never
 *        part of this output, only the key's name and vault
 */
export const asPhoneAuthOutput = (
  input:
    | {
        verb: 'get';
        reach: string;
        keys: { key: string; label: string; found: PhoneAuthKeyMark }[];
        isProven: boolean;
        daemon: 'LIVE' | 'DOWN';
      }
    | {
        verb: 'gen';
        reach: string;
        keys: { key: string; label: string; vault: string; isNew: boolean }[];
        proof: string;
        warn?: string | null;
      }
    | {
        verb: 'set';
        reach: string;
        key: { key: string; label: string; vault: string };
        proof: string;
        warn?: string | null;
      }
    | {
        verb: 'del';
        reach: string;
        keys: {
          key: string;
          label: string;
          vault: string | null;
          isRemoved: boolean;
        }[];
      },
): string => {
  const root = `phone.auth ${input.verb} --reach ${input.reach}`;

  // get: each key, set on a vault, locked, or absent; then whether this grove proved it
  if (input.verb === 'get') {
    const isAllSet = input.keys.every((key) => key.found.mark === 'set');
    const isAnyLocked = input.keys.some((key) => key.found.mark === 'locked');

    // the vibe names the one move the human owes: naught, an unlock, or a setup
    const vibeOfSetup = isAllSet ? 'the line is in' : 'not set up yet';
    const vibe = isAnyLocked ? 'set up, but the vault is locked' : vibeOfSetup;
    return asPhoneOutput({
      vibe,
      root,
      nodes: [
        ...input.keys.map((key) => ({
          text: `${key.key}: ${asPhoneAuthKeyMarkText({ found: key.found })}`,
          children: [{ text: key.label }],
        })),
        // proven = the keys passed slack's own check here; a reply is heard only while the grove
        // daemon runs, so a proven root says whether it is live, and the cure when it is down
        {
          text: `proven on this grove: ${input.isProven ? 'yes' : 'no'}`,
          children: input.isProven
            ? [
                {
                  text:
                    input.daemon === 'LIVE'
                      ? 'replies heard: yes, the grove daemon is live'
                      : 'replies heard: no, the grove daemon is down; start it: rhx phone.daemon set',
                },
              ]
            : [],
        },
        ...(isAnyLocked
          ? [{ text: `a human unlocks it: ${asPhoneAuthUnlockCommand()}` }]
          : []),
        ...(isAllSet || isAnyLocked
          ? []
          : [
              {
                text: `a human sets it up: ${asPhoneAuthGenCommand({ reach: input.reach, vault: null })}`,
              },
            ]),
      ],
    });
  }

  // gen: each key, new or kept, then the proof; a workspace warn qualifies the proof, so the
  // header names it too and the warn sits right under the proof, never past the next steps
  if (input.verb === 'gen')
    return asPhoneOutput({
      vibe: input.warn
        ? 'the line is in, but check the workspace'
        : 'tail slapped! the line is in',
      root,
      nodes: [
        ...input.keys.map((key) => ({
          text: `${key.key}: ${key.isNew ? 'set' : 'kept'}, on ${key.vault}`,
        })),
        { text: `proof: ${input.proof}` },
        ...(input.warn ? [{ text: input.warn }] : []),
        // the setup does not start the daemon; the human is told it is what hears a reply
        { text: PHONE_AUTH_REPLIES_NOTE },
        {
          text: "next, a human adds each person or channel, from this terminal in the seat's tree, for the seat that texts it",
          children: [
            {
              text: asPhoneContactsSetCommand({
                address: `${input.reach}/member=<name>`,
                forClone: '<clone>',
              }),
            },
            {
              text: asPhoneContactsSetCommand({
                address: `${input.reach}/channel=<name>`,
                forClone: '<clone>',
              }),
            },
          ],
        },
      ],
    });

  // set: the one key overwritten, then the proof
  if (input.verb === 'set')
    return asPhoneOutput({
      vibe: input.warn
        ? 'the key is replaced, but check the workspace'
        : 'tail slapped! the key is replaced',
      root: `${root} --key ${input.key.key}`,
      nodes: [
        { text: `${input.key.key}: overwritten, on ${input.key.vault}` },
        { text: `proof: ${input.proof}` },
        ...(input.warn ? [{ text: input.warn }] : []),
      ],
    });

  // del: each key, removed or already absent; a camp vault removal reaches every grove
  const isCampWide = input.keys.some(
    (key) => key.isRemoved && key.vault === 'aws.params',
  );
  const nodes: PhoneTreeNode[] = [
    ...input.keys.map((key) => ({
      text: `${key.key}: ${key.isRemoved ? `removed, from ${key.vault}` : 'already absent'}`,
    })),
    ...(isCampWide
      ? [{ text: 'aws.params is the camp vault: every grove lost it' }]
      : []),
    {
      text: `each send to ${input.reach} is refused now, until a human runs gen again`,
    },
  ];
  return asPhoneOutput({ vibe: 'line cut', root, nodes });
};
