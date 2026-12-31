import * as fs from 'fs';
import * as path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { invokeSkillViaBash } from '../../../../../.test/utils/invokeSkillViaBash';

const SKILL = path.join(__dirname, 'roadmap.brand.get.sh');
const BRAND_AT = '.agent/.config/repo=bhuild/role=shepherd/roadmap.brand.json';
const PAGE_AT =
  '.agent/.cache/repo=bhuild/role=shepherd/skill=roadmap.brand.get/options.html';

/** .what = run the skill in a fresh repo that may declare a brand, and read each file it leaves */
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
  const getFile = (at: string) =>
    fs.existsSync(at) ? fs.readFileSync(at, 'utf8') : null;
  return {
    run,
    file: getFile(file),
    page: getFile(path.join(dir, PAGE_AT)),
    ignore: getFile(path.join(dir, path.dirname(PAGE_AT), '.gitignore')),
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
        expect(result.run.stdout).toContain('ink: #453A2E (default)');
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
      { name: 'options, and none named', brand: null, args: ['options'] },
      {
        name: 'an option that is not a name and its keys',
        brand: null,
        args: ['options', '--option', 'wheat colors.screen=#FFDEAD'],
      },
      {
        name: 'an option of a key no brand takes',
        brand: null,
        args: ['options', '--option', 'wheat: screen=#FFDEAD'],
      },
      {
        name: 'an option whose color is not #rrggbb',
        brand: null,
        args: ['options', '--colors.ink', 'navy'],
      },
      {
        name: 'an option of a stylesheet',
        brand: null,
        args: ['options', '--fonts.href', 'https://sandpine.example/f.css'],
      },
      {
        name: 'a key, and options not asked for',
        brand: null,
        args: ['--fonts.head', 'Onest'],
      },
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

  given('[case4] options to compare, in a repo with no brand', () => {
    when('[t0] two title fonts and one named option are asked for', () => {
      const result = useThen('the skill runs', () =>
        getInRepo({
          slug: 'case4-0',
          brand: null,
          args: [
            'options',
            '--fonts.head',
            'Figtree, Onest',
            '--option',
            'wheat: colors.screen=#FFDEAD, colors.alert=#B0652A',
          ],
        }),
      );

      then('it names each option, and the page that draws them', () => {
        expect(result.run.exitCode).toEqual(0);
        expect(result.run.stdout).toContain(`page: ${PAGE_AT}`);
        expect(result.run.stdout).toMatchSnapshot();
      });

      then('the page draws the brand as it is first, then each option', () => {
        expect((result.page || '').match(/<b>[^<]+<\/b>/g)).toEqual([
          '<b>now</b>',
          '<b>Figtree</b>',
          '<b>Onest</b>',
          '<b>wheat</b>',
        ]);
      });

      then('each option wears its own keys over the brand', () => {
        expect(result.page).toContain('--head: &quot;Onest&quot;');
        expect(result.page).toContain(
          '--alert: #B0652A; --screen: #FFDEAD; --backend: #E8E6E1;',
        );
      });

      then('each option carries the one call that takes it', () => {
        expect(result.page).toContain(
          "rhx roadmap.brand.set --fonts.head 'Onest' --fonts.href 'https://fonts.googleapis.com/css?family=Onest:400,500,600,700%7C",
        );
        expect(result.page).toContain(
          "rhx roadmap.brand.set --colors.screen '#FFDEAD' --colors.alert '#B0652A' --mode apply",
        );
      });

      then('the brand is never written, and git ignores the page', () => {
        expect(result.file).toEqual(null);
        expect(result.ignore).toEqual('*\n');
      });
    });
  });
});
