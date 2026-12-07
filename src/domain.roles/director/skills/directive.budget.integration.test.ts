/**
 * .what = clamps on `directive.budget`: the bound a directive may spend on a grove
 *
 * .why  = the grove's stow sweep enforces this bound, so a wrong read here stows
 *         the wrong crew. each case runs against a private records dir; no grove,
 *         crew, or process is touched (vision case 11)
 */
import { spawnSync } from 'child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { given, then, when } from 'test-fns';

import { tempDirs } from '../../.test/tempDirs';

afterAll(() => tempDirs.delAll());

const PATH_SKILL = join(__dirname, 'directive.budget.sh');

/** .what = hide the private temp dir a message names, so a snapshot is stable */
const asMasked = (text: string): string =>
  text
    .replace(/\/\S*?\/budgets/g, '<tmp>/budgets')
    .replace(/\/tmp\/work-test-[\w-]*?-[A-Za-z0-9]{6}\//g, '<tmp>/');

/** .what = one private records dir, and a caller bound to it */
const genCaller = (input: { slug: string }) => {
  const dir = tempDirs.genOne({ slug: input.slug });
  const run = (args: string[]) => {
    const ran = spawnSync('bash', [PATH_SKILL, ...args], {
      env: { ...process.env, DIRECTIVEWORK_DIR: dir, NO_COLOR: '1' },
      timeout: 20_000,
    });
    return {
      status: ran.status,
      stdout: ran.stdout.toString(),
      stderr: ran.stderr.toString(),
    };
  };
  return { dir, run };
};

describe('directive.budget', () => {
  given('[case1] a grove with no bound declared', () => {
    const { run } = genCaller({ slug: 'directive-budget-empty' });

    when('[t0] every bound is read', () => {
      then('it says none, and names the declare command', () => {
        const got = run(['get']);
        expect(got.status).toEqual(0);
        expect(got.stdout).toContain('none declared');
        expect(got.stdout).toContain('rhx directive.budget set --directive');
        expect(got.stdout).toMatchSnapshot();
      });
    });

    when('[t1] one directive is read, with its org', () => {
      then('crews is null and the fall names the org', () => {
        const got = run([
          'get',
          '--directive',
          'spot-forecast-widget',
          '--org',
          'sandpine',
          '--output',
          'json',
        ]);
        expect(got.status).toEqual(0);
        expect(JSON.parse(got.stdout)).toEqual({
          target: 'directive:spot-forecast-widget',
          crews: null,
          tokes: null,
          fallsTo: { target: 'org:sandpine', crews: null },
        });
      });
    });
  });

  given(
    '[case2] a director declares a directive bound and an org bound',
    () => {
      const { dir, run } = genCaller({ slug: 'directive-budget-set' });

      when('[t0] the directive bound is set', () => {
        then('it lands, and reports was and now', () => {
          const set = run([
            'set',
            '--directive',
            'book-a-lesson',
            '--crews',
            '4',
          ]);
          expect(set.status).toEqual(0);
          expect(set.stdout).toContain('was: not declared');
          expect(set.stdout).toContain('now: crews 4');
          expect(set.stdout).toMatchSnapshot();
        });
        then('the record has only target and crews: no timestamp', () => {
          const record = JSON.parse(
            readFileSync(
              join(dir, 'budgets', 'directive=book-a-lesson.json'),
              'utf8',
            ),
          );
          expect(record).toEqual({
            target: 'directive:book-a-lesson',
            crews: 4,
          });
        });
      });

      when('[t1] the same bound is set again', () => {
        then('it changes naught and says unchanged', () => {
          const set = run([
            'set',
            '--directive',
            'book-a-lesson',
            '--crews',
            '4',
            '--output',
            'json',
          ]);
          expect(set.status).toEqual(0);
          expect(JSON.parse(set.stdout)).toMatchObject({
            crews: 4,
            was: 4,
            changed: false,
          });
        });
        then('the treestruct render says unchanged', () => {
          const set = run([
            'set',
            '--directive',
            'book-a-lesson',
            '--crews',
            '4',
          ]);
          expect(set.status).toEqual(0);
          expect(set.stdout).toContain('unchanged');
          expect(set.stdout).toMatchSnapshot();
        });
      });

      when('[t2] the org bound is set, and the directive is read', () => {
        then('the declared directive reads its own crews, not the fall', () => {
          const org = run(['set', '--org', 'sandpine', '--crews', '6']);
          expect(org.status).toEqual(0);
          expect(org.stdout).toContain('now: crews 6');
          expect(org.stdout).toMatchSnapshot();
          const declared = run(['get', '--directive', 'book-a-lesson']);
          expect(declared.status).toEqual(0);
          expect(declared.stdout).toContain('crews: 4');
          expect(declared.stdout).toMatchSnapshot();
          const got = run([
            'get',
            '--directive',
            'book-a-lesson',
            '--org',
            'sandpine',
            '--output',
            'json',
          ]);
          expect(JSON.parse(got.stdout)).toEqual({
            target: 'directive:book-a-lesson',
            crews: 4,
            tokes: null,
            fallsTo: null,
          });
        });
        then('an undeclared directive falls to the org bound', () => {
          const got = run([
            'get',
            '--directive',
            'spot-forecast-widget',
            '--org',
            'sandpine',
          ]);
          expect(got.status).toEqual(0);
          expect(got.stdout).toContain(
            'falls to: org:sandpine · directiveless · 6',
          );
          expect(got.stdout).toMatchSnapshot();
        });
        then('every bound is listed, sorted by target', () => {
          const got = run(['get', '--output', 'json']);
          expect(JSON.parse(got.stdout)).toEqual({
            bounds: [
              { target: 'directive:book-a-lesson', crews: 4, tokes: null },
              { target: 'org:sandpine', crews: 6, tokes: null },
            ],
          });
          expect(run(['get']).stdout).toMatchSnapshot();
        });
        then('a declared org is read alone, as treestruct and as json', () => {
          const got = run(['get', '--org', 'sandpine']);
          expect(got.status).toEqual(0);
          expect(got.stdout).toContain('directive.budget get --org sandpine');
          expect(got.stdout).toMatchSnapshot();
          const asJson = run(['get', '--org', 'sandpine', '--output', 'json']);
          expect(asJson.status).toEqual(0);
          expect(JSON.parse(asJson.stdout)).toMatchObject({
            target: 'org:sandpine',
            crews: 6,
          });
        });
        then('an undeclared org is read alone, and says none declared', () => {
          const got = run(['get', '--org', 'reefpine']);
          expect(got.status).toEqual(0);
          expect(got.stdout).toContain('not declared');
          expect(got.stdout).toMatchSnapshot();
          const asJson = run(['get', '--org', 'reefpine', '--output', 'json']);
          expect(JSON.parse(asJson.stdout)).toMatchObject({
            target: 'org:reefpine',
            crews: null,
          });
        });
        then('no temp file is left behind', () => {
          expect(
            readdirSync(join(dir, 'budgets')).filter((f) => f.endsWith('.tmp')),
          ).toEqual([]);
        });
      });
    },
  );

  given('[case4] a bound file that jq cannot read', () => {
    const { dir, run } = genCaller({ slug: 'directive-budget-corrupt' });
    mkdirSync(join(dir, 'budgets'), { recursive: true });
    writeFileSync(
      join(dir, 'budgets', 'directive=book-a-lesson.json'),
      '{ not json',
    );

    when('[t0] that directive is read', () => {
      then('it exits 1 with a MalfunctionError that names the file', () => {
        const got = run(['get', '--directive', 'book-a-lesson']);
        expect(got.status).toEqual(1);
        expect(got.stderr).toContain('💥 MalfunctionError:');
        expect(got.stderr).toContain('directive=book-a-lesson.json');
        expect(got.stderr).toContain('fix:');
        expect(asMasked(got.stderr)).toMatchSnapshot();
      });
    });

    when('[t1] every bound is read', () => {
      then('it exits 1 rather than read the file as no bound', () => {
        const got = run(['get']);
        expect(got.status).toEqual(1);
        expect(got.stderr).toContain('💥 MalfunctionError:');
        expect(asMasked(got.stderr)).toMatchSnapshot();
      });
    });

    when('[t2] that directive is set', () => {
      then('it exits 1 and leaves the file as it was', () => {
        const got = run([
          'set',
          '--directive',
          'book-a-lesson',
          '--crews',
          '4',
        ]);
        expect(got.status).toEqual(1);
        expect(
          readFileSync(
            join(dir, 'budgets', 'directive=book-a-lesson.json'),
            'utf8',
          ),
        ).toEqual('{ not json');
        expect(asMasked(got.stderr)).toMatchSnapshot();
      });
    });
  });

  given('[case5] a records dir that cannot be made', () => {
    const { dir } = genCaller({ slug: 'directive-budget-unwritable' });
    // a regular file where the dir must go, so mkdir fails for any OS account
    writeFileSync(join(dir, 'blocked'), 'x');

    when('[t0] a bound is set', () => {
      then('it exits 1 with a MalfunctionError, never an unbound var', () => {
        const ran = spawnSync(
          'bash',
          [PATH_SKILL, 'set', '--directive', 'book-a-lesson', '--crews', '4'],
          {
            env: {
              ...process.env,
              DIRECTIVEWORK_DIR: join(dir, 'blocked'),
              NO_COLOR: '1',
            },
            timeout: 20_000,
          },
        );
        const stderr = ran.stderr.toString();
        expect(ran.status).toEqual(1);
        expect(stderr).toContain('💥 MalfunctionError:');
        expect(stderr).toContain('fix:');
        expect(stderr).not.toContain('unbound variable');
        expect(asMasked(stderr)).toMatchSnapshot();
      });
    });
  });

  given('[case3] input the skill refuses', () => {
    const { run } = genCaller({ slug: 'directive-budget-refuse' });
    const cases = [
      { args: ['set', '--crews', '4'], says: 'set needs a target' },
      {
        args: ['set', '--directive', 'x', '--org', 'y', '--crews', '4'],
        says: 'not both',
      },
      {
        args: ['set', '--directive', 'x', '--crews', 'four'],
        says: 'whole number',
      },
      { args: ['set', '--directive', 'x'], says: 'set needs --crews' },
      {
        args: ['set', '--directive', 'Book A Lesson', '--crews', '4'],
        says: 'is not a slug',
      },
      { args: ['get', '--crews', '4'], says: '--crews is for set' },
      { args: [], says: 'no verb given' },
    ];

    when('[t0] each refused shape is tried', () => {
      then('each exits 2 with a ConstraintError that names a fix', () => {
        // each shape runs once, and its stderr feeds both the checks and the snapshot
        const ran = cases.map((c) => ({ c, got: run(c.args) }));
        const results = ran.map(({ c, got }) => ({
          args: c.args.join(' '),
          status: got.status,
          says: got.stderr.includes(c.says),
          fix: got.stderr.includes('fix:'),
          qualified: got.stderr.includes('✋ ConstraintError:'),
        }));
        expect(results).toEqual(
          cases.map((c) => ({
            args: c.args.join(' '),
            status: 2,
            says: true,
            fix: true,
            qualified: true,
          })),
        );
        // each refusal is read whole in review, so none can drift unseen
        expect(
          ran.map(({ c, got }) => ({
            args: c.args.join(' '),
            stderr: asMasked(got.stderr),
          })),
        ).toMatchSnapshot();
      });
    });
  });
});
