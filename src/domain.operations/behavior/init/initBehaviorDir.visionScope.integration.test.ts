import { execSync } from 'child_process';
import fs from 'fs';
import { MalfunctionError } from 'helpful-errors';
import path from 'path';
import { parseReviewArgs } from 'rhachet-roles-bhrain/cli/review';
import { getAllStones } from 'rhachet-roles-bhrain/sdk/route';
import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

import { initBehaviorDir } from './initBehaviorDir';

/**
 * .what = proves each 1.vision peer lane's scope, as bhrain computes it, holds the experience files
 * .why  = the lanes grade the experience decomposition and its demos. bhrain drops route files
 *         other than `*.yield.md` as paperwork, and a glob that also matches the yield earns no
 *         exemption, so a bind of `$route/1.vision.*.md` alone hands the lanes the yield and
 *         naught else — an "approved" verdict on files the lane never read (bhuild#496)
 *
 * .note = the scope is walked by bhrain's own `getOneReviewScope` — diffs, paths, join, and the
 *         polluter drop — in a real git repo, from the lane's verbatim `run:` line. no brain is
 *         called. the walk is not a declared package export, so it is reached by its dist path;
 *         a bhrain upgrade that moves it fails this suite loud, never silent
 */
const BHRAIN_DIST = path.join(
  __dirname,
  '../../../../node_modules/rhachet-roles-bhrain/dist',
);
/**
 * .what = the slice of bhrain's `getOneReviewScope` contract this suite reads
 * .why  = the package exports map hides the function's own declaration, so the slice is
 *         declared here from `dist/domain.operations/review/getOneReviewScope.d.ts` (0.42.1)
 */
type GetOneReviewScope = (
  input: {
    review: {
      rules: string[];
      diffs?: string;
      paths?: string;
      pathsWith?: string[];
      pathsWout?: string[];
      polluters?: 'drop' | 'keep';
      join?: 'union' | 'intersect';
      refs?: string[];
      output: string;
      focus: 'pull' | 'push';
      goal: 'exhaustive' | 'representative';
    };
    brain: string;
    ruleFiles: string[];
    logDir: string;
    logDirRelative: string;
  },
  context: { cwd: string },
) => Promise<{ targets: { files: string[] } }>;

// note: an untyped require at a package boundary; the cast names the slice declared above.
//       remove once bhrain exports the scope walk (a declared export would type itself)
const { getOneReviewScope } = require(
  path.join(BHRAIN_DIST, 'domain.operations/review/getOneReviewScope.js'),
) as { getOneReviewScope: GetOneReviewScope };

const GUARD_VARIANTS = ['light', 'heavy'] as const;

const ROUTE_REL = '.behavior/v2026_10_19.vision-scope';

/**
 * .what = the vision artifacts a real route holds once the vision stone is written
 * .why  = the lanes must see the yield, the axes, the inventory, and each demo
 */
const VISION_FILES = [
  '0.wish.md',
  '1.vision.yield.md',
  '1.vision.experience.dimensions.md',
  '1.vision.experience.case=_.md',
  '1.vision.experience.case=1.book-a-lesson.md',
];

/**
 * .what = splits a guard `run:` line into argv, as a shell would for its quoted words
 * .why  = the lane's flags must reach bhrain's own parser verbatim
 */
const asArgvOfRun = (input: { run: string }): string[] =>
  [...input.run.matchAll(/'([^']*)'|"([^"]*)"|(\S+)/g)].map(
    (match) => match[1] ?? match[2] ?? match[3]!,
  );

/**
 * .what = the argv a guard would hand `rhx review`, with the guard's vars expanded
 * .why  = mirrors the guard's substitution; `--conversation` is dropped since no round has run
 */
const asReviewArgvOfLane = (input: {
  run: string;
  routeRel: string;
  output: string;
}): string[] => {
  const argv = asArgvOfRun({
    run: input.run
      .replace(/\$route/g, input.routeRel)
      .replace(/"\$output"/g, input.output),
  }).slice(2); // drop `$rhx review`
  const at = argv.indexOf('--conversation');
  return at === -1 ? argv : [...argv.slice(0, at), ...argv.slice(at + 2)];
};

/**
 * .what = a scratch git repo on a feature branch, with a vision route written but uncommitted
 * .why  = `--diffs since-main` must see the route files as this branch's change
 */
const genRepoWithVisionRoute = (input: {
  guard: 'light' | 'heavy';
}): { repoDir: string } => {
  const repoDir = genTempDir({ slug: `vision-scope-${input.guard}` });
  execSync('git init -q -b main', { cwd: repoDir });
  execSync(
    'git -c user.name=bert -c user.email=bert@example.com commit -q --allow-empty -m init',
    { cwd: repoDir },
  );
  execSync('git checkout -q -b feat', { cwd: repoDir });
  const route = path.join(repoDir, ROUTE_REL);
  initBehaviorDir({
    behaviorDir: route,
    behaviorDirRel: ROUTE_REL,
    guard: input.guard,
  });
  VISION_FILES.forEach((file) =>
    fs.writeFileSync(path.join(route, file), `# ${file}\n`),
  );
  return { repoDir };
};

/**
 * .what = writes a stub at each rule and ref path a lane names outside the route
 * .why  = the scope walk enumerates rules and refs; their content is not under test
 */
const setStubsForLaneSupplies = (input: {
  repoDir: string;
  rules: string[];
  refs: string[];
}): void =>
  [...input.rules, ...input.refs]
    .filter((file) => !file.startsWith(ROUTE_REL))
    .forEach((file) => {
      const at = path.join(input.repoDir, file);
      fs.mkdirSync(path.dirname(at), { recursive: true });
      fs.writeFileSync(at, `# ${path.basename(file)}\n`);
    });

describe('initBehaviorDir.visionScope', () => {
  GUARD_VARIANTS.forEach((guard, index) =>
    given(`[case${index + 1}] a vision route, guard=${guard}`, () => {
      const scene = useBeforeAll(async () => {
        const { repoDir } = genRepoWithVisionRoute({ guard });
        const stones = await getAllStones({
          route: path.join(repoDir, ROUTE_REL),
        });
        const lanes =
          stones.find((stone) => stone.name === '1.vision')?.guard?.reviews
            .peer ?? [];
        const walks = await Promise.all(
          lanes.map(async (lane) => {
            const logDir = path.join(repoDir, '.log', lane.slug);
            fs.mkdirSync(logDir, { recursive: true });
            const options = parseReviewArgs(
              asReviewArgvOfLane({
                run: lane.run,
                routeRel: ROUTE_REL,
                output: path.join(logDir, 'output.md'),
              }),
            );
            setStubsForLaneSupplies({
              repoDir,
              rules: options.rules ?? [],
              refs: options.refs ?? [],
            });
            const scope = await getOneReviewScope(
              {
                review: {
                  rules: options.rules ?? [],
                  diffs: options.diffs,
                  paths: options.paths,
                  pathsWith: options.pathsWith,
                  pathsWout: options.pathsWout,
                  polluters: options.polluters as 'drop' | 'keep',
                  join: options.join as 'union' | 'intersect',
                  refs: options.refs,
                  output: options.output!,
                  focus: 'push',
                  goal: 'exhaustive',
                },
                brain: options.brain,
                ruleFiles: options.rules ?? [],
                logDir,
                logDirRelative: path.relative(repoDir, logDir),
              },
              { cwd: repoDir },
            );
            return {
              slug: lane.slug,
              files: [...scope.targets.files].sort(),
              rules: options.rules ?? [],
              refs: options.refs ?? [],
            };
          }),
        );
        const scopes = walks.map(({ slug, files }) => ({ slug, files }));
        const slugGain = 'gain-and-care-at-head';
        const scopesExperience = scopes.filter(
          (scope) => scope.slug !== slugGain,
        );
        const walkGain = walks.find((walk) => walk.slug === slugGain);
        if (!walkGain)
          throw new MalfunctionError('the gain-and-care lane is absent', {
            scopes,
            hint: `does templates/1.vision.guard (light and heavy) declare the ${slugGain} peer review?`,
          });
        const stone = fs.readFileSync(
          path.join(repoDir, ROUTE_REL, '1.vision.stone'),
          'utf-8',
        );
        return { scopes, scopesExperience, walkGain, stone };
      });

      when('[t0] each vision peer lane scope is walked by bhrain', () => {
        then('both experience lanes are present', () => {
          expect(
            scene.scopesExperience.map((scope) => scope.slug).sort(),
          ).toEqual(['dimensional-decomposition', 'experience-coverage']);
        });

        then('the gain-and-care lane reads the yield alone', () => {
          expect(scene.walkGain.files).toContain(
            `${ROUTE_REL}/1.vision.yield.md`,
          );
          expect(scene.walkGain.files).not.toContain(
            `${ROUTE_REL}/1.vision.experience.dimensions.md`,
          );
          expect(scene.walkGain.files).not.toContain(
            `${ROUTE_REL}/1.vision.experience.case=1.book-a-lesson.md`,
          );
        });

        then(
          'every experience lane has the dimensions file and the inventory',
          () => {
            scene.scopesExperience.forEach((scope) => {
              expect(scope.files).toContain(
                `${ROUTE_REL}/1.vision.experience.dimensions.md`,
              );
              expect(scope.files).toContain(
                `${ROUTE_REL}/1.vision.experience.case=_.md`,
              );
            });
          },
        );

        then('every experience lane holds the yield and each demo', () => {
          scene.scopesExperience.forEach((scope) => {
            expect(scope.files).toContain(`${ROUTE_REL}/1.vision.yield.md`);
            expect(scope.files).toContain(
              `${ROUTE_REL}/1.vision.experience.case=1.book-a-lesson.md`,
            );
          });
        });

        then('the gain-and-care lane grades the three new rules', () => {
          const endsWith = (suffix: string) => (file: string) =>
            file.endsWith(suffix);
          expect(
            scene.walkGain.rules.some(
              endsWith('/rule.require.gain-and-care-at-head.md'),
            ),
          ).toBe(true);
          expect(
            scene.walkGain.rules.some(
              endsWith('/rule.forbid.implicit-background.md'),
            ),
          ).toBe(true);
          expect(
            scene.walkGain.rules.some(
              endsWith('/rule.forbid.insider-priors.md'),
            ),
          ).toBe(true);
          expect(scene.walkGain.refs.some(endsWith('/0.wish.md'))).toBe(true);
          expect(
            scene.walkGain.refs.some(
              endsWith('/1.vision.experience.case=_.md'),
            ),
          ).toBe(true);
          expect(
            scene.walkGain.refs.some(endsWith('/rule.forbid.riddles.md')),
          ).toBe(false);
        });

        then('the scopes match the snapshot', () => {
          expect(scene.scopes).toMatchSnapshot();
        });
      });

      when('[t1] the vision stone is read', () => {
        then('its first two headings are the two heads', () => {
          const headings = scene.stone
            .split('\n')
            .filter((line) => line.startsWith('## '));
          expect(headings[0]).toEqual('## what we gain');
          expect(headings[1]).toEqual('## why we care');
          expect(headings).toContain('## the outcome world');
        });

        then('its first lines are snapped', () => {
          expect(
            scene.stone.split('\n').slice(0, 26).join('\n'),
          ).toMatchSnapshot();
        });

        then(
          'it asks for each of the two as a tree of bullets, and no paragraph',
          () => {
            expect(scene.stone.replace(/\s+/g, ' ')).toContain(
              'each of the two is a tree of bullets, and no paragraph',
            );
          },
        );
      });

      when('[t2] the rule of the two heads is read', () => {
        const brief = fs
          .readFileSync(
            path.join(
              __dirname,
              '../../../domain.roles/behaver/briefs/practices/behavior.vision/rule.require.gain-and-care-at-head.md',
            ),
            'utf-8',
          )
          .replace(/\s+/g, ' ');

        then('a later `what this builds` section is no concern', () => {
          expect(brief).toContain(
            '| the two present first, and `what this builds` below | no concern |',
          );
        });

        then('an old header in their place is a nitpick', () => {
          expect(brief).toContain(
            '| an old header (`what this builds`, `why we want <x>`) in their place | nitpick |',
          );
        });

        then(
          'a prior in the opener of a vision is a blocker, and a peer links both ways',
          () => {
            const readBrief = (name: string) =>
              fs
                .readFileSync(
                  path.join(
                    __dirname,
                    `../../../domain.roles/behaver/briefs/practices/behavior.vision/${name}`,
                  ),
                  'utf-8',
                )
                .replace(/\s+/g, ' ');
            const insider = readBrief('rule.forbid.insider-priors.md');
            const insiderMin = readBrief('rule.forbid.insider-priors.md.min');
            const implicit = readBrief('rule.forbid.implicit-background.md');
            const implicitMin = readBrief(
              'rule.forbid.implicit-background.md.min',
            );
            expect(insider).toContain(
              '| a prior in the opener of a vision or a pull description | blocker |',
            );
            expect(insider).toContain(
              '`route`, `stone`, `gate`, `blocker`, `driver`, `fulcrum`',
            );
            expect(insider).toContain('`rule.forbid.implicit-background`');
            expect(insiderMin).toContain('`rule.forbid.implicit-background`');
            expect(implicit).toContain('`rule.forbid.insider-priors`');
            expect(implicitMin).toContain('`rule.forbid.insider-priors`');
            expect(implicit).toContain(
              'below them only, a word that the roles of the route define',
            );
          },
        );

        then(
          'a paragraph in place of the tree is a blocker, and a run-on bullet a nitpick',
          () => {
            expect(brief).toContain(
              '| a paragraph in place of the tree of bullets, in either of the two | blocker |',
            );
            expect(brief).toContain(
              '| a run-on bullet: one bullet with a second "and", "so" or "which" | nitpick |',
            );
          },
        );
      });
    }),
  );
});
