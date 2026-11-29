import { genDirSelfIgnored } from '@src/infra/fs/genDirSelfIgnored';

/**
 * .what = findsert the lock dir and its self-ignore
 * .why = the lock file carries a lease clock (`expiresAtMse`), and a crashed drain leaves it on
 *        disk; a lock is a moment's mutual exclusion, with no sense once the moment ends, so git
 *        should never see it, whether the drain exited clean or crashed
 *        (rule.forbid.timestamps-in-tracked-files)
 *
 * .note = findsert, like the dispatcher's `findsert_meter_dir`: an extant `.gitignore` is kept,
 *         so a human's edit is never overwritten
 */
export const genRadioLockDirIgnore = (input: { dir: string }): void =>
  genDirSelfIgnored({ dir: input.dir });
