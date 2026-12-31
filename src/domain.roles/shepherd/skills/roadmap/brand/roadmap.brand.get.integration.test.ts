import * as fs from 'fs';
import * as path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { invokeSkillViaBash } from '../../../../../.test/utils/invokeSkillViaBash';

const SKILL = path.join(__dirname, 'roadmap.brand.get.sh');
const BRAND_AT = '.agent/.config/repo=bhuild/role=shepherd/roadmap.brand.json';

/** .what = run the skill in a fresh repo that may declare a brand, and read the file it leaves */
const getInRepo = (input: {
  slug: string;
  brand: string | null;
  args: string[];
}) => {
  const dir = genTempDir({
    slug: `roadmap-brand-get-${input.slug}`,
    git: true,
  });
  const file = path.join(dir, BRAND_AT);
  if (input.brand !== null) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, input.brand);
  }
  const run = invokeSkillViaBash({ skill: SKILL, args: input.args, cwd: dir });
  return {
    run,
    file: fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null,
  };
};

describe('roadmap.brand.get.sh', () => {
  given('[case1] a repo with no brand', () => {
    when('[t0] --help runs', () => {
      const result = useThen('the skill runs', () =>
        getInRepo({ slug: 'case1-0', brand: null, args: ['--help'] }),
      );

      then('it names the skill that sets a brand', () => {
        expect(result.run.exitCode).toEqual(0);
        expect(result.run.stdout).toContain('rhx roadmap.brand.set --help');
        expect(result.run.stdout).toMatchSnapshot();
      });
    });

    when('[t1] it runs', () => {
      const result = useThen('the skill runs', () =>
        getInRepo({ slug: 'case1-1', brand: null, args: [] }),
      );

      then('it shows every default, and writes naught', () => {
        expect(result.run.exitCode).toEqual(0);
        expect(result.run.stdout).toContain('ink: #1B4965 (default)');
        expect(result.run.stdout).toContain('logo: beaver (default)');
        expect(result.file).toEqual(null);
        expect(result.run.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case2] a repo that declares a brand', () => {
    const brand = JSON.stringify({
      colors: { ink: '#2B4916' },
      fonts: { body: 'Quicksand' },
    });

    when('[t0] it runs', () => {
      const result = useThen('the skill runs', () =>
        getInRepo({ slug: 'case2-0', brand, args: [] }),
      );

      then('it shows each value it declares, and marks the defaults', () => {
        expect(result.run.exitCode).toEqual(0);
        expect(result.run.stdout).toContain('ink: #2B4916\n');
        expect(result.run.stdout).not.toContain('✨');
        expect(result.file).toEqual(brand);
        expect(result.run.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case3] a call it cannot take', () => {
    const REFUSALS: { name: string; brand: string | null; args: string[] }[] = [
      { name: 'a file that is not json', brand: '{ colors: ', args: [] },
      {
        name: 'a color that is not #rrggbb',
        brand: '{ "colors": { "ink": "navy" } }',
        args: [],
      },
      { name: 'an unknown option', brand: null, args: ['--color', 'x'] },
    ];

    REFUSALS.forEach((refusal, i) =>
      when(`[t${i}] ${refusal.name}`, () => {
        const result = useThen('the skill runs', () =>
          getInRepo({
            slug: `case3-${i}`,
            brand: refusal.brand,
            args: refusal.args,
          }),
        );

        then('it refuses with exit 2, the fix named', () => {
          expect(result.run.exitCode).toEqual(2);
          expect(result.run.stderr).toContain('fix:');
          expect(result.run.stderr).toMatchSnapshot();
        });
      }),
    );
  });
});
