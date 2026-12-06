import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';

import { asPhoneTargetOfAdapterFromInput } from '../address/asPhoneTargetOfAdapterFromInput';
import type { PhoneContext } from '../PhoneContext';
import { asPhoneTextAlias } from '../text/asPhoneTextAlias';
import { asPhoneTextReasonParts } from '../text/asPhoneTextReasonParts';
import { asPhoneOutput } from './asPhoneOutput';
import { asPhoneTreeLines, type PhoneTreeNode } from './asPhoneTreeLines';

/**
 * .what = the output of `phone.text set` for a text into an outside app: where it went, its name,
 *         and the fate the far end answered with
 * .why = an adapter text settles inside the send, so the seat reads DELIVERED, REFUSED, or FAULTED
 *        at once, with the fix or the resend rule, and never waits on a daemon
 */
export const asPhoneTextSetOutputOfAdapter = (
  input: { entry: PhoneMailboxEntry },
  context: Pick<PhoneContext, 'adapters'>,
): string => {
  const { record } = input.entry;
  const { label, isReplyHeard } = asPhoneAdapterFactsOfAddress(
    { raw: record.to },
    context,
  );
  const alias = asPhoneTextAlias({ uuid: record.uuid });
  const reTail = record.re
    ? `, re ${asPhoneTextAlias({ uuid: record.re })}`
    : '';
  const nodes: PhoneTreeNode[] = [
    { text: `from: ${record.from}` },
    record.status === 'DELIVERED'
      ? { text: `into: ${record.to}` }
      : { text: `into: ${record.to}`, children: [{ text: label }] },
    { text: `text: ${alias}${reTail}` },
    asPhoneTextStatusNodeOfAdapter({
      status: record.status,
      reason: record.reason,
      label,
      alias,
      isReplyHeard,
    }),
  ];
  const vibe = {
    DELIVERED: 'tail slapped!',
    REFUSED: 'bummer, that text was turned away',
    FAULTED: 'bummer, the line went quiet',
    QUEUED: 'tail slapped!',
    WITHDRAWN: 'tail slapped!',
  }[record.status];

  // a refused or faulted text reads as every other phone refusal: the qualified error header leads
  // its tree, so a reader who scans for the header (or a caller who reads stderr) finds it
  const header = asPhoneTextFateHeader({
    status: record.status,
    to: record.to,
  });
  if (header)
    return [`🦫 ${vibe}`, '', header, ...asPhoneTreeLines({ nodes })].join(
      '\n',
    );
  return asPhoneOutput({ vibe, root: 'phone.text set', nodes });
};

/**
 * .what = the qualified error header of a text the far end refused or failed; null for any other
 * .why = refused = the caller fixes aught (✋ ConstraintError, exit 2); faulted = the far end
 *        failed, and a resend may help (💥 MalfunctionError, exit 1)
 */
const asPhoneTextFateHeader = (input: {
  status: PhoneMailboxEntry['record']['status'];
  to: string;
}): string | null => {
  if (input.status === 'REFUSED')
    return `✋ ConstraintError: the text to ${input.to} was REFUSED`;
  if (input.status === 'FAULTED')
    return `💥 MalfunctionError: the text to ${input.to} FAULTED`;
  return null;
};

/**
 * .what = the status line of an adapter text, with its reason split into what and fix
 * .why = a refused text must show the fault and the fix apart, so the seat can act on the fix
 *
 * .note = a delivered text to a contact who can answer says where the answer lands and how to
 *         check the listener, so a seat that just sent knows to expect a reply, and where
 * .note = a refused or faulted text says the far end may lack the words, so the seat carries
 *         them in its report rather than lose the topic
 */
const asPhoneTextStatusNodeOfAdapter = (input: {
  status: PhoneMailboxEntry['record']['status'];
  reason: string | null;
  label: string;
  alias: string;
  isReplyHeard: boolean;
}): PhoneTreeNode => {
  if (input.status === 'DELIVERED')
    return {
      text: `status: DELIVERED → ${input.label}`,
      children: input.isReplyHeard
        ? [
            {
              text: `a reply in its thread lands in this pane; answer it with --re ${input.alias}`,
            },
            { text: 'the listener that hears it: rhx phone.daemon get' },
          ]
        : [],
    };
  const { what, fix } = asPhoneTextReasonParts({
    reason: input.reason ?? 'no reason was given',
  });
  const note =
    input.status === 'REFUSED'
      ? 'note: the far end does not have these words; carry them in your report'
      : 'note: the far end may not have these words; carry them in your report';
  return {
    text: `status: ${input.status}`,
    children: [
      { text: `why: ${what}` },
      ...(fix ? [{ text: `fix: ${fix}` }] : []),
      { text: note },
    ],
  };
};

/**
 * .what = what the adapter says of an address: its label ('slack dm to bert' · 'slack post in
 *         #releases'), and whether a reply from it can reach a seat
 * .why = a canonical address reads cold; the adapter names it in the terms of its own app, and
 *        alone knows whether a person stands behind it
 * .note = a stored `to` of an adapter text is an adapter's canonical address, so it is cast by
 *         its adapter alone, with no seat
 */
const asPhoneAdapterFactsOfAddress = (
  input: { raw: string },
  context: Pick<PhoneContext, 'adapters'>,
): { label: string; isReplyHeard: boolean } => {
  const { adapter, address } = asPhoneTargetOfAdapterFromInput(
    { raw: input.raw },
    context,
  );
  const isListener = adapter.receive !== null;
  const isPerson = adapter.contact?.hears({ address }) ?? false;
  return {
    label: adapter.label({ address }),
    isReplyHeard: isListener && isPerson,
  };
};
