import { basename } from 'path';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { isPhoneAddressInTreeOf } from '../address/isPhoneAddressInTreeOf';
import { PHONE_EXCHANGE_SPANS } from '../exchange/PHONE_EXCHANGE_SPANS';
import { asPhoneTextAlias } from '../text/asPhoneTextAlias';
import { asPhoneTextArrow } from '../text/asPhoneTextArrow';
import { asPhoneTextSpoolGrove } from '../text/asPhoneTextSpoolGrove';
import type { PhoneTextReceiptSeen } from '../text/getAllPhoneTextReceipts';
import { isPhoneTextQueuedIn } from '../text/isPhoneTextQueuedIn';
import { asPhoneOutput } from './asPhoneOutput';
import { asPhoneReachAgeWords } from './asPhoneReachAgeWords';
import type { PhoneTreeNode } from './asPhoneTreeLines';

/**
 * .what = the output of `phone.text get`: this clone's thread, one node per text, in write order
 * .why = the mailbox is the audit trail; each line names the text, the other party, the
 *        direction, the status and why it waits, and the words beneath
 * .note = a text held for this clone with no live daemon in its tree would wait in silence; the
 *         thread then ends with a line that says the daemon is down, and names the cure
 */
export const asPhoneTextGetOutput = (input: {
  entries: PhoneMailboxEntry[];
  unreadable: { path: string; reason: string }[];
  daemon: 'LIVE' | 'DOWN';
  self: string;
  reachAges: Record<string, number | null>;
  receipts: Record<string, PhoneTextReceiptSeen>;
}): string => {
  // name whose thread this is, as `phone.contacts get` does
  const nodeSelf: PhoneTreeNode = { text: `you: ${input.self}` };

  // a record this clone can not read is named, never hidden from the trail
  const nodesUnreadable: PhoneTreeNode[] =
    input.unreadable.length > 0
      ? [
          {
            text: `${input.unreadable.length} unreadable, skipped`,
            children: [
              ...input.unreadable.map((bad) => ({
                text: `${basename(bad.path)}: ${bad.reason}`,
              })),
              {
                text: 'a torn write, or a newer rhachet-roles-bhuild; upgrade, else ask who wrote it',
              },
            ],
          },
        ]
      : [];

  if (input.entries.length === 0 && nodesUnreadable.length > 0)
    return asPhoneOutput({
      vibe: "here's the thread",
      root: 'phone.text get',
      nodes: [nodeSelf, ...nodesUnreadable],
    });
  if (input.entries.length === 0)
    return asPhoneOutput({
      vibe: 'the pond is still',
      root: 'phone.text get',
      nodes: [nodeSelf, { text: '(no texts yet)' }],
    });

  // align the status column across every line
  const heads = input.entries.map(
    (entry) =>
      `${asPhoneTextAlias({ uuid: entry.record.uuid })} ${asPhoneTextArrow({ record: entry.record })}`,
  );
  const width = Math.max(...heads.map((head) => head.length));
  const nodes: PhoneTreeNode[] = input.entries.map((entry, index) => {
    const record = entry.record;
    const receipt = input.receipts[record.uuid] ?? null;
    const reasonShown = receipt ? asReceiptWords({ receipt }) : record.reason;
    const tags = [
      record.status,
      ...(reasonShown ? [reasonShown] : []),
      ...(record.re ? [`re ${asPhoneTextAlias({ uuid: record.re })}`] : []),
    ].join(' · ');
    return {
      text: `${heads[index]!.padEnd(width)}   ${tags}`,
      children: [
        ...record.what.split('\n').map((line) => ({ text: line })),
        ...(receipt && receipt.answer !== 'OFFERED'
          ? []
          : asSpoolNodes({ record, reachAges: input.reachAges })),
      ],
    };
  });
  // a QUEUED text this tree's daemon must say, with no daemon here: say so, and name the cure.
  // a text held for this clone waits on it; so does one this clone sent to a seat in its own tree
  const isQueuedInForSelf = input.entries.some((entry) =>
    isPhoneTextQueuedIn(entry),
  );
  const isQueuedOutInTree = input.entries.some(
    (entry) =>
      entry.record.way === 'out' &&
      entry.record.status === 'QUEUED' &&
      isPhoneAddressInTreeOf({ address: entry.record.to, of: input.self }),
  );
  const nodesDaemon: PhoneTreeNode[] =
    input.daemon === 'DOWN' && (isQueuedInForSelf || isQueuedOutInTree)
      ? [
          {
            text: isQueuedInForSelf
              ? 'daemon: DOWN — the texts held for you wait for it, or for your next stop'
              : 'daemon: DOWN — the QUEUED texts to this tree wait for it',
            children: [{ text: 'start it: rhx phone.daemon set' }],
          },
        ]
      : [];
  return asPhoneOutput({
    vibe: "here's the thread",
    root: 'phone.text get',
    nodes: [nodeSelf, ...nodes, ...nodesUnreadable, ...nodesDaemon],
  });
};

/**
 * .what = the age past which a laptop is named away: its tether has missed two heartbeats (Q6)
 * .why = the grove reader touches the reach marker each heartbeat while the tether lives (i009);
 *        one missed beat is a slow grove, two are a tether gone, and the cure is then worth a line
 * .note = derived from the exchange's own span, so a retune of the heartbeat moves it too
 */
const REACH_QUIET_SECONDS = (2 * PHONE_EXCHANGE_SPANS.heartbeatMs) / 1000;

/**
 * .what = the line under a spooled text: how long ago its laptop last reached this grove, and the
 *         cure once that laptop has stayed away (case=4)
 * .why = a spooled text can wait with no fault while its laptop sleeps; the sender can tell a
 *        sleep of a minute from an exchange that never came back only by that age
 */
const asSpoolNodes = (input: {
  record: Pick<PhoneTextRecord, 'way' | 'status' | 'reason' | 'to'>;
  reachAges: Record<string, number | null>;
}): PhoneTreeNode[] => {
  const grove = asPhoneTextSpoolGrove({ record: input.record });
  if (grove === null || !(grove in input.reachAges)) return [];
  const cure = `on ${grove}: rhx phone.daemon set`;
  const seconds = input.reachAges[grove] ?? null;
  if (seconds === null)
    return [{ text: `${grove} has never reached this grove; ${cure}` }];
  const age = `${grove} last reached this grove ${asPhoneReachAgeWords({ seconds })} ago`;
  if (seconds <= REACH_QUIET_SECONDS) return [{ text: age }];
  return [{ text: `${age}; if it stays away, ${cure}` }];
};

/**
 * .what = the words that replace a spooled text's reason once its laptop answered (i014)
 */
const asReceiptWords = (input: { receipt: PhoneTextReceiptSeen }): string => {
  if (input.receipt.answer === 'OFFERED')
    return `offered to ${input.receipt.offeredTo}, which has not answered yet; no longer withdrawable`;
  if (input.receipt.answer === 'UNREADABLE')
    return `taken by ${input.receipt.takenBy}; this grove can not read its receipt: ${input.receipt.cause}; to read it: rhx set.package.upgrade rhachet-roles-bhuild`;
  const age = `${asPhoneReachAgeWords({ seconds: input.receipt.seconds })} ago`;
  if (input.receipt.answer === 'KEPT')
    return `taken by ${input.receipt.takenBy} ${age}`;
  return `refused by ${input.receipt.takenBy} ${age}: ${input.receipt.reason ?? 'no reason given'}`;
};
