import { execFileSync } from 'child_process';
import { MalfunctionError } from 'helpful-errors';

import { asGitWorktreeDirsFromPorcelain } from './asGitWorktreeDirsFromPorcelain';

/**
 * .what = the dir of every worktree of this repo, the main checkout first
 * .why = a bulletin board serves every worktree of its repo, so a wake must find each of them
 *
 * .note = reads `git worktree list --porcelain` in the process cwd: git answers with the whole set
 *         from any dir of the repo, so no other cwd is owed
 * .note = a worktree git marks `prunable` (its dir is gone) is left out, since no seat can run there
 */
const getAllTreeDirs = (): string[] => {
  const raw = MalfunctionError.wrap(
    (): string =>
      execFileSync('git', ['worktree', 'list', '--porcelain'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }),
    { message: 'git worktree list failed', metadata: { cwd: process.cwd() } },
  )();
  return asGitWorktreeDirsFromPorcelain({ porcelain: raw });
};

export const sdkGitWorktree = { getAllTreeDirs };
export type SdkGitWorktree = typeof sdkGitWorktree;
