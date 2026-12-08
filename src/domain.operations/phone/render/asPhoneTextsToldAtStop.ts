import { basename } from 'path';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';

import { asPhoneAddressCloneLabel } from '../address/asPhoneAddressCloneLabel';
import { asPhoneTextAlias } from '../text/asPhoneTextAlias';
import { asPhoneTextOneLine } from './asPhoneTextOneLine';
import { asPhoneTextSaid } from './asPhoneTextSaid';
import { asPhoneTreeLines, type PhoneTreeNode } from './asPhoneTreeLines';

/**
 * .what = what a clone reads at its stop: each text queued for it, as its daemon would have said
 *         it, and each one it could not be told here, with why
 * .why = the stop hook is the path that needs no daemon; it hands the clone the same words, the
 *        same signature, and the same reply command a say would, so a told text reads as one.
 *        a text it could not tell is named in the same block, so no text waits unseen
 * .note = a daemon that is down is named with its cure, since the next text waits on it too
 */
export const asPhoneTextsToldAtStop = (input: {
  told: PhoneMailboxEntry[];
  inflight: PhoneMailboxEntry[];
  faulted: PhoneMailboxEntry[];
  unsettled: { entry: PhoneMailboxEntry; line: string }[];
  unreadable: { path: string; reason: string }[];
  self: string;
  daemon: 'LIVE' | 'DOWN';
}): string => {
  const count = input.told.length;
  const nodesUnsaid = asNodesUnsaid(input);

  // the header counts every text that was queued for the seat when the stop began, in the past
  // tense, since a told one is DELIVERED now; where some went unsaid, it names how many were told
  const countAll = count + nodesUnsaid.length;
  const toldHow =
    nodesUnsaid.length === 0
      ? 'told'
      : count === 0
        ? 'unsaid'
        : `${count} told`;
  const wasQueued = countAll === 1 ? 'was queued' : 'were queued';
  const header = `🦫📬 ${asCount({ count: countAll })} ${wasQueued} for you (${input.self}), ${toldHow} at your stop`;
  const linesUnsaid =
    nodesUnsaid.length > 0
      ? [
          '',
          `💧 unsaid here, ${asCount({ count: nodesUnsaid.length })}`,
          ...asPhoneTreeLines({ nodes: nodesUnsaid }),
        ]
      : [];
  const linesDaemon =
    input.daemon === 'DOWN'
      ? [
          '',
          "💧 this tree's phone daemon is down; texts wait on it, or on your next stop",
          '   └─ start it: rhx phone.daemon set',
        ]
      : [];
  return [
    header,
    ...input.told.flatMap((entry) => [
      '',
      asPhoneTextSaid({ record: entry.record }),
    ]),
    ...linesUnsaid,
    ...linesDaemon,
  ].join('\n');
};

/**
 * .what = `1 text` or `N texts`
 * .why = a count a seat reads must agree with its noun, or the header reads as broken copy
 */
const asCount = (input: { count: number }): string =>
  `${input.count} text${input.count === 1 ? '' : 's'}`;

/**
 * .what = one node per text the stop could not tell: unsettled, in flight, unreadable, or maybe said
 * .why = each cause asks a different move of the seat: read it, wait, upgrade, or check whether it
 *        arrived
 */
const asNodesUnsaid = (input: {
  inflight: PhoneMailboxEntry[];
  faulted: PhoneMailboxEntry[];
  unsettled: { entry: PhoneMailboxEntry; line: string }[];
  unreadable: { path: string; reason: string }[];
}): PhoneTreeNode[] => [
  ...input.unsettled.flatMap((one) => {
    const alias = asPhoneTextAlias({ uuid: one.entry.record.uuid });
    const sender = asPhoneAddressCloneLabel({ address: one.entry.record.from });
    return [
      {
        text: `${alias} from ${sender}: the stop could not settle it (${one.line}); it stays queued`,
        children: [
          {
            text: `read it now: rhx phone.text get --text ${alias}; your next stop tries again`,
          },
        ],
      },
    ];
  }),
  ...input.inflight.flatMap((entry) => {
    const alias = asPhoneTextAlias({ uuid: entry.record.uuid });
    const sender = asPhoneAddressCloneLabel({ address: entry.record.from });
    return [
      {
        text: `${alias} from ${sender}: in flight via your daemon; it reaches you at your prompt`,
        children: [
          {
            text: `if it does not: your next stop tells it, or read it now: rhx phone.text get --text ${alias}`,
          },
        ],
      },
    ];
  }),
  ...input.unreadable.flatMap((one) => [
    {
      text: `${basename(one.path)}: ${one.reason}; this rhachet-roles-bhuild cannot read it`,
      children: [
        { text: one.path },
        {
          text: 'upgrade it: rhx set.package.upgrade --package rhachet-roles-bhuild --to @latest',
        },
      ],
    },
  ]),
  ...input.faulted.flatMap((entry) => {
    const alias = asPhoneTextAlias({ uuid: entry.record.uuid });
    const sender = asPhoneAddressCloneLabel({ address: entry.record.from });
    return [
      {
        text: `${alias} from ${sender}: a say began and its daemon died; it may have reached you already`,
        children: [{ text: `the words: ${asPhoneTextOneLine(entry.record)}` }],
      },
    ];
  }),
];
