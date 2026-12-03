import type { IsoDuration } from 'iso-time';

/**
 * .what = the repo slug this package ships its roles under
 * .why  = every hook command names it; one constant, so no literal drifts
 */
export const REPO_SLUG_OF_PACKAGE = 'bhuild';

/**
 * .what = a brain hook that runs one skill of one role of this package
 * .why  = each role hook shares one command shape; one builder holds it
 */
export const asRoleSkillHook = (input: {
  role: string;
  skill: string;
  args: readonly string[];
}): { command: string; timeout: IsoDuration } => ({
  command: [
    `./node_modules/.bin/rhachet run --repo ${REPO_SLUG_OF_PACKAGE}`,
    `--role ${input.role}`,
    `--skill ${input.skill}`,
    ...input.args,
  ].join(' '),
  timeout: 'PT10S',
});
