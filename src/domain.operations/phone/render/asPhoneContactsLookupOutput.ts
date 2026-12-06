import type {
  PhoneLookupEntry,
  PhoneLookupResult,
} from '../adapters/PhoneAdapter';
import { asPhoneContactsSetCommand } from '../contacts/asPhoneContactsSetCommand';
import { asPhoneOutput } from './asPhoneOutput';
import type { PhoneTreeNode } from './asPhoneTreeLines';

/**
 * .what = the output of `phone.contacts get --members|--channels`: what the app has, one line each
 * .why = one who adds a contact reads the line, and under it sits the exact command that adds it,
 *        so the next move is a paste. an empty result is a line that says so, never an error
 *
 * .note = the names print to stdout alone; this op writes no file
 */
export const asPhoneContactsLookupOutput = (input: {
  reach: string;
  search: string | null;
  result: PhoneLookupResult;
}): string => {
  const { result } = input;
  const noun = result.kind === 'members' ? 'member' : 'channel';
  const count =
    input.search === null
      ? `${result.found.length}`
      : `${result.found.length} of ${result.total} match '${input.search}'`;

  // the node of one entry: who it is, with the command that adds it as its one child
  const asNode = (entry: PhoneLookupEntry): PhoneTreeNode => {
    const parts = [
      `${result.kind === 'channels' ? '#' : ''}${entry.name}`,
      ...(entry.title === null ? [] : [entry.title]),
      entry.id,
      ...entry.facts,
    ];
    const add =
      entry.address === null
        ? 'no plain address form for this name, so it can not be added as is'
        : asPhoneContactsSetCommand({
            address: entry.address,
            forClone: '<clone>',
          });
    return { text: parts.join(' · '), children: [{ text: add }] };
  };

  const nodesFound: PhoneTreeNode[] =
    result.found.length > 0
      ? Array.from(result.found, (entry) => asNode(entry))
      : [
          {
            text:
              input.search === null
                ? `(none) the workspace has no ${noun} to add`
                : `(none) no ${noun} matches '${input.search}'; ${result.total} in the workspace, search other words`,
          },
        ];

  const isInviteOwed = result.found.some((entry) => entry.isInviteOwed);

  // an empty channel list may hide a private channel: the app reads public channels alone
  const isPrivateHintOwed =
    result.kind === 'channels' && result.found.length === 0;

  return asPhoneOutput({
    vibe:
      result.found.length > 0
        ? "here's who is in the pond"
        : 'the pond is still there, with no match',
    root: 'phone.contacts get',
    nodes: [
      { text: `reach: ${input.reach}` },
      { text: `${result.kind}: ${count}`, children: nodesFound },
      ...(isInviteOwed
        ? [
            {
              text: 'a channel the app is not in needs an invite before a send: in slack, /invite @bhuild phone',
            },
          ]
        : []),
      ...(isPrivateHintOwed
        ? [
            {
              text: 'only public channels are listed: a private channel stays hidden here, and no reply reaches a seat from one',
            },
          ]
        : []),
    ],
  });
};
