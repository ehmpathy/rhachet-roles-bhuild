import { existsSync, readdirSync, readFileSync } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import path from 'path';
import { given, then, useBeforeAll, when } from 'test-fns';

/**
 * .what = the clamp on the promise + requirement-collapse lanes in the guard templates
 * .why  = a lane's rules glob that names a file no one ships is dropped without error, so a typo
 *         in a lane here would silence its review and ship green. each assertion pins one lane, or
 *         one glob, to the rule it must read.
 *
 * .note = reads the source templates directly (init copies them verbatim, save for $BEHAVIOR_DIR_REL)
 */
const TEMPLATES_DIR = path.join(__dirname, 'templates');
const REPO_ROOT = path.join(__dirname, '..', '..', '..', '..');
const RULES_DIR = path.join(
  REPO_ROOT,
  'src/domain.roles/behaver/briefs/practices/behavior.vision',
);

const RULE_COLLAPSE_PATH =
  "'.agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.require.requirement-collapse.md'";
const RULE_EXPANSION_PATH =
  "'.agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision/rule.forbid.requirement-expansion.md'";
const RULE_ARCHITECT_GLOB =
  "'.agent/repo=ehmpathy/role=architect/briefs/practices/**/rule.{require.complexity-collapse,forbid.complexity-expansion}.md'";

/**
 * .what = reads one template that must be present
 * .why  = an absent file throws inside the `then` that reads it, never a vacuous pass
 */
const getOneTemplateContentRequired = (input: { name: string }): string => {
  const templatePath = path.join(TEMPLATES_DIR, input.name);
  if (!existsSync(templatePath))
    throw new MalfunctionError('template absent', {
      name: input.name,
      templatePath,
      hint: 'the guard templates ship in templates/; was one renamed or removed?',
    });
  return readFileSync(templatePath, 'utf-8');
};

/**
 * .what = the `run:` line of the lane with a given slug
 * .why  = a pin on one lane must not pass by a match in a neighbor lane, so the lane is bound
 *         at its own slug line and at the next slug line, and matched by the whole slug
 */
const getOneLaneRunRequired = (input: {
  name: string;
  text: string;
  slug: string;
}): string => {
  const lines = input.text.split('\n');
  const at = lines.findIndex((line) => line.trim() === `- slug: ${input.slug}`);
  if (at < 0)
    throw new MalfunctionError('lane absent', {
      name: input.name,
      slug: input.slug,
      hint: 'was the lane renamed or removed? its slug line must read `- slug: <slug>`',
    });

  // bound the lane at the next slug, so a neighbor's run line never counts
  const next = lines.findIndex(
    (line, index) => index > at && line.trim().startsWith('- slug: '),
  );
  const body = lines.slice(at + 1, next < 0 ? lines.length : next);
  const run = body.find((line) => line.includes('run:'));
  if (!run)
    throw new MalfunctionError('lane has no run', {
      name: input.name,
      slug: input.slug,
      hint: 'a lane needs a `run:` line before the next slug',
    });
  return run;
};

/**
 * .what = each behaver rule path a guard's lanes name with no glob in it, as a file path under src
 * .why  = the walk reads single and double quotes alike, so a quote style never hides a path
 */
const getAllBehaverRulePaths = (input: { text: string }): string[] => {
  const prefix = '.agent/repo=bhuild/role=behaver/';
  const paths: string[] = [];
  for (const match of input.text.matchAll(/--rules (['"])([^'"]+)\1/g)) {
    const rule = match[2]!;
    if (!rule.startsWith(prefix)) continue;
    if (/[*{]/.test(rule)) continue;
    paths.push(
      path.join(
        REPO_ROOT,
        'src/domain.roles/behaver',
        rule.slice(prefix.length),
      ),
    );
  }
  return paths;
};

/**
 * .what = each route glob one lane reads by `--paths-with`
 * .why  = a route glob that matches no file a stone emits is dropped without error
 */
const getAllRoutePathGlobs = (input: { run: string }): string[] => {
  const globs: string[] = [];
  for (const match of input.run.matchAll(/--paths-with '\$route\/([^']+)'/g)) {
    globs.push(match[1]!);
  }
  return globs;
};

/**
 * .what = whether a route glob matches a file name
 * .why  = the globs of the lanes use `*` and a `[23]` class, so a small regex reads them
 */
const isRouteGlobMatch = (input: { glob: string; name: string }): boolean => {
  const source = input.glob.replace(/\./g, '\\.').replace(/\*/g, '[^/]*');
  return new RegExp(`^${source}$`).test(input.name);
};

/**
 * .what = the file name each stone template emits: the stone name, with its yield suffix
 * .why  = the lanes read the yields, so a glob is checked against these names
 */
const getAllEmittedYieldNames = (): string[] => {
  const names: string[] = [];
  for (const file of readdirSync(TEMPLATES_DIR)) {
    if (!file.endsWith('.stone')) continue;
    names.push(file.replace(/\.stone$/, '.yield.md'));
  }
  return names;
};

/**
 * .what = whether one section title comes before another in a text
 * .why  = names the order claim, so a test reads as the claim and not as string positions
 */
const isSectionBefore = (input: {
  text: string;
  first: string;
  second: string;
}): boolean => {
  const first = input.text.indexOf(input.first);
  const second = input.text.indexOf(input.second);
  return first >= 0 && second >= 0 && first < second;
};

/**
 * .what = the `judges:` section of a guard, from its line to the end of the file
 * .why  = the judges gate the whole guard, so the `reviewed?` pin reads that section alone
 *         and no lane or comment above it can satisfy the pin
 */
const getOneJudgesSectionRequired = (input: {
  name: string;
  text: string;
}): string => {
  const lines = input.text.split('\n');
  const at = lines.findIndex((line) => line === 'judges:');
  if (at < 0)
    throw new MalfunctionError('judges section absent', {
      name: input.name,
      hint: 'a guard with peer lanes needs a top-level `judges:` section',
    });
  return lines.slice(at).join('\n');
};

describe('templates.promise', () => {
  given('[case1] the vision guards', () => {
    const VARIANTS = ['1.vision.guard.light', '1.vision.guard.heavy'] as const;
    VARIANTS.forEach((name, index) => {
      when(`[t${index}] ${name} is read`, () => {
        const scene = useBeforeAll(async () => ({
          text: getOneTemplateContentRequired({ name }),
        }));

        then('its requirement-collapse lane reads the collapse rule', () => {
          const run = getOneLaneRunRequired({
            name,
            text: scene.text,
            slug: 'requirement-collapse',
          });
          expect(run).toContain(`--rules ${RULE_COLLAPSE_PATH}`);
          expect(run).toContain("--refs '$route/0.wish.md'");
          expect(run).toContain("--paths-with '$route/1.vision.yield.md'");
        });
      });
    });
  });

  given('[case2] the criteria guard', () => {
    const name = '2.1.criteria.blackbox.guard.heavy';
    when(`[t0] ${name} is read`, () => {
      const scene = useBeforeAll(async () => ({
        text: getOneTemplateContentRequired({ name }),
      }));

      then('its requirement-expansion lane reads the expansion rule', () => {
        const run = getOneLaneRunRequired({
          name,
          text: scene.text,
          slug: 'requirement-expansion',
        });
        expect(run).toContain(`--rules ${RULE_EXPANSION_PATH}`);
        expect(run).toContain("--refs '$route/0.wish.md'");
        expect(run).toContain("--refs '$route/1.vision.yield.md'");
        expect(run).toContain(
          "--paths-with '$route/2.1.criteria.blackbox.*.md'",
        );
      });

      then('its judges section has the reviewed? judge', () => {
        const judges = getOneJudgesSectionRequired({
          name,
          text: scene.text,
        });
        expect(judges).toContain('--mechanism reviewed?');
      });
    });
  });

  given('[case3] the blueprint guards', () => {
    const VARIANTS = [
      '3.3.1.blueprint.product.guard.light',
      '3.3.1.blueprint.product.guard.heavy',
    ] as const;
    VARIANTS.forEach((name, index) => {
      when(`[t${index}] ${name} is read`, () => {
        const scene = useBeforeAll(async () => ({
          text: getOneTemplateContentRequired({ name }),
        }));

        then('its requirement-expansion lane reads the expansion rule', () => {
          const run = getOneLaneRunRequired({
            name,
            text: scene.text,
            slug: 'requirement-expansion',
          });
          expect(run).toContain(`--rules ${RULE_EXPANSION_PATH}`);
          expect(run).toContain("--refs '$route/0.wish.md'");
          expect(run).toContain("--refs '$route/1.vision.yield.md'");
          expect(run).toContain("--paths-with '$route/3.3.*.blueprint.*.md'");
        });

        then('its criteria reach matches the size of the route', () => {
          const run = getOneLaneRunRequired({
            name,
            text: scene.text,
            slug: 'requirement-expansion',
          });

          // a light route has no 2.1 guard, so this lane reads all criteria;
          // a heavy route's 2.1 guard grades 2.1, so this lane reads 2.2 and 2.3
          const criteriaPath = name.endsWith('.light')
            ? "--paths-with '$route/2.*.md'"
            : "--paths-with '$route/2.[23].*.md'";
          expect(run).toContain(criteriaPath);
        });

        then('its maintenance lane reads the architect globs', () => {
          const run = getOneLaneRunRequired({
            name,
            text: scene.text,
            slug: 'arch-hazards-maintenance',
          });
          expect(run).toContain(`--rules ${RULE_ARCHITECT_GLOB}`);
        });
      });
    });
  });

  given('[case4] the execution guards', () => {
    const VARIANTS = [
      '5.1.execution.from_vision.guard',
      '5.1.execution.phase0_to_phaseN.guard',
    ] as const;
    VARIANTS.forEach((name, index) => {
      when(`[t${index}] ${name} is read`, () => {
        const scene = useBeforeAll(async () => ({
          text: getOneTemplateContentRequired({ name }),
        }));

        then('its intent lane reads the expansion rule', () => {
          const run = getOneLaneRunRequired({
            name,
            text: scene.text,
            slug: 'behavior-intent-coverage',
          });
          expect(run).toContain(`--rules ${RULE_EXPANSION_PATH}`);
          expect(run).toContain("--refs '$route/0.wish.md'");
          expect(run).toContain("--refs '$route/1.vision.yield.md'");
        });

        then('its maintenance lane reads the architect globs', () => {
          const run = getOneLaneRunRequired({
            name,
            text: scene.text,
            slug: 'arch-hazards-maintenance',
          });
          expect(run).toContain(`--rules ${RULE_ARCHITECT_GLOB}`);
        });
      });
    });
  });

  given('[case6] the vision stone', () => {
    when('[t0] 1.vision.stone is read', () => {
      const scene = useBeforeAll(async () => ({
        text: getOneTemplateContentRequired({ name: '1.vision.stone' }),
      }));

      then('it asks for the promise and the not-ours list', () => {
        expect(scene.text).toContain('## promise');
        expect(scene.text).toContain('## not ours');
      });

      then('its table line is marked as an example', () => {
        expect(scene.text).toContain('| example: ');
      });

      then('it asks for them before the outcome world', () => {
        const world = '## the outcome world';
        expect(
          isSectionBefore({
            text: scene.text,
            first: '## promise',
            second: world,
          }),
        ).toBe(true);
        expect(
          isSectionBefore({
            text: scene.text,
            first: '## not ours',
            second: world,
          }),
        ).toBe(true);
      });
    });
  });

  given('[case7] each behaver rule a lane names', () => {
    const GUARDS = [
      '1.vision.guard.light',
      '1.vision.guard.heavy',
      '2.1.criteria.blackbox.guard.heavy',
      '3.3.1.blueprint.product.guard.light',
      '3.3.1.blueprint.product.guard.heavy',
      '5.1.execution.from_vision.guard',
      '5.1.execution.phase0_to_phaseN.guard',
    ] as const;
    GUARDS.forEach((name, index) => {
      when(`[t${index}] ${name} is read`, () => {
        const scene = useBeforeAll(async () => ({
          paths: getAllBehaverRulePaths({
            text: getOneTemplateContentRequired({ name }),
          }),
        }));

        then('each behaver --rules path names a file that ships', () => {
          expect(scene.paths.length).toBeGreaterThan(0);
          const absent = scene.paths.filter((file) => !existsSync(file));
          expect(absent).toEqual([]);
        });
      });
    });
  });

  given('[case8] the self-review questions that ask for the promise', () => {
    const QUESTIONS = [
      ['1.vision.guard.light', 'does the promise break without it?'],
      ['1.vision.guard.heavy', 'does the promise break without it?'],
      [
        '2.1.criteria.blackbox.guard.heavy',
        "which words of the vision's promise does this criterion serve?",
      ],
      [
        '3.3.1.blueprint.product.guard.light',
        "which words of the vision's promise does this component serve?",
      ],
      [
        '3.3.1.blueprint.product.guard.heavy',
        "which words of the vision's promise does this component serve?",
      ],
    ] as const;
    QUESTIONS.forEach(([name, question], index) => {
      when(`[t${index}] ${name} is read`, () => {
        const scene = useBeforeAll(async () => ({
          text: getOneTemplateContentRequired({ name }),
        }));

        then('a self review asks the promise question', () => {
          expect(scene.text).toContain(question);
        });
      });
    });
  });

  given('[case9] the route globs of the lanes', () => {
    const LANES = [
      ['1.vision.guard.light', 'requirement-collapse'],
      ['1.vision.guard.heavy', 'requirement-collapse'],
      ['2.1.criteria.blackbox.guard.heavy', 'requirement-expansion'],
      ['3.3.1.blueprint.product.guard.light', 'requirement-expansion'],
      ['3.3.1.blueprint.product.guard.heavy', 'requirement-expansion'],
    ] as const;
    LANES.forEach(([name, slug], index) => {
      when(`[t${index}] the ${slug} lane of ${name} is read`, () => {
        const scene = useBeforeAll(async () => ({
          globs: getAllRoutePathGlobs({
            run: getOneLaneRunRequired({
              name,
              text: getOneTemplateContentRequired({ name }),
              slug,
            }),
          }),
          names: getAllEmittedYieldNames(),
        }));

        then('each route glob matches a yield a stone emits', () => {
          expect(scene.globs.length).toBeGreaterThan(0);
          const dark = scene.globs.filter(
            (glob) =>
              !scene.names.some((file) =>
                isRouteGlobMatch({ glob, name: file }),
              ),
          );
          expect(dark).toEqual([]);
        });
      });
    });
  });

  given('[case10] the 5.3 lane of the experience rules', () => {
    when('[t0] 5.3.verification.guard is read', () => {
      const scene = useBeforeAll(async () => ({
        run: getOneLaneRunRequired({
          name: '5.3.verification.guard',
          text: getOneTemplateContentRequired({
            name: '5.3.verification.guard',
          }),
          slug: 'behavior-experience-coverage',
        }),
      }));

      then('it reads the vision yield, where the promise lives', () => {
        expect(scene.run).toContain("--refs '$route/1.vision.yield.md'");
      });
    });
  });

  given('[case11] the promise lane of the vision guards', () => {
    ['1.vision.guard.light', '1.vision.guard.heavy'].forEach((name, index) => {
      when(`[t${index}] ${name} is read`, () => {
        const scene = useBeforeAll(async () => ({
          run: getOneLaneRunRequired({
            name,
            text: getOneTemplateContentRequired({ name }),
            slug: 'requirement-collapse',
          }),
        }));

        then('it reads the yield alone, and refs the experience files', () => {
          expect(scene.run).toContain(
            "--paths-with '$route/1.vision.yield.md'",
          );
          expect(scene.run).toContain(
            "--refs '$route/1.vision.experience*.md'",
          );
        });
      });
    });
  });

  given('[case12] the behaver rules the lanes name', () => {
    const FILES = [
      'rule.require.requirement-collapse.md',
      'rule.require.requirement-collapse.md.min',
      'rule.forbid.requirement-expansion.md',
      'rule.forbid.requirement-expansion.md.min',
    ] as const;
    FILES.forEach((file, index) => {
      when(`[t${index}] ${file} is sought`, () => {
        then('it ships in the behaver role', () => {
          expect(existsSync(path.join(RULES_DIR, file))).toBe(true);
        });
      });
    });
  });
});
