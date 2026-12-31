import { spawnSync } from 'child_process';
import { MalfunctionError } from 'helpful-errors';

/**
 * .what = runs a shell skill by its path, under bash, and returns what it said
 * .why = one reusable way to invoke a skill in a test, with no network and no gh:
 *        the exit code and both streams, so a refusal is read as plainly as a pass
 * .note = the zone is pinned to UTC unless a caller names one: a skill that reads a day
 *         from a clock must give the same answer on every host (rule.require.hermetic-tests)
 * .note = color is off, by one order alone: jest sets FORCE_COLOR, and a node child given that
 *         beside NO_COLOR warns on stderr, which a test would read as the skill's own words
 * .note = a run that never began, or was ended by a signal, throws a MalfunctionError:
 *         it never reads as a skill that exited 1 on its own
 */
export const invokeSkillViaBash = (input: {
  skill: string;
  args: string[];
  cwd?: string;
  env?: Record<string, string>;
}): { stdout: string; stderr: string; exitCode: number } => {
  const result = spawnSync('bash', [input.skill, ...input.args], {
    cwd: input.cwd,
    env: {
      ...process.env,
      FORCE_COLOR: undefined,
      NO_COLOR: '1',
      TZ: 'UTC',
      ...input.env,
    },
  });
  if (result.error)
    throw new MalfunctionError('invokeSkillViaBash: spawn failed', {
      skill: input.skill,
      error: result.error.message,
    });
  if (result.status === null)
    throw new MalfunctionError('invokeSkillViaBash: run ended by a signal', {
      skill: input.skill,
      signal: result.signal,
    });
  return {
    stdout: String(result.stdout ?? ''),
    stderr: String(result.stderr ?? ''),
    exitCode: result.status,
  };
};
