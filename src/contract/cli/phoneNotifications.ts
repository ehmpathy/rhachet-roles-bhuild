/**
 * .what = cli entry point for phone notifications: the texts queued for this clone, told at its
 *         stop, or named with why they could not be
 * .why = the tree's daemon wakes a clone with each text; if the daemon has failed, a clone still
 *        learns of its texts the next time it stops, since its own stop hook tells it
 *
 * usage (the dispatcher role's onStop hook runs it; claude passes the Stop payload on stdin):
 *   phone.notifications get --when hook.onStop
 *
 * guarantee:
 *   - each QUEUED text for this seat is told (settled DELIVERED, printed to stderr, exit 2), named
 *     unsaid with a reason and a cure (exit 2), or left to a live daemon say this instant
 *   - the stop is silent (exit 0, no output) only when no text waits that this stop could tell or
 *     name: none queued, or each one the daemon's, or each why-not already named this session
 *   - a why-not blocks a stop at most once per (text, reason) per session, and never a stop claude
 *     already blocked (`stop_hook_active`), so the hook can not trap a seat
 *   - the roster read gives up at 20s, inside the hook's 30s budget, so a slow grove yields a
 *     why-not, never a killed hook
 *   - a fault of the hook's own with texts in the tree is a why-not too; with none, exit 0 silent;
 *     if the tree read faults as well, one line that names both faults, exit 0
 */
import type { IsoDuration } from 'iso-time';

import { asPhoneErrorHeadline } from '@src/domain.operations/phone/error/asPhoneErrorHeadline';
import { isErrorOfAnyRealm } from '@src/domain.operations/phone/error/isErrorOfAnyRealm';
import { getPhoneStopBudget } from '@src/domain.operations/phone/stop/getPhoneStopBudget';
import { setPhoneStopFaultReport } from '@src/domain.operations/phone/stop/setPhoneStopFaultReport';
import { setPhoneStopReport } from '@src/domain.operations/phone/stop/setPhoneStopReport';
import { setPhoneStopSettleLog } from '@src/domain.operations/phone/stop/setPhoneStopSettleLog';
import { getOneGitTreeDirOfCwd } from '@src/infra/git/getOneGitTreeDirOfCwd';

import { getPhoneContextFromEnv } from './phone/getPhoneContextFromEnv';
import { getPhoneStopPayloadFromStdin } from './phone/getPhoneStopPayloadFromStdin';

/**
 * .what = how long the stop may wait on the roster: cut from the hook's one budget
 */
const ROSTER_DEADLINE: IsoDuration = getPhoneStopBudget().rosterDeadline;

export const cliPhoneNotifications = async (): Promise<void> => {
  // a shell outside any tree has no mailbox; the stop proceeds in silence
  const treeDir = getOneGitTreeDirOfCwd();
  if (!treeDir) return;

  // read the stop's own facts: its session, and whether claude already blocked it once
  const log = (line: string) => console.error(line);
  const payload = await getPhoneStopPayloadFromStdin({
    log,
    stdin: process.stdin,
  });
  const context = {
    ...getPhoneContextFromEnv({
      env: process.env,
      roster: 'memo',
      rosterTimeout: ROSTER_DEADLINE,
    }),
    log,
  };

  // tell, or name why not; a fault of the hook's own names what waits
  // .note = every Error, of any realm, is caught on purpose: one that escaped would exit 1, which
  //         claude drops, so the stop would hide its texts. the catch names the fault in the
  //         why-not, or in the one line below. a throw that is not an Error is not a fault of
  //         ours to name, so it escapes loud
  const report = await setPhoneStopReport(
    {
      serial: process.env.RHACHET_CLONE_SERIAL || null,
      treeDir,
      session: payload.session,
      isStopAgain: payload.isStopAgain,
    },
    context,
  ).catch(async (error: unknown) => {
    if (!isErrorOfAnyRealm(error)) throw error;
    const line = asPhoneErrorHeadline({ error });
    return setPhoneStopFaultReport(
      {
        treeDir,
        line,
        session: payload.session,
        isStopAgain: payload.isStopAgain,
      },
      { log },
    ).catch(async (errorAgain: unknown) => {
      // the read of the tree failed too: name both faults in one line, never block on it
      // .note = an exit-0 stderr reaches no reader (hooks.dispatch and claude both drop it), so
      //         the line also lands in the tree's phone log, where a human can find it
      if (!isErrorOfAnyRealm(errorAgain)) throw errorAgain;
      const lineBoth = `💥 MalfunctionError: phone.notifications skipped: ${line}; the tree read faulted too: ${asPhoneErrorHeadline({ error: errorAgain })}`;
      log(lineBoth);
      await setPhoneStopSettleLog({ treeDir, lines: [lineBoth] }, { log });
      return { notice: null };
    });
  });
  if (!report.notice) return;

  // stderr with exit 2 is what a stop hook hands back to the clone to read
  console.error(report.notice);
  process.exitCode = 2;
};
