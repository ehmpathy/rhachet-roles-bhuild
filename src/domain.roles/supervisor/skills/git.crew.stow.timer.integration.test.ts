/**
 * .what = clamps on the stow timer text: a human installs it, a clone cannot
 *
 * .why  = the crew must never install a unit (vision case 15). the skill only
 *         prints; `set` is refused for a caller with no terminal
 */

import { given, then, useThen, when } from 'test-fns';

import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const SKILL = join(__dirname, 'git.crew.stow.timer.sh');

const run = (args: string[], input?: { human: boolean }) => {
  const result = spawnSync('bash', [SKILL, ...args], {
    env: { ...process.env, __I_AM_HUMAN: input?.human ? 'true' : '' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return {
    status: result.status,
    stdout: result.stdout.toString(),
    stderr: result.stderr.toString(),
  };
};

describe('git.crew.stow.timer', () => {
  given('[case1] a caller reads the timer', () => {
    when('[t0] get', () => {
      const result = useThen('get runs', async () => run(['get']));
      then(
        'it prints the service, the timer, and the one install command',
        () => {
          expect(result.status).toEqual(0);
          expect(result.stdout).toContain('crew.stow.service');
          expect(result.stdout).toContain('crew.stow.timer');
          expect(result.stdout).toContain('OnCalendar=*:0/5');
          expect(result.stdout).toContain('systemctl --user daemon-reload');
          expect(result.stdout).toMatchSnapshot();
        },
      );
    });
  });

  given('[case2] a caller with no terminal', () => {
    when('[t0] set', () => {
      const result = useThen('set runs', async () => run(['set']));
      then('it is refused with exit 2 and installs no unit', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain('a human must run it at a terminal');
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case3] a human sets the timer', () => {
    when('[t0] set', () => {
      const result = useThen('set runs as a human', async () =>
        run(['set'], { human: true }),
      );
      then('it prints the units and the one install command', () => {
        expect(result.status).toEqual(0);
        expect(result.stdout).toContain('OnCalendar=*:0/5');
        expect(result.stdout).toContain('systemctl --user daemon-reload');
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case4] a call with no verb', () => {
    when('[t0] the bare call', () => {
      const result = useThen('the bare call runs', async () => run([]));
      then('it is refused with exit 2 and names the two verbs', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain('a verb is owed');
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });
});
