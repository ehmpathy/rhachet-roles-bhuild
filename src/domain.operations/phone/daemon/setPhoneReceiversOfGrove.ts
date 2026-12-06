import { toMilliseconds } from 'iso-time';

import { daoPhoneDaemonReceivers } from '@src/access/daos/daoPhoneDaemonReceivers';
import { daoPhoneDaemonRegistry } from '@src/access/daos/daoPhoneDaemonRegistry';

import type { PhoneAdapterAny } from '../adapters/PhoneAdapter';
import { isPhoneFaultAbsorbable } from '../isPhoneFaultAbsorbable';
import { setPhoneTextFromInboundOrRelay } from '../text/setPhoneTextFromInboundOrRelay';
import { asPhoneDaemonFaultText } from './asPhoneDaemonFaultText';
import { asPhoneReceiverRestReason } from './asPhoneReceiverRestReason';
import type {
  PhoneReceiverOne,
  PhoneReceiversLive,
} from './genPhoneReceiversLive';
import { getAllPhoneTreesOfReplySearch } from './getAllPhoneTreesOfReplySearch';
import { getOnePhoneDaemonBackoff } from './getOnePhoneDaemonBackoff';
import { getOnePhoneReceiveOfAdapter } from './getOnePhoneReceiveOfAdapter';
import { isPhoneReceiverAtRest } from './isPhoneReceiverAtRest';
import { isPhoneReceiverLive } from './isPhoneReceiverLive';
import type { PhoneDaemonContext } from './PhoneDaemonContext';

/**
 * .what = one pass of the receiver host: start each registered receiver not live and not at rest,
 *         rest each one that ended, and stop each one no longer registered
 * .why = the grove daemon is the one process an adapter's receiver plugs into (S16); a receiver
 *        that falls is restarted after a backoff, never given up on, and an `auth del` ends it
 *
 * .note = a receiver registered for an adapter with no `receive` is skipped: it keeps no daemon up
 * .note = each inbound text a receiver hands up is routed to the seat whose thread it answers, on
 *         this grove or relayed to the seat's own grove (define.phone-reply-relay)
 * .note = each start and each rest is written beside the receiver's registration (LIVE, or
 *         RESTING with why and fix), so `phone.daemon get` shows whether replies are heard
 * .note = returns whether any receiver with a `receive` is registered, since such a receiver keeps
 *         the daemon up past idle: a listener that exits when its trees go quiet would miss the
 *         inbound it exists for
 * .note = deliberate mutation: it updates `live` in place, the run loop's own memory of its
 *         sockets (genPhoneReceiversLive); a socket cannot be copied into a fresh record per pass
 */
export const setPhoneReceiversOfGrove = async (
  input: {
    daemonDir: string;
    adapters: Record<string, PhoneAdapterAny>;
    live: PhoneReceiversLive;
    nowMs: number;
  },
  context: PhoneDaemonContext,
): Promise<{ isAnyRegistered: boolean }> => {
  // read what should run; a bad file is named, never fatal
  const { receivers, unreadable } = await daoPhoneDaemonReceivers.getAll({
    daemonDir: input.daemonDir,
  });
  for (const path of unreadable)
    context.log(`receiver skipped, unreadable: ${path}`);
  // only a receiver whose adapter declares a receive is wanted
  const wanted = receivers.filter(
    (one) =>
      getOnePhoneReceiveOfAdapter({
        name: one.adapter,
        adapters: input.adapters,
      }) !== null,
  );
  const keysWanted = new Set(wanted.map((one) => asReceiverKey(one)));

  // stop each one no longer registered
  for (const key of Object.keys(input.live.byKey)) {
    if (keysWanted.has(key)) continue;
    const slot = { live: input.live.byKey[key] };
    delete input.live.byKey[key];
    delete input.live.rests[key];
    if (isPhoneReceiverLive(slot)) await slot.live.stop();
    context.log(`receiver stopped, no longer registered: ${key}`);
  }

  // rest each one that ended of its own accord, and say why for `phone.daemon get`
  for (const [key, live] of Object.entries(input.live.byKey)) {
    if (!live?.isEnded) continue;
    if (live.defect !== null) throw live.defect;
    delete input.live.byKey[key];
    setReceiverRest({ live: input.live, key, nowMs: input.nowMs });
    const receiver = wanted.find((one) => asReceiverKey(one) === key);
    if (receiver)
      await daoPhoneDaemonReceivers.setStatus({
        daemonDir: input.daemonDir,
        receiver,
        status: {
          status: 'RESTING',
          why: live.rest?.why ?? 'the socket closed; it opens again soon',
          fix: live.rest?.fix ?? null,
        },
      });
    context.log(
      `receiver ended; rests ${asRestText({ live: input.live, key })}: ${key}`,
    );
  }

  // start each one wanted, not live, and not at rest
  for (const receiver of wanted) {
    const key = asReceiverKey(receiver);
    if (input.live.byKey[key]) continue;
    if (
      isPhoneReceiverAtRest({
        rests: input.live.rests,
        key,
        nowMs: input.nowMs,
      })
    )
      continue;
    const receive = getOnePhoneReceiveOfAdapter({
      name: receiver.adapter,
      adapters: input.adapters,
    });
    if (!receive) continue;
    try {
      const started = await receive(
        {
          reach: receiver.reach,
          // the daemon names the trees a reply may answer, read fresh per text; text never reads its
          // layout. the replies roll keeps a quiet tree findable, so a late reply still lands
          onText: async ({ text }) => {
            const treeDirs = await getAllPhoneTreesOfReplySearch({
              daemonDir: input.daemonDir,
            });
            const landed = await setPhoneTextFromInboundOrRelay(
              { treeDirs, text },
              context,
            );

            // a reply into a tree that went quiet puts it back on the say roll, so it is said
            if (landed.outcome === 'ROUTED')
              await daoPhoneDaemonRegistry.findsert({
                daemonDir: input.daemonDir,
                treeDir: landed.treeDir,
              });
            // the seat is the `to` of the record it landed: the address the reply was sent to; a
            // relayed reply names the seat its own grove landed it on
            if (landed.outcome === 'ROUTED')
              return { seat: landed.entry.record.to };
            if (landed.outcome === 'RELAYED') return { seat: landed.seat };
            return { seat: null };
          },
        },
        context,
      );
      const entry: PhoneReceiverOne = {
        stop: started.stop,
        isEnded: false,
        defect: null,
        rest: null,
      };
      input.live.byKey[key] = entry;
      // .note = deliberate mutation: the next pass reads that it ended, and rests it; a defect is
      //         kept on the entry, since a throw here would escape as an unhandled rejection
      void started.done.then(
        () => {
          entry.isEnded = true;
        },
        (error: unknown) => {
          entry.isEnded = true;
          entry.rest = asPhoneReceiverRestReason({ error });
          if (!isPhoneFaultAbsorbable({ error })) entry.defect = error;
          context.log(
            `receiver fault: ${key}: ${asPhoneDaemonFaultText({ error })}`,
          );
        },
      );
      await daoPhoneDaemonReceivers.setStatus({
        daemonDir: input.daemonDir,
        receiver,
        status: { status: 'LIVE', why: null, fix: null },
      });
      context.log(`receiver started: ${key}`);
    } catch (error) {
      // a bulkhead on an allowlist: one receiver's system fault or named refusal must not end the
      // host that runs the others; it is logged with its stack, and rests by backoff. any other
      // throw is a defect in the receiver, and fails loud
      if (!isPhoneFaultAbsorbable({ error })) throw error;
      setReceiverRest({ live: input.live, key, nowMs: input.nowMs });
      await daoPhoneDaemonReceivers.setStatus({
        daemonDir: input.daemonDir,
        receiver,
        status: { status: 'RESTING', ...asPhoneReceiverRestReason({ error }) },
      });
      context.log(
        `receiver start fault; rests ${asRestText({ live: input.live, key })}: ${key}: ${asPhoneDaemonFaultText({ error })}`,
      );
    }
  }

  return { isAnyRegistered: wanted.length > 0 };
};

/**
 * .what = the key a receiver is known by in the host's memory: its adapter and its reach
 * .why = one adapter may listen on several reaches; each one starts, rests, and stops apart
 */
const asReceiverKey = (input: { adapter: string; reach: string }): string =>
  `${input.adapter} ${input.reach}`;

/**
 * .what = counts one more fault, and sets the rest that follows it
 * .why = each fault lengthens the backoff, so a receiver that keeps falls never spins hot
 */
const setReceiverRest = (input: {
  live: PhoneReceiversLive;
  key: string;
  nowMs: number;
}): void => {
  const faults = (input.live.rests[input.key]?.faults ?? 0) + 1;
  const restMs = toMilliseconds(getOnePhoneDaemonBackoff({ faults }));
  input.live.rests[input.key] = { faults, untilMs: input.nowMs + restMs };
};

/**
 * .what = the fault count of a receiver, as text for a log line
 * .why = a log line of a rest shows how deep in backoff the receiver is
 */
const asRestText = (input: { live: PhoneReceiversLive; key: string }): string =>
  `${input.live.rests[input.key]?.faults ?? 0} fault(s)`;
