import { ConstraintError } from 'helpful-errors';
import { getError, given, then, when } from 'test-fns';

import { AMBIENT_READ_GH_LOGIN } from './AMBIENT_READ_GH_LOGIN';
import { AMBIENT_READ_GH_VIEWER_LOGIN } from './AMBIENT_READ_GH_VIEWER_LOGIN';
import { AmbientReadFaultError } from './AmbientReadFaultError';
import { getGithubTokenByAuthArg } from './getGithubTokenByAuthArg';

/**
 * .what = unit tests for the no---auth default of getGithubTokenByAuthArg: ehmpath-first
 * .why  = the default is coalesce(as-ehmpath, as-human) on every box (S3): keyrack, then the
 *         robot gh login, then the human's gh login where the git email is not ehmpath; and any
 *         test env with no stub gh keeps the keyrack default
 *
 * .grain = UNIT. a fake shx answers `git config user.email` and `gh auth token` from a table, and
 *          a fake keyrackGet arrives through the context seam. no shell runs; no real gh is reached
 */
describe('getGithubTokenByAuthArg.ehmpathfirst', () => {
  const EMAIL_EHMPATH = 'seaturtle@ehmpath.com';
  const EMAIL_HUMAN = 'bert@example.com';
  const TOKEN_KEYRACK = 'ghp_fake_from_keyrack';
  const TOKEN_AMBIENT = 'gho_fake_from_gh_login';
  const LOGIN_BOT = 'ehm-seaturtle';

  // a value of { exit: N } stands in for a command that ran and exited N. each key matches the
  // start of a command; the 'gh auth token' and 'gh viewer login' keys stand for the exact reads
  // the code must run (env tokens stripped), so a read that skips the strip meets no answer.
  // the viewer read answers the ehmpath clone bot unless a case names another login
  const genFakeShx = (input: {
    answers: Record<string, string | { exit: number }>;
  }) => {
    const calls: string[] = [];
    const commandByKey: Record<string, string> = {
      'gh auth token': AMBIENT_READ_GH_LOGIN,
      'gh viewer login': AMBIENT_READ_GH_VIEWER_LOGIN,
    };
    const answers: Record<string, string | { exit: number }> = {
      'gh viewer login': LOGIN_BOT,
      ...input.answers,
    };
    const shx = async (command: string) => {
      calls.push(command);
      const answer = Object.entries(answers).find(([key]) =>
        command.startsWith(commandByKey[key] ?? key),
      )?.[1];
      if (answer === undefined) return { stdout: '', stderr: '' };
      if (typeof answer === 'string') return { stdout: answer, stderr: '' };
      throw Object.assign(new Error(`Command failed: ${command}`), {
        code: answer.exit,
      });
    };
    return { shx, calls };
  };

  // a fake keyrack.get that reports one status (granted carries the token)
  const genFakeKeyrackGet = (input: { status: string }) => {
    const fake = jest.fn();
    fake.mockResolvedValue({
      attempt:
        input.status === 'granted'
          ? { status: 'granted', grant: { key: { secret: TOKEN_KEYRACK } } }
          : {
              status: input.status,
              slug: 'ehmpath.prep.EHMPATH_BEAVER_GITHUB_TOKEN',
            },
      emit: { stdout: `${input.status}` },
    });
    return fake;
  };

  // stub-declared env: the ambient guard admits the fake shx
  const envStubbed = { RADIO_GH_STUB: '1' };

  given('[case1] an ehmpath email with a gh login', () => {
    when('[t0] a send names no --auth, and keyrack is granted', () => {
      then('keyrack pays first; the gh login is never read', async () => {
        const fake = genFakeShx({
          answers: {
            'git config user.email': EMAIL_EHMPATH,
            'gh auth token': `${TOKEN_AMBIENT}\n`,
          },
        });
        const keyrackGet = genFakeKeyrackGet({ status: 'granted' });
        const result = await getGithubTokenByAuthArg(
          { auth: null },
          { env: envStubbed, shx: fake.shx, keyrackGet },
        );
        expect(result).toEqual({
          token: TOKEN_KEYRACK,
          role: 'as-robot',
          authSource: { auth: 'as-ehmpath', spot: 'keyrack' },
        });
        expect(fake.calls).toEqual(['git config user.email']);

        // the default's as-ehmpath rung reads keyrack as --auth as-ehmpath does: org pinned,
        // so a repo with no keyrack.yml still reads the robot slug (F38)
        expect(keyrackGet).toHaveBeenCalledWith(
          expect.objectContaining({
            for: { key: 'EHMPATH_BEAVER_GITHUB_TOKEN' },
            org: 'ehmpathy',
          }),
        );
      });
    });

    when('[t1] a send names no --auth, and keyrack holds none', () => {
      then('the robot gh login pays, and the spot names ambient', async () => {
        const fake = genFakeShx({
          answers: {
            'git config user.email': EMAIL_EHMPATH,
            'gh auth token': `${TOKEN_AMBIENT}\n`,
          },
        });
        const result = await getGithubTokenByAuthArg(
          { auth: null },
          {
            env: envStubbed,
            shx: fake.shx,
            keyrackGet: genFakeKeyrackGet({ status: 'absent' }),
          },
        );
        expect(result).toEqual({
          token: TOKEN_AMBIENT,
          role: 'as-robot',
          authSource: { auth: 'as-ehmpath', spot: 'ambient' },
        });
      });
    });
  });

  given('[case2] a human email', () => {
    when('[t0] a send names no --auth, and keyrack is granted', () => {
      then(
        'as-ehmpath comes first: the robot sends from keyrack, never as-human',
        async () => {
          const fake = genFakeShx({
            answers: {
              'git config user.email': EMAIL_HUMAN,
              'gh auth token': TOKEN_AMBIENT,
            },
          });
          const result = await getGithubTokenByAuthArg(
            { auth: null },
            {
              env: envStubbed,
              shx: fake.shx,
              keyrackGet: genFakeKeyrackGet({ status: 'granted' }),
            },
          );
          expect(result).toEqual({
            token: TOKEN_KEYRACK,
            role: 'as-robot',
            authSource: { auth: 'as-ehmpath', spot: 'keyrack' },
          });
          expect(fake.calls).toEqual(['git config user.email']);
        },
      );
    });

    when(
      '[t1] a send names no --auth, keyrack holds none, and gh holds a login',
      () => {
        then(
          'it falls to as-human, and names the ambient email as its source; the token is checked, never kept',
          async () => {
            const fake = genFakeShx({
              answers: {
                'git config user.email': EMAIL_HUMAN,
                'gh auth token': TOKEN_AMBIENT,
              },
            });
            const keyrackGet = genFakeKeyrackGet({ status: 'absent' });
            const result = await getGithubTokenByAuthArg(
              { auth: null },
              { env: envStubbed, shx: fake.shx, keyrackGet },
            );
            expect(result).toEqual({
              token: null,
              role: 'as-human',
              authSource: {
                auth: 'as-human',
                spot: 'ambient',
                email: EMAIL_HUMAN,
              },
            });
            expect(keyrackGet).toHaveBeenCalledTimes(1);
            expect(fake.calls).toEqual([
              'git config user.email',
              AMBIENT_READ_GH_LOGIN,
            ]);
          },
        );
      },
    );

    when(
      '[t2] a send names no --auth, keyrack holds none, and gh holds no login',
      () => {
        then(
          'it misses loud: each ehmpath spot, then as-human, then the fixes',
          async () => {
            const fake = genFakeShx({
              answers: {
                'git config user.email': EMAIL_HUMAN,
                'gh auth token': { exit: 1 },
              },
            });
            const error = await getError(
              getGithubTokenByAuthArg(
                { auth: null },
                {
                  env: envStubbed,
                  shx: fake.shx,
                  keyrackGet: genFakeKeyrackGet({ status: 'absent' }),
                },
              ),
            );
            expect(error).toBeInstanceOf(ConstraintError);
            expect(error.message).toContain(
              'the default auth (no --auth) found no token',
            );
            expect(error.message).toContain(
              'keyrack: not granted (status: absent)',
            );
            expect(error.message).toContain(
              `ambient: git config user.email = ${EMAIL_HUMAN}, not an ehmpath email`,
            );
            expect(error.message).toContain('as-human: gh holds no login');
            expect(error.message).toContain('gh auth login');
            expect(error.message.indexOf('keyrack:')).toBeLessThan(
              error.message.indexOf('as-human:'),
            );
            expect(error.message).toMatchSnapshot();
          },
        );
      },
    );
  });

  given('[case2b] a human email whose gh auth is an env token alone', () => {
    when(
      '[t0] a send names no --auth; keyrack holds none; GH_TOKEN is set, no stored login',
      () => {
        then(
          'the miss names the env token it cannot use, and the value that sends it',
          async () => {
            const fake = genFakeShx({
              answers: {
                'git config user.email': EMAIL_HUMAN,
                'gh auth token': { exit: 1 },
              },
            });
            const error = await getError(
              getGithubTokenByAuthArg(
                { auth: null },
                {
                  env: { ...envStubbed, GH_TOKEN: 'gho_fake_env_token' },
                  shx: fake.shx,
                  keyrackGet: genFakeKeyrackGet({ status: 'absent' }),
                },
              ),
            );
            expect(error).toBeInstanceOf(ConstraintError);
            expect(error.message).toContain(
              'an as-human send never uses the env GH_TOKEN',
            );
            expect(error.message).toContain("--auth 'as-robot:env(GH_TOKEN)'");
            expect(error.message).not.toContain('gho_fake_env_token');
            expect(error.message).toMatchSnapshot();
          },
        );
      },
    );
  });

  given(
    '[case2c] a human email, keyrack holds none, and the gh read faults',
    () => {
      when('[t0] gh exits 127', () => {
        then(
          'the send holds loud with the read, its exit, and its fix',
          async () => {
            // the human's gh login read is the as-human send itself; a fault there leaves no rung
            // to fall to, so it holds as a ConstraintError (a drain holds it)
            const fake = genFakeShx({
              answers: {
                'git config user.email': EMAIL_HUMAN,
                'gh auth token': { exit: 127 },
              },
            });
            const error = await getError(
              getGithubTokenByAuthArg(
                { auth: null },
                {
                  env: envStubbed,
                  shx: fake.shx,
                  keyrackGet: genFakeKeyrackGet({ status: 'absent' }),
                },
              ),
            );
            expect(error).toBeInstanceOf(AmbientReadFaultError);
            expect(error).toBeInstanceOf(ConstraintError);
            expect(error.message).toContain('gh auth token` failed (exit 127)');
            expect(error.message).toMatchSnapshot();
          },
        );
      });
    },
  );

  given('[case3] an ehmpath email with no gh login', () => {
    when('[t0] keyrack holds none either', () => {
      then(
        'the miss names both spots, refuses as-human, and offers as-ambient',
        async () => {
          const fake = genFakeShx({
            answers: {
              'git config user.email': EMAIL_EHMPATH,
              'gh auth token': { exit: 1 },
            },
          });
          const error = await getError(
            getGithubTokenByAuthArg(
              { auth: null },
              {
                env: envStubbed,
                shx: fake.shx,
                keyrackGet: genFakeKeyrackGet({ status: 'absent' }),
              },
            ),
          );
          expect(error).toBeInstanceOf(ConstraintError);
          expect(error.message).toContain(
            'the default auth (no --auth) found no token',
          );
          expect(error.message).toContain(
            'keyrack: not granted (status: absent)',
          );
          expect(error.message).toContain(
            'ambient: ehmpath email, but gh holds no login',
          );
          expect(error.message).toContain(
            `as-human: refused, git config user.email = ${EMAIL_EHMPATH} is an ehmpath email`,
          );
          expect(error.message).toContain('--auth as-ambient');
          expect(error.message).not.toContain('--auth as-human');
          expect(error.message).toMatchSnapshot();
        },
      );
    });

    when('[t1] keyrack is locked and its auto-unlock fails', () => {
      then(
        'the miss keeps the raw unlock cause, as as-ehmpath does',
        async () => {
          const fake = genFakeShx({
            answers: {
              'git config user.email': EMAIL_EHMPATH,
              'gh auth token': { exit: 1 },
              'rhx keyrack unlock': { exit: 1 },
            },
          });
          const error = await getError(
            getGithubTokenByAuthArg(
              { auth: null },
              {
                env: envStubbed,
                shx: fake.shx,
                keyrackGet: genFakeKeyrackGet({ status: 'locked' }),
              },
            ),
          );
          expect(error).toBeInstanceOf(ConstraintError);
          const metadata = (error as ConstraintError).metadata;
          expect(metadata?.auth).toEqual(null);
          expect(String(metadata?.unlockFailure)).toContain(
            'rhx keyrack unlock',
          );
        },
      );
    });
  });

  given('[case4] a box with no git email', () => {
    when('[t0] a send names no --auth, and keyrack is granted', () => {
      then('the robot sends from keyrack, and names the spot', async () => {
        const fake = genFakeShx({
          answers: { 'git config user.email': { exit: 1 } },
        });
        const result = await getGithubTokenByAuthArg(
          { auth: null },
          {
            env: envStubbed,
            shx: fake.shx,
            keyrackGet: genFakeKeyrackGet({ status: 'granted' }),
          },
        );
        expect(result).toEqual({
          token: TOKEN_KEYRACK,
          role: 'as-robot',
          authSource: { auth: 'as-ehmpath', spot: 'keyrack' },
        });
        expect(fake.calls).toEqual(['git config user.email']);
      });
    });

    when(
      '[t1] a send names no --auth, keyrack holds none, and gh holds a login',
      () => {
        then(
          'it falls to as-human; with no email, it names no source',
          async () => {
            const fake = genFakeShx({
              answers: {
                'git config user.email': { exit: 1 },
                'gh auth token': TOKEN_AMBIENT,
              },
            });
            const result = await getGithubTokenByAuthArg(
              { auth: null },
              {
                env: envStubbed,
                shx: fake.shx,
                keyrackGet: genFakeKeyrackGet({ status: 'absent' }),
              },
            );
            expect(result).toEqual({
              token: null,
              role: 'as-human',
              authSource: null,
            });
          },
        );
      },
    );
  });

  given('[case5] a test env that declared no stub gh', () => {
    when('[t0] a send names no --auth', () => {
      then(
        'ambient is never read; the keyrack default pays, as before',
        async () => {
          const fake = genFakeShx({
            answers: {
              'git config user.email': EMAIL_EHMPATH,
              'gh auth token': TOKEN_AMBIENT,
            },
          });
          const result = await getGithubTokenByAuthArg(
            { auth: null },
            {
              env: { JEST_WORKER_ID: '1' },
              shx: fake.shx,
              keyrackGet: genFakeKeyrackGet({ status: 'granted' }),
            },
          );
          expect(result).toEqual({
            token: TOKEN_KEYRACK,
            role: 'as-robot',
            authSource: null,
          });
          expect(fake.calls).toEqual([]);
        },
      );
    });
  });

  given('[case6] an ehmpath email, and the gh read faults', () => {
    when('[t0] gh exits 127, and keyrack holds none', () => {
      then(
        'the fault is the ambient spot miss: named with its exit, beside the keyrack row',
        async () => {
          const fake = genFakeShx({
            answers: {
              'git config user.email': EMAIL_EHMPATH,
              'gh auth token': { exit: 127 },
            },
          });
          const error = await getError(
            getGithubTokenByAuthArg(
              { auth: null },
              {
                env: envStubbed,
                shx: fake.shx,
                keyrackGet: genFakeKeyrackGet({ status: 'absent' }),
              },
            ),
          );
          expect(error).toBeInstanceOf(ConstraintError);
          expect(error).not.toBeInstanceOf(AmbientReadFaultError);
          expect(error.message).toContain('gh auth token` failed (exit 127)');
          expect(error.message).toContain(
            'keyrack: not granted (status: absent)',
          );
          expect(error.message).toMatchSnapshot();
        },
      );
    });
  });

  given('[case6b] the identity read itself faults', () => {
    when('[t0] git config exits 3, and keyrack holds the robot token', () => {
      then(
        'the send holds loud with the read and its fix; the box never guesses an identity',
        async () => {
          // the email decides whether as-human may send; a fault there leaves the cascade with
          // no rule for its last rung, so it holds as a ConstraintError (a drain holds it)
          const fake = genFakeShx({
            answers: { 'git config user.email': { exit: 3 } },
          });
          const keyrackGet = genFakeKeyrackGet({ status: 'granted' });
          const error = await getError(
            getGithubTokenByAuthArg(
              { auth: null },
              { env: envStubbed, shx: fake.shx, keyrackGet },
            ),
          );
          expect(error).toBeInstanceOf(AmbientReadFaultError);
          expect(error).toBeInstanceOf(ConstraintError);
          expect(error.message).toContain(
            '`git config user.email` failed (exit 3)',
          );
          expect(keyrackGet).not.toHaveBeenCalled();
        },
      );
    });
  });

  given('[case7] the gh read, on any ambient path', () => {
    when(
      '[t0] the box is ehmpath, keyrack holds none, gh holds a login',
      () => {
        then(
          'the read strips GH_TOKEN and GITHUB_TOKEN, so only the stored login can answer',
          async () => {
            const fake = genFakeShx({
              answers: {
                'git config user.email': EMAIL_EHMPATH,
                'gh auth token': TOKEN_AMBIENT,
              },
            });
            await getGithubTokenByAuthArg(
              { auth: null },
              {
                env: envStubbed,
                shx: fake.shx,
                keyrackGet: genFakeKeyrackGet({ status: 'absent' }),
              },
            );
            const ghCall = fake.calls.find((call) =>
              call.includes('gh auth token'),
            );
            expect(ghCall).toContain('env -u GH_TOKEN -u GITHUB_TOKEN');
          },
        );
      },
    );
  });

  given(
    '[case8] an ehmpath email, but gh holds a human login (a mislabeled box)',
    () => {
      // the box claims ehmpath; its gh login is a human's, so it holds no ehmpath token. the
      // ambient spot names the login and refuses it, and the human's token never rides out
      // under the robot label (the clamp for the gh-login bar: red under the email-only bar)
      const answersMislabeled = {
        'git config user.email': EMAIL_EHMPATH,
        'gh auth token': 'gho_fake_token_of_a_human_login',
        'gh viewer login': 'bert-surfs',
      };

      when('[t0] a send names no --auth, and keyrack is granted', () => {
        then('keyrack pays first; the gh login is never read', async () => {
          const fake = genFakeShx({ answers: answersMislabeled });
          const result = await getGithubTokenByAuthArg(
            { auth: null },
            {
              env: envStubbed,
              shx: fake.shx,
              keyrackGet: genFakeKeyrackGet({ status: 'granted' }),
            },
          );
          expect(result).toEqual({
            token: TOKEN_KEYRACK,
            role: 'as-robot',
            authSource: { auth: 'as-ehmpath', spot: 'keyrack' },
          });
          expect(fake.calls).not.toContain(AMBIENT_READ_GH_VIEWER_LOGIN);
        });
      });

      when('[t1] a send names no --auth, and keyrack is locked', () => {
        then(
          'it refuses, names the human login and the fixes; the token never shows',
          async () => {
            const fake = genFakeShx({ answers: answersMislabeled });
            const error = await getError(
              getGithubTokenByAuthArg(
                { auth: null },
                {
                  env: envStubbed,
                  shx: fake.shx,
                  keyrackGet: genFakeKeyrackGet({ status: 'locked' }),
                },
              ),
            );
            expect(error).toBeInstanceOf(ConstraintError);
            expect(error.message).toContain(
              'ambient: ehmpath email, but gh login = bert-surfs, neither a seaturtle bot nor a listed robot user',
            );
            expect(error.message).toContain('--auth as-ambient');
            expect(error.message).not.toContain(
              'gho_fake_token_of_a_human_login',
            );
            expect(error.message).toMatchSnapshot();
          },
        );
      });
    },
  );

  given('[case9] an ehmpath email, but gh cannot name its login', () => {
    when(
      '[t0] a send names no --auth, keyrack holds none, the viewer read fails',
      () => {
        then(
          'an unnamed login never passes: the default misses, and refuses as-human',
          async () => {
            const fake = genFakeShx({
              answers: {
                'git config user.email': EMAIL_EHMPATH,
                'gh auth token': TOKEN_AMBIENT,
                'gh viewer login': { exit: 1 },
              },
            });
            const error = await getError(
              getGithubTokenByAuthArg(
                { auth: null },
                {
                  env: envStubbed,
                  shx: fake.shx,
                  keyrackGet: genFakeKeyrackGet({ status: 'absent' }),
                },
              ),
            );
            expect(error).toBeInstanceOf(ConstraintError);
            expect(error.message).toContain('as-human: refused');
            expect(error.message).not.toContain(TOKEN_AMBIENT);
          },
        );
      },
    );
  });
});
