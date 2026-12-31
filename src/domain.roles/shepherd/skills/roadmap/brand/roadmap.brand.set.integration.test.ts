import * as fs from 'fs';
import * as path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { invokeSkillViaBash } from '../../../../../.test/utils/invokeSkillViaBash';

const SKILL = path.join(__dirname, 'roadmap.brand.set.sh');
const BRAND_AT = '.agent/.config/repo=bhuild/role=shepherd/roadmap.brand.json';

/** .what = run the skill in a fresh repo that may declare a brand, and read the file it leaves */
const setInRepo = (input: {
  slug: string;
  before: string | null;
  runs: string[][];
}) => {
  const dir = genTempDir({
    slug: `roadmap-brand-set-${input.slug}`,
    git: true,
  });
  // a logo of the repo, for the calls that name one
  fs.mkdirSync(path.join(dir, 'assets'));
  fs.writeFileSync(path.join(dir, 'assets/logo.svg'), '<svg/>');
  const file = path.join(dir, BRAND_AT);
  if (input.before !== null) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, input.before);
  }
  const runs = input.runs.reduce(
    (acc, args) => [
      ...acc,
      invokeSkillViaBash({ skill: SKILL, args, cwd: dir }),
    ],
    [] as ReturnType<typeof invokeSkillViaBash>[],
  );
  return {
    run: runs[runs.length - 1]!,
    file: fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null,
  };
};

describe('roadmap.brand.set.sh', () => {
  given('[case1] a repo with no brand', () => {
    when('[t0] --help runs', () => {
      const result = useThen('the skill runs', () =>
        setInRepo({ slug: 'case1-0', before: null, runs: [['--help']] }),
      );

      then('it names every color and font, and the logo', () => {
        expect(result.run.exitCode).toEqual(0);
        for (const key of ['ink', 'critipath', 'alert', 'screen', 'backend'])
          expect(result.run.stdout).toContain(`--colors.${key}`);
        for (const key of ['head', 'body', 'mono', 'href'])
          expect(result.run.stdout).toContain(`--fonts.${key}`);
        expect(result.run.stdout).toContain('--logo');
        expect(result.run.stdout).toMatchSnapshot();
      });
    });

    when('[t1] it runs with no key', () => {
      const result = useThen('the skill runs', () =>
        setInRepo({ slug: 'case1-1', before: null, runs: [[]] }),
      );

      then('it refuses with exit 2, and names the skill that shows', () => {
        expect(result.run.exitCode).toEqual(2);
        expect(result.run.stderr).toContain('rhx roadmap.brand.get');
        expect(result.file).toEqual(null);
        expect(result.run.stderr).toMatchSnapshot();
      });
    });

    when('[t2] a color is set in plan mode', () => {
      const result = useThen('the skill runs', () =>
        setInRepo({
          slug: 'case1-2',
          before: null,
          runs: [['--colors.ink', '#2B4916']],
        }),
      );

      then('it shows the move, and writes naught', () => {
        expect(result.run.exitCode).toEqual(0);
        expect(result.run.stdout).toContain('was #453A2E (default)');
        expect(result.file).toEqual(null);
        expect(result.run.stdout).toMatchSnapshot();
      });
    });

    when(
      '[t3] a font, its stylesheet, and a logo are set in apply mode',
      () => {
        const result = useThen('the skill runs', () =>
          setInRepo({
            slug: 'case1-3',
            before: null,
            runs: [
              [
                '--logo',
                'assets/logo.svg',
                '--fonts.href',
                'https://fonts.googleapis.com/css2?family=Pacifico',
                '--fonts.head',
                'Pacifico',
                '--mode',
                'apply',
              ],
            ],
          }),
        );

        then('the file is the whole default, with those keys laid over', () => {
          expect(result.run.exitCode).toEqual(0);
          expect(result.run.stdout).not.toContain('🟡');
          expect(result.file).toMatchSnapshot();
          expect(result.run.stdout).toMatchSnapshot();
        });
      },
    );

    when('[t4] a font is set with no stylesheet', () => {
      const result = useThen('the skill runs', () =>
        setInRepo({
          slug: 'case1-4',
          before: null,
          runs: [['--fonts.head', 'Pacifico']],
        }),
      );

      then('it says who would not see the font, and how to serve it', () => {
        expect(result.run.exitCode).toEqual(0);
        expect(result.run.stdout).toContain('does not serve Pacifico');
        expect(result.run.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case2] a repo that declares a brand', () => {
    const before = JSON.stringify({
      fonts: { body: 'Quicksand' },
      colors: { ink: '#2B4916', alert: '#C6704F' },
    });

    when('[t0] one color is set', () => {
      const result = useThen('the skill runs', () =>
        setInRepo({
          slug: 'case2-0',
          before,
          runs: [['--colors.ink', '#123456', '--mode', 'apply']],
        }),
      );

      then('that color moves, and the rest is kept', () => {
        expect(result.run.exitCode).toEqual(0);
        expect(result.run.stdout).toContain('ink: #123456 ✨ was #2B4916');
        expect(JSON.parse(result.file!)).toEqual({
          colors: { ink: '#123456', alert: '#C6704F' },
          fonts: { body: 'Quicksand' },
        });
      });
    });

    when('[t1] the same key is set twice', () => {
      const args = ['--colors.ink', '#123456', '--mode', 'apply'];
      const result = useThen('the skill runs', () =>
        setInRepo({ slug: 'case2-1', before, runs: [args, args] }),
      );

      then('the second run writes naught, and says so', () => {
        expect(result.run.exitCode).toEqual(0);
        expect(result.run.stdout).toContain('already so');
        expect(result.run.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case3] a call it cannot take', () => {
    const REFUSALS: { name: string; before: string | null; args: string[] }[] =
      [
        {
          name: 'a color that is not #rrggbb',
          before: null,
          args: ['--colors.ink', 'navy', '--mode', 'apply'],
        },
        {
          name: 'an unknown color',
          before: null,
          args: ['--colors.blue', '#1B4965', '--mode', 'apply'],
        },
        {
          name: 'a stylesheet with no https',
          before: null,
          args: [
            '--fonts.href',
            'http://sandpine.example/fonts.css',
            '--mode',
            'apply',
          ],
        },
        {
          name: 'a file that is not json',
          before: '{ colors: ',
          args: ['--colors.ink', '#1B4965', '--mode', 'apply'],
        },
        { name: 'apply with no key', before: null, args: ['--mode', 'apply'] },
        { name: 'a key with no value', before: null, args: ['--colors.ink'] },
        {
          name: 'an unknown mode',
          before: null,
          args: ['--colors.ink', '#1B4965', '--mode', 'now'],
        },
        { name: 'an unknown option', before: null, args: ['--color', 'x'] },
        {
          name: 'a logo that is no image',
          before: null,
          args: ['--logo', 'assets/logo.txt', '--mode', 'apply'],
        },
        {
          name: 'a logo outside the repo',
          before: null,
          args: ['--logo', '../logo.svg', '--mode', 'apply'],
        },
        {
          name: 'a logo that is absent',
          before: null,
          args: ['--logo', 'assets/wave.svg', '--mode', 'apply'],
        },
      ];

    REFUSALS.forEach((refusal, i) =>
      when(`[t${i}] ${refusal.name}`, () => {
        const result = useThen('the skill runs', () =>
          setInRepo({
            slug: `case3-${i}`,
            before: refusal.before,
            runs: [refusal.args],
          }),
        );

        then(
          'it refuses with exit 2, the fix named, the file as it was',
          () => {
            expect(result.run.exitCode).toEqual(2);
            expect(result.run.stderr).toContain('fix:');
            expect(result.file).toEqual(refusal.before);
            expect(result.run.stderr).toMatchSnapshot();
          },
        );
      }),
    );
  });
});
