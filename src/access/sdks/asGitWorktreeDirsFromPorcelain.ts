/**
 * .what = the dir of each live worktree named in `git worktree list --porcelain` output, in order
 * .why = the porcelain format is one blank-line-fenced block per worktree; its `worktree <dir>`
 *        line names it, and a `prunable` line marks a worktree whose dir is gone
 *
 * .note = a prunable worktree is left out, since no seat can run where no dir is
 */
export const asGitWorktreeDirsFromPorcelain = (input: {
  porcelain: string;
}): string[] =>
  input.porcelain.split('\n\n').flatMap((block) => {
    const lines = block.split('\n');
    if (lines.some((line) => line.startsWith('prunable'))) return [];
    const head = lines.find((line) => line.startsWith('worktree '));
    return head ? [head.slice('worktree '.length)] : [];
  });
