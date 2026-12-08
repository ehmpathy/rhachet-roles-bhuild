import { asIsoDateStamp, toMilliseconds } from 'iso-time';
import { basename } from 'path';

import { asPhoneSerialShort } from '../address/asPhoneSerialShort';
import type { PhoneStopUnsaidWhy } from '../stop/asPhoneStopUnsaidWhy';
import { getCountOfPhoneSeatsQueued } from '../text/getCountOfPhoneSeatsQueued';
import type { PhoneSeatQueued } from '../text/getOnePhoneSeatQueued';
import { asPhoneSeatsUnsaidHeader } from './asPhoneSeatsUnsaidHeader';
import { asPhoneSeatUnsaidLine } from './asPhoneSeatUnsaidLine';
import {
  asPhoneTreeLines,
  PHONE_TREE_SPACER,
  type PhoneTreeNode,
} from './asPhoneTreeLines';

/**
 * .what = the why-not a stop prints when texts wait in its tree that it could not tell
 * .why = a stop that ends quiet while texts wait reads as "no texts"; this names how many wait,
 *        where, from whom, why the stop could not tell them, and the one move that fixes it
 * .note = a seat the stop guessed is shown counts and senders, never words, so a wrong guess can
 *         not read another seat's mail
 */
export const asPhoneTextsUnsaidAtStop = (input: {
  why: PhoneStopUnsaidWhy;
  treeDir: string;
  seats: Pick<PhoneSeatQueued, 'clone' | 'dir' | 'entries' | 'unreadable'>[];
  isOrphan: boolean;
  dirYours: string;
}): string => {
  const count = getCountOfPhoneSeatsQueued({ seats: input.seats });
  const header = asPhoneSeatsUnsaidHeader({
    count,
    countSeats: input.seats.length,
    isOrphan: input.isOrphan,
  });
  const nodes: PhoneTreeNode[] = [
    asNodeWhy({ why: input.why, treeDir: input.treeDir }),
    ...asNodesYou({ why: input.why }),
    {
      text: header.label,
      // a seat no live clone owns is named with its dir, since no clone will read it; a tree-wide
      //   count names the seats alone, and the cure names where yours is
      children: input.seats.map((seat) => ({
        text: asPhoneSeatUnsaidLine({ seat }),
        children: input.isOrphan ? [{ text: `${seat.dir}/` }] : [],
      })),
    },
    PHONE_TREE_SPACER,
    asNodeCure({
      why: input.why,
      seats: input.seats,
      count,
      dirYours: input.dirYours,
    }),
  ];
  return [header.title, ...asPhoneTreeLines({ nodes })].join('\n');
};

/**
 * .what = the `why:` line, one sense per cause
 * .why = a seat that can not tell why it was not told can not choose a cure; each cause reads its
 *        own way, so no two gaps look alike
 */
const asNodeWhy = (input: {
  why: PhoneStopUnsaidWhy;
  treeDir: string;
}): PhoneTreeNode => {
  const { why } = input;
  if (why.kind === 'no-serial')
    return {
      text: 'why: this shell carries no RHACHET_CLONE_SERIAL, so it names no seat',
    };
  if (why.kind === 'roster-slow')
    return {
      text: `why: the roster read gave up after ${toMilliseconds(why.timeout) / 1000}s (rhachet clone list too slow), so your seat is unnamed`,
    };
  if (why.kind === 'roster-failed')
    return { text: `why: ${why.line}, so your seat is unnamed` };
  if (why.kind === 'fault')
    return {
      text: `why: the stop hook faulted (${why.line}), so it told you naught`,
    };
  if (why.kind === 'absent')
    return {
      text: `why: the roster of ${basename(input.treeDir)} names no clone with serial ${asPhoneSerialShort(why)} (a stale shell, or a clone of another tree)`,
    };
  if (!why.stale)
    return {
      text: 'why: the roster names you no slug, so your mailbox key is your serial',
      children: [{ text: `you: ${why.you}` }],
    };
  return {
    text: "why: the roster names you no slug, so your mailbox key is your serial; your clone predates this tree's rhachet bundle, so it may run older code",
    children: [
      { text: `you: ${why.you}` },
      { text: `spawned: ${asIsoDateStamp(why.stale.spawnedAt)}` },
      {
        text: `bundle: ${asIsoDateStamp(why.stale.bundle.changedAt)} (${why.stale.bundle.path})`,
      },
    ],
  };
};

/**
 * .what = the `you:` line for a stop that knows its serial but not its seat
 * .why = a seat the roster could not place still learns which clone it is, so it can say so
 */
const asNodesYou = (input: { why: PhoneStopUnsaidWhy }): PhoneTreeNode[] => {
  const { why } = input;
  if (
    why.kind === 'absent' ||
    why.kind === 'roster-slow' ||
    why.kind === 'roster-failed'
  )
    return [{ text: `you: serial ${asPhoneSerialShort(why)}, seat unknown` }];
  return [];
};

/**
 * .what = the one move that ends the wait, as a runnable command
 * .why = a why-not that names no move leaves the seat to guess; one copy-paste line ends it
 */
const asNodeCure = (input: {
  why: PhoneStopUnsaidWhy;
  seats: { clone: string }[];
  count: number;
  dirYours: string;
}): PhoneTreeNode => {
  const { why } = input;
  if (why.kind === 'no-serial')
    return {
      text: 'if you are a clone, relaunch it so rhachet sets your serial',
      children: [{ text: 'rhx enroll claude --as @:<slug>' }],
    };
  if (why.kind === 'slugless') {
    // a seat can not relaunch itself mid-turn, so the cure names who runs it
    // a relaunch claims one seat, so it promises all only where one seat waits
    const seat = input.seats.length === 1 ? input.seats[0]?.clone : null;
    const all = (() => {
      if (input.count === 1) return 'it';
      if (input.count === 2) return 'both texts';
      return `all ${input.count} texts`;
    })();
    const told = seat ? all : 'the texts of the seat it claims';
    return {
      text: `cure, for your human or director: relaunch this seat with its slug, so the next stop tells ${told}`,
      children: [{ text: `rhx enroll claude --as @:${seat ?? '<slug>'}` }],
    };
  }
  // a serial the roster does not name never comes back with time, so a wait is no cure
  if (why.kind === 'absent')
    return {
      text: 'run the phone from the clone itself, in its own tree; see the roster',
      children: [{ text: 'rhx clone list' }],
    };
  return {
    text: 'read yours on disk now; a later stop of this session stays quiet',
    children: [{ text: `${input.dirYours}/` }],
  };
};
