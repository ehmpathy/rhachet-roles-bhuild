import { basename } from 'path';

import type { PhoneDaemonLock } from '@src/access/daos/daoPhoneDaemon';
import type {
  PhoneDaemonReceiver,
  PhoneDaemonReceiverStatus,
} from '@src/access/daos/daoPhoneDaemonReceivers';

import { asPhoneOutput } from './asPhoneOutput';
import type { PhoneTreeNode } from './asPhoneTreeLines';

/**
 * .what = the `phone.daemon get` output: whether the grove's daemon swims, its pid and version,
 *         each tree it serves by name, each receiver and whether it listens, and its log
 * .why = a seat must see at once whether the daemon runs, what it serves, how to start it, and
 *        whether a human's replies are heard; a receiver that rests names why, and the fix
 */
export const asPhoneDaemonGetOutput = (input: {
  lock: PhoneDaemonLock | null;
  logPath: string;
  grove: string;
  treeDirs: string[];
  receivers: {
    receiver: PhoneDaemonReceiver;
    status: PhoneDaemonReceiverStatus | null;
  }[];
}): string => {
  // a live daemon names its pid, its release, and the trees it serves
  if (input.lock?.state === 'LIVE')
    return asPhoneOutput({
      vibe: 'the daemon swims',
      root: 'phone.daemon',
      nodes: [
        { text: `grove: ${input.grove}` },
        { text: 'state: LIVE' },
        { text: `pid: ${input.lock.pid ?? 'unknown'}` },
        { text: `version: ${input.lock.version ?? 'unknown'}` },
        {
          text: `trees: ${input.treeDirs.length} registered`,
          children: input.treeDirs.map((treeDir) => ({
            text: basename(treeDir),
          })),
        },
        ...asReceiversNodes({ receivers: input.receivers, isDaemonLive: true }),
        { text: `log: ${input.logPath}` },
      ],
    });

  // else it rests, and the start command is named
  return asPhoneOutput({
    vibe: 'the daemon rests',
    root: 'phone.daemon',
    nodes: [
      { text: `grove: ${input.grove}` },
      { text: 'state: DOWN' },
      { text: 'start it: rhx phone.daemon set' },
      ...asReceiversNodes({ receivers: input.receivers, isDaemonLive: false }),
      { text: `log: ${input.logPath}` },
    ],
  });
};

/**
 * .what = the receivers node: each reach the daemon listens on, and whether a reply there is heard
 * .why = a receiver that rests drops no send, so this line is the one signal that tells a human
 *        his replies go unheard; it names why, and the fix
 * .note = no receiver registered → no node: a grove with no inbound leg has naught to report
 */
const asReceiversNodes = (input: {
  receivers: {
    receiver: PhoneDaemonReceiver;
    status: PhoneDaemonReceiverStatus | null;
  }[];
  isDaemonLive: boolean;
}): PhoneTreeNode[] => {
  if (input.receivers.length === 0) return [];
  return [
    {
      text: `receivers: ${input.receivers.length} registered`,
      children: input.receivers.map((one) => ({
        text: `${one.receiver.reach}: ${asReceiverStatusText({ status: one.status, isDaemonLive: input.isDaemonLive })}`,
        children: asReceiverReasonNodes({
          status: one.status,
          isDaemonLive: input.isDaemonLive,
        }),
      })),
    },
  ];
};

/**
 * .what = one receiver's status as one word phrase
 * .why = a down daemon hears naught, whatever its last status said
 */
const asReceiverStatusText = (input: {
  status: PhoneDaemonReceiverStatus | null;
  isDaemonLive: boolean;
}): string => {
  if (!input.isDaemonLive) return 'not heard; the daemon is down';
  if (!input.status) return 'not yet started';
  if (input.status.status === 'LIVE') return 'replies heard';
  return 'RESTING; replies not heard';
};

/**
 * .what = why a receiver rests, and the fix, as child nodes; none when it listens or the daemon is down
 */
const asReceiverReasonNodes = (input: {
  status: PhoneDaemonReceiverStatus | null;
  isDaemonLive: boolean;
}): PhoneTreeNode[] => {
  if (!input.isDaemonLive) return [];
  if (input.status?.status !== 'RESTING') return [];
  return [
    ...(input.status.why ? [{ text: `why: ${input.status.why}` }] : []),
    ...(input.status.fix ? [{ text: `fix: ${input.status.fix}` }] : []),
  ];
};
