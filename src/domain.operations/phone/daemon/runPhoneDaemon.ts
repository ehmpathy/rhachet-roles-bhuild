import { promises as fs } from 'fs';
import {
  type IsoDuration,
  now,
  sleep,
  toMilliseconds,
  toMillisecondsSinceEpoch,
} from 'iso-time';
import { basename } from 'path';

import { daoPhoneDaemon } from '@src/access/daos/daoPhoneDaemon';
import { daoPhoneDaemonRegistry } from '@src/access/daos/daoPhoneDaemonRegistry';
import { daoPhoneMailbox } from '@src/access/daos/daoPhoneMailbox';
import { asErrorCode } from '@src/infra/errors/asErrorCode';
import { genProcessStopHandlers } from '@src/infra/process/genProcessStopHandlers';

import type { PhoneAdapterAny } from '../adapters/PhoneAdapter';
import { isPhoneFaultAbsorbable } from '../isPhoneFaultAbsorbable';
import type { PhoneContext } from '../PhoneContext';
import { isPhoneTextQueuedIn } from '../text/isPhoneTextQueuedIn';
import { asPhoneDaemonFaultText } from './asPhoneDaemonFaultText';
import { delPhoneReceiversOfGrove } from './delPhoneReceiversOfGrove';
import { genPhoneReceiversLive } from './genPhoneReceiversLive';
import { getOnePhoneDaemonBackoff } from './getOnePhoneDaemonBackoff';
import { isPhoneTreeQuietPastIdle } from './isPhoneTreeQuietPastIdle';
import type { PhoneDaemonContext } from './PhoneDaemonContext';
import { setPhoneDeliveriesOfTree } from './setPhoneDeliveriesOfTree';
import { setPhoneReceiversOfGrove } from './setPhoneReceiversOfGrove';

/**
 * .what = what the grove daemon tracks of each tree it serves, in memory: when it last had a
 *         QUEUED text, and how many passes in sequence threw
 */
interface PhoneTreeTrack {
  busyAtMs: number;
  faults: number;
  restUntilMs: number;
}

/**
 * .what = a tree's track, or a fresh one where the daemon has none yet
 * .why = a tree seen for the first time counts as busy now, so its idle span starts at its
 *        register; it has no faults and no rest
 */
const getOnePhoneTreeTrack = (input: {
  track: PhoneTreeTrack | undefined;
  nowMs: number;
}): PhoneTreeTrack =>
  input.track ?? { busyAtMs: input.nowMs, faults: 0, restUntilMs: 0 };

/**
 * .what = the grove daemon's loop: claim the lock, pass over every registered tree and receiver
 *         each tick, release the lock when idle, stopped, or its dir is gone
 * .why = one daemon per grove says every text that lands in any inbox on the grove, and hosts each
 *        adapter's receiver. a tick forks naught; only a `clone say` forks, once per text
 *
 * .note = `tick` is the poll span and `idleExit` the quiet span after which a tree drops out of the
 *         registry (F15); the cli has their values, so a test can run the loop to idle in a moment
 * .note = a pass over one tree that throws is that tree's fault alone: it is logged with its
 *         stack, the tree rests by backoff, and the pass goes on to the next tree. the texts stay
 *         QUEUED on disk; none is lost. a clean pass resets the tree's count
 * .note = a tree drops out only once it is quiet past `idleExit`; after its drop the inbox is read
 *         once more, and a text that landed in between registers it again, so no text is left
 *         with no daemon to say it
 * .note = the daemon exits once no tree is registered and no receiver is: the lock is released
 *         FIRST, then the registry is read once more. a tree registered before the release is seen
 *         here and the lock is reclaimed; one registered after it finds no live daemon, so its
 *         sender starts one
 * .note = the grove dir gone (its HOME removed) ends the daemon within a tick, so a test's temp
 *         HOME removal is itself a stop
 */
export const runPhoneDaemon = async (
  input: {
    daemonDir: string;
    version: string;
    adapters: Record<string, PhoneAdapterAny>;
    tick: IsoDuration;
    idleExit: IsoDuration;
  },
  context: PhoneContext,
): Promise<{ outcome: 'idle' | 'stopped' | 'lock-held' | 'gone' }> => {
  const pid = process.pid;
  // a log line is diagnostic: a failed append is reported on stderr (the grove log via the
  // detached spawn), never left as an unhandled rejection that would kill delivery
  const log = (line: string): void =>
    void daoPhoneDaemon
      .setLogLine({
        daemonDir: input.daemonDir,
        line: `[${pid}] ${line}`,
        ifDirAbsent: 'skip',
      })
      .catch((error: unknown) =>
        console.error(
          `💥 MalfunctionError: phone daemon log append failed: ${String(error)}`,
        ),
      );
  const contextOfDaemon: PhoneDaemonContext = { ...context, log };

  // claim the lock, or leave the grove to the daemon that owns it
  const isClaimed = await daoPhoneDaemon.gen({
    daemonDir: input.daemonDir,
    pid,
    version: input.version,
  });
  if (!isClaimed) {
    log('another daemon owns the lock; exit');
    return { outcome: 'lock-held' };
  }
  log(`lock claimed, version ${input.version}; ticks begin`);

  // read a stop signal at the next loop turn
  const signal = { isStopped: false }; // .note = deliberate mutation: set by the signal handler
  const { delHandlers } = genProcessStopHandlers({
    onStop: () => {
      signal.isStopped = true;
    },
  });

  // .note = deliberate mutation: the daemon's memory of each tree and each live receiver
  const tracks: Record<string, PhoneTreeTrack | undefined> = {};
  const receivers = genPhoneReceiversLive();

  try {
    while (true) {
      // the grove dir gone ends the daemon
      if (!(await isDirPresent({ dir: input.daemonDir }))) {
        log('grove dir gone; exit');
        return { outcome: 'gone' };
      }

      // one pass over every tree, then every receiver
      await setPhoneTreesPass({ ...input, tracks, signal }, contextOfDaemon);
      const { isAnyRegistered } = await setPhoneReceiversOfGrove(
        {
          daemonDir: input.daemonDir,
          adapters: input.adapters,
          live: receivers,
          nowMs: toMillisecondsSinceEpoch(now()),
        },
        contextOfDaemon,
      );
      if (signal.isStopped) {
        log('stopped; lock released');
        return { outcome: 'stopped' };
      }

      // a dir removed mid-pass reads as an empty registry; that is gone, never idle
      if (!(await isDirPresent({ dir: input.daemonDir }))) {
        log('grove dir gone; exit');
        return { outcome: 'gone' };
      }

      // idle once no tree and no receiver remain: release the lock, or reclaim it for a late tree
      const isIdle = await isPhoneGroveIdle({
        isAnyRegistered,
        daemonDir: input.daemonDir,
      });
      if (isIdle) {
        const { exit } = await setPhoneDaemonIdle(
          { daemonDir: input.daemonDir, pid, version: input.version },
          contextOfDaemon,
        );
        if (exit) return { outcome: exit };
        continue;
      }
      await sleep(input.tick);
    }
  } finally {
    // a crash releases the lock and ends each receiver too; a no-op when this pid no longer owns it
    delHandlers();
    await delPhoneReceiversOfGrove({ live: receivers });
    await daoPhoneDaemon.del({ daemonDir: input.daemonDir, pid });
  }
};

/**
 * .what = an idle daemon releases its lock, then reads the registry once more
 * .why = a tree may register in the gap; the daemon then reclaims its lock, or leaves the tree to
 *        the daemon that claimed it first. exit is null when it reclaimed and serves on
 */
const setPhoneDaemonIdle = async (
  input: { daemonDir: string; pid: number; version: string },
  context: PhoneDaemonContext,
): Promise<{ exit: 'idle' | 'lock-held' | null }> => {
  await daoPhoneDaemon.del({ daemonDir: input.daemonDir, pid: input.pid });
  const treesLate = await daoPhoneDaemonRegistry.getAll({
    daemonDir: input.daemonDir,
  });
  if (treesLate.length === 0) {
    context.log('idle; lock released');
    return { exit: 'idle' };
  }

  // a tree registered as the daemon went idle: reclaim, or leave it to the daemon that did
  const isReclaimed = await daoPhoneDaemon.gen(input);
  if (!isReclaimed) {
    context.log('a tree registered at idle; another daemon owns it; exit');
    return { exit: 'lock-held' };
  }
  context.log('a tree registered at idle; lock reclaimed');
  return { exit: null };
};

/**
 * .what = one pass over every registered tree: drop a tree whose dir is gone, skip one at rest,
 *         say each QUEUED text in the rest, and drop one quiet past the idle span
 * .why = one grove daemon serves every tree on the grove; a pass is its unit of work, so one
 *        tree's fault or rest never stalls the others
 * .note = deliberate mutation: it updates `tracks` in place, the run loop's own memory of each
 *         tree (see runPhoneDaemon); never a caller's record
 */
const setPhoneTreesPass = async (
  input: {
    daemonDir: string;
    idleExit: IsoDuration;
    tracks: Record<string, PhoneTreeTrack | undefined>;
    signal: { isStopped: boolean };
  },
  context: PhoneDaemonContext,
): Promise<void> => {
  const trees = await daoPhoneDaemonRegistry.getAll({
    daemonDir: input.daemonDir,
  });
  for (const treeDir of trees) {
    if (input.signal.isStopped) return;
    const nowMs = toMillisecondsSinceEpoch(now());

    // a tree whose dir is gone needs no daemon
    if (!(await isDirPresent({ dir: treeDir }))) {
      await daoPhoneDaemonRegistry.del({ daemonDir: input.daemonDir, treeDir });
      delete input.tracks[treeDir];
      context.log(`tree dropped, its dir is gone: ${treeDir}`);
      continue;
    }

    // the tree's track, or a fresh one for a tree seen for the first time
    const track = getOnePhoneTreeTrack({ track: input.tracks[treeDir], nowMs });
    input.tracks[treeDir] = track;
    if (track.restUntilMs > nowMs) continue;

    // say each QUEUED text, and read whether the tree is quiet after; a throw is this tree's alone
    const pass = await setPhoneTreePassSafe(
      { treeDir, signal: input.signal },
      context,
    );
    if (pass.fault) {
      track.faults += 1;
      const restMs = toMilliseconds(
        getOnePhoneDaemonBackoff({ faults: track.faults }),
      );
      track.restUntilMs = nowMs + restMs;
      context.log(
        `tree fault ${track.faults}, rests ${restMs}ms: ${treeDir}: ${pass.fault}`,
      );
    }
    if (!pass.fault) track.faults = 0;
    if (pass.isQuiet === false) track.busyAtMs = nowMs;

    // a tree quiet past the idle span drops out; a text that landed meanwhile registers it again
    const isQuietLong = isPhoneTreeQuietPastIdle({
      isQuiet: pass.isQuiet,
      busyAtMs: track.busyAtMs,
      nowMs,
      idleExit: input.idleExit,
    });
    if (!isQuietLong) continue;
    await daoPhoneDaemonRegistry.del({ daemonDir: input.daemonDir, treeDir });
    const isQuietAfter = await isMailboxQuietSafe({ treeDir });
    if (isQuietAfter === false) {
      await daoPhoneDaemonRegistry.findsert({
        daemonDir: input.daemonDir,
        treeDir,
      });
      track.busyAtMs = nowMs;
      context.log(`tree kept, a text landed as it went quiet: ${treeDir}`);
      continue;
    }
    delete input.tracks[treeDir];
    context.log(`tree dropped, quiet: ${treeDir}`);
  }
};

/**
 * .what = one tree's deliveries, then whether it is quiet; a throw comes back as a fault line
 * .why = a bulkhead per tree: one broken tree is logged and rested, and the pass goes on to the rest
 * .note = isQuiet is null when the inbox could not be read; such a tree never counts as busy, so a
 *         broken tree drops out once its idle span passes and keeps no daemon up for good
 */
const setPhoneTreePassSafe = async (
  input: { treeDir: string; signal: { isStopped: boolean } },
  context: PhoneDaemonContext,
): Promise<{ fault: string | null; isQuiet: boolean | null }> => {
  try {
    await setPhoneDeliveriesOfTree(
      {
        treeDir: input.treeDir,
        treeSelf: basename(input.treeDir),
        state: input.signal,
      },
      context,
    );
  } catch (error) {
    // a bulkhead on an allowlist: one grove daemon serves every tree, so one tree's system fault or
    // named refusal must not stop the rest; it is logged with its stack, and the tree rests by
    // backoff. any other throw is a defect in the daemon, and fails loud
    if (!isPhoneFaultAbsorbable({ error })) throw error;
    return {
      fault: asPhoneDaemonFaultText({ error }),
      isQuiet: await isMailboxQuietSafe({ treeDir: input.treeDir }),
    };
  }
  return {
    fault: null,
    isQuiet: await isMailboxQuietSafe({ treeDir: input.treeDir }),
  };
};

/**
 * .what = does no mailbox in the tree have a QUEUED `in` text; null when the tree can not be read
 * .why = a quiet tree drops out after its idle span, so the daemon can exit once all are quiet
 */
const isMailboxQuietSafe = async (input: {
  treeDir: string;
}): Promise<boolean | null> => {
  try {
    const clones = await daoPhoneMailbox.getAllMailboxClones(input);
    for (const clone of clones) {
      const { entries } = await daoPhoneMailbox.getAllReadable({
        treeDir: input.treeDir,
        clone,
      });
      if (entries.some((entry) => isPhoneTextQueuedIn(entry))) return false;
    }
    return true;
  } catch (error) {
    // an fs fault on the inbox is the tree's, reported by the pass that threw on it; any other
    // throw is a defect in the daemon, and fails loud
    if (asErrorCode({ error }) === null) throw error;
    return null;
  }
};

/**
 * .what = is the grove idle: no receiver registered, and no tree registered
 * .why = the daemon may release its lock only when it serves naught; the registry is read last,
 *        so a tree that registered mid-pass keeps it awake
 */
const isPhoneGroveIdle = async (input: {
  isAnyRegistered: boolean;
  daemonDir: string;
}): Promise<boolean> => {
  if (input.isAnyRegistered) return false;
  const trees = await daoPhoneDaemonRegistry.getAll({
    daemonDir: input.daemonDir,
  });
  return trees.length === 0;
};

/**
 * .what = does this dir still exist
 * .why = a grove dir removed mid-pass reads as an empty registry; this tells gone from idle
 */
const isDirPresent = async (input: { dir: string }): Promise<boolean> =>
  fs.stat(input.dir).then(
    () => true,
    (error: unknown) => {
      if (asErrorCode({ error }) === 'ENOENT') return false;
      throw error;
    },
  );
