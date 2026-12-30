/**
 * .what = clamps on the `--help` of the verbs this work ships
 *
 * .why  = `--help` is the contract a human reads before any other verb
 *         (rule.require.help-on-demand), so a help that drops a flag or truncates
 *         must show in review. each verb is run by `bash <file>`, so the clamp
 *         stands even before a human sets the exec bit
 */
import { spawnSync } from 'child_process';
import { join } from 'path';
import { given, then, when } from 'test-fns';

const DIR_SKILLS = __dirname;
const DIR_DIRECTOR = join(__dirname, '..', '..', 'director', 'skills');

const VERBS = [
  { slug: 'git.crew.stow', path: join(DIR_SKILLS, 'git.crew.stow.sh') },
  { slug: 'git.crew.resume', path: join(DIR_SKILLS, 'git.crew.resume.sh') },
  {
    slug: 'git.crew.directive',
    path: join(DIR_SKILLS, 'git.crew.directive.sh'),
  },
  {
    slug: 'git.crew.stow.timer',
    path: join(DIR_SKILLS, 'git.crew.stow.timer.sh'),
  },
  { slug: 'directive.budget', path: join(DIR_DIRECTOR, 'directive.budget.sh') },
  { slug: 'git.tree.behavior', path: join(DIR_SKILLS, 'git.tree.behavior.sh') },
];

describe('git.crew help', () => {
  VERBS.forEach((verb) => {
    given(`[case1] ${verb.slug}`, () => {
      when('[t0] --help is asked', () => {
        const ran = spawnSync('bash', [verb.path, '--help'], {
          env: { ...process.env, NO_COLOR: '1' },
          timeout: 20_000,
        });
        const stdout = ran.stdout.toString();

        then('it exits 0 and prints a usage block', () => {
          expect(ran.status).toEqual(0);
          expect(stdout).toContain('usage');
        });
        then('the help keeps its shape', () => {
          expect(stdout).toMatchSnapshot();
        });
      });
    });
  });
});
