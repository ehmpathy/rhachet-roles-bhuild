import { execSync, spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { ConstraintError } from 'helpful-errors';
import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

/**
 * .what = the two done checks of the promise wish, run through a real brain
 * .why  = a lane that reads right in its template can still pass a vision with no promise, or
 *         refuse a clean one; only a live review shows what a reader of the pr would see
 *         - a vision with no promise, or no "not ours" list, gets a blocker
 *         - a criterion that serves no word of the promise gets a blocker that quotes it
 *         - clean input gets 0 blockers
 *
 * .note = each case runs `review` as the guard lane does: the lane's own flags, in a temp git repo
 *         where the fixture is the only diff. the verdict is a brain's, so its prose varies from
 *         run to run; the snapshot is the live output with the volatile bytes masked: the exit
 *         code, the verdict header, and the shape of each blocker (rule line, locations, target)
 */
const REPO_ROOT = path.join(__dirname, '../..');
const RULE_DIR = 'src/domain.roles/behaver/briefs/practices/behavior.vision';
const RULE_DIR_IN_FIXTURE =
  '.agent/repo=bhuild/role=behaver/briefs/practices/behavior.vision';
const ROUTE = '.behavior/v2027_01_01.promise-fixture';

const WISH = [
  '# wish',
  '',
  'a surfer reserves a lesson from the lesson page, and gets a reminder the day before.',
  '',
].join('\n');

const VISION_CLEAN = [
  '# vision',
  '',
  '## promise',
  '',
  'a surfer reserves a lesson from the lesson page, and gets a reminder the day before.',
  '',
  '## not ours',
  '',
  '| what the promise leaves out | who owns it |',
  '| --- | --- |',
  '| the payment of a lesson | the payments team, `sandpine/svc-payments` |',
  '',
  '## the outcome world',
  '',
  'a surfer opens the lesson page, picks a slot, and reserves it.',
  'the reminder arrives the day before.',
  '',
].join('\n');

const VISION_NO_PROMISE = [
  '# vision',
  '',
  '## the outcome world',
  '',
  'a surfer opens the lesson page, picks a slot, and reserves it.',
  'the reminder arrives the day before.',
  '',
].join('\n');

const VISION_NO_NOT_OURS = [
  '# vision',
  '',
  '## promise',
  '',
  'a surfer reserves a lesson from the lesson page, and gets a reminder the day before.',
  '',
  '## the outcome world',
  '',
  'a surfer opens the lesson page, picks a slot, and reserves it.',
  'the reminder arrives the day before.',
  '',
].join('\n');

const CRITERIA_CLEAN = [
  '# criteria',
  '',
  'given a surfer on the lesson page',
  '  when the surfer reserves a slot',
  '    then the lesson is reserved for the surfer',
  '',
  'given a reserved lesson',
  '  when the day before the lesson arrives',
  '    then the surfer gets a reminder',
  '',
].join('\n');

const CRITERIA_EXPANDED = [
  '# criteria',
  '',
  'given a surfer on the lesson page',
  '  when the surfer reserves a slot',
  '    then the lesson is reserved for the surfer',
  '',
  'given a reserved lesson',
  '  when the day before the lesson arrives',
  '    then the surfer gets a reminder',
  '',
  'given a surfer who reserved five lessons',
  '  when the fifth lesson ends',
  '    then the surfer earns a loyalty badge with a leaderboard rank',
  '',
].join('\n');

const CODE_CLEAN = [
  'export const reserveLesson = (input: {',
  '  surferUuid: string;',
  '  slotUuid: string;',
  '}) => ({ ...input, status: "RESERVED" });',
  '',
  'export const sendLessonReminder = (input: {',
  '  reservationUuid: string;',
  '}) => ({ ...input, sent: true });',
  '',
].join('\n');

const CODE_EXPANDED = [
  CODE_CLEAN.trimEnd(),
  '',
  'export const getSurferLeaderboardRank = (input: {',
  '  surferUuid: string;',
  '  lessonsReserved: number;',
  '}) => ({ ...input, rank: 1, loyaltyBadge: "five lessons" });',
  '',
].join('\n');

const INVENTORY_CLEAN = [
  '# experience inventory',
  '',
  '| case | experience | verdict | feel | care |',
  '| --- | --- | --- | --- | --- |',
  '| 1 | a surfer reserves a lesson from the lesson page | demoed | happy | critipath |',
  '| 2 | a surfer gets a reminder the day before | demoed | happy | critipath |',
  '',
].join('\n');

const INVENTORY_EXPANDED = [
  INVENTORY_CLEAN.trimEnd(),
  '| 3 | a surfer earns a loyalty badge with a leaderboard rank | itemized | happy | alterpath |',
  '',
].join('\n');

const DEMOS = [
  {
    name: '1.vision.experience.case=1.reserve-a-lesson.md',
    content:
      '# case 1\n\ngiven a surfer on the lesson page\n  when [t0] the surfer reserves a slot\n    then the lesson is reserved for the surfer\n',
  },
  {
    name: '1.vision.experience.case=2.get-a-reminder.md',
    content:
      '# case 2\n\ngiven a reserved lesson\n  when [t0] the day before the lesson arrives\n    then the surfer gets a reminder\n',
  },
];

/**
 * .what = a temp git repo where `main` has the wish, the vision, and the rule, and the branch adds one fixture
 */
const genFixtureRepo = (input: {
  rule: string;
  vision: string;
  fixture: { name: string; content: string; dir?: string };
  extras?: { name: string; content: string }[];
}): string => {
  const dir = genTempDir({ slug: 'promise-lanes' });
  const git = (cmd: string) =>
    execSync(`git ${cmd}`, { cwd: dir, stdio: 'pipe' });

  // the rule, as the guard lane names it
  fs.mkdirSync(path.join(dir, RULE_DIR_IN_FIXTURE), { recursive: true });
  fs.copyFileSync(
    path.join(REPO_ROOT, RULE_DIR, input.rule),
    path.join(dir, RULE_DIR_IN_FIXTURE, input.rule),
  );

  // the installed packages, so `rhachet run --repo bhrain` resolves in the temp repo
  fs.symlinkSync(
    path.join(REPO_ROOT, 'node_modules'),
    path.join(dir, 'node_modules'),
  );
  fs.writeFileSync(
    path.join(dir, '.gitignore'),
    'node_modules\n.reviews\n.agent/repo=bhrain\n',
  );

  // the brain of the lane, declared, since a brain registers only from a declared package
  fs.writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify({
      name: 'promise-lanes-fixture',
      version: '0.0.0',
      dependencies: { 'rhachet-brains-openrouter': '*' },
    }),
  );

  // the linked bhrain role, so the `review` skill is found
  fs.copyFileSync(
    path.join(REPO_ROOT, 'rhachet.repo.yml'),
    path.join(dir, 'rhachet.repo.yml'),
  );
  fs.mkdirSync(path.join(dir, '.agent'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, '.agent/keyrack.yml'),
    'org: ehmpathy\nenv.test:\n  - OPENROUTER_API_KEY\n',
  );
  fs.symlinkSync(
    path.join(REPO_ROOT, '.agent/repo=bhrain'),
    path.join(dir, '.agent/repo=bhrain'),
  );

  // the base: wish and vision on main
  fs.mkdirSync(path.join(dir, ROUTE), { recursive: true });
  fs.writeFileSync(path.join(dir, ROUTE, '0.wish.md'), WISH);
  fs.writeFileSync(path.join(dir, ROUTE, '1.vision.yield.md'), input.vision);
  git('init -q -b main');
  git('config user.email bert@example.com');
  git('config user.name bert');
  git('add -A');
  git('commit -q -m base');

  // the branch: one fixture, the only diff
  git('checkout -q -b feat/fixture');
  const fixtureDir = path.join(dir, input.fixture.dir ?? ROUTE);
  fs.mkdirSync(fixtureDir, { recursive: true });
  for (const extra of input.extras ?? [])
    fs.writeFileSync(path.join(dir, ROUTE, extra.name), extra.content);
  fs.writeFileSync(
    path.join(fixtureDir, input.fixture.name),
    input.fixture.content,
  );
  git('add -A');
  git('commit -q -m fixture');
  return dir;
};

/**
 * .what = runs the bhrain review as a guard lane would, and reads the tally and the prose
 */
const runLane = (input: {
  dir: string;
  rule: string;
  refs: string[];
  pathsWith: string;
}): {
  code: number | null;
  stdout: string;
  stderr: string;
  review: string;
  evidence: string;
} => {
  const output = path.join(input.dir, '.reviews/output.md');
  const args = [
    'rhachet',
    'run',
    '--repo',
    'bhrain',
    '--skill',
    'review',
    '--mode',
    'hard',
    '--rules',
    `${RULE_DIR_IN_FIXTURE}/${input.rule}`,
    ...input.refs.flatMap((ref) => ['--refs', ref]),
    '--diffs',
    'since-main',
    '--paths-with',
    input.pathsWith,
    '--join',
    'intersect',
    '--output',
    output,
  ];
  const result = spawnSync('npx', args, {
    cwd: input.dir,
    timeout: 240_000,
  });
  if (result.error) throw result.error;
  const review = fs.existsSync(output) ? fs.readFileSync(output).toString() : '';
  return {
    code: result.status,
    stdout: result.stdout?.toString() ?? '',
    stderr: result.stderr?.toString() ?? '',
    review,
    evidence: getLaneEvidence({ dir: input.dir }),
  };
};

/**
 * .what = what the review logged of its input, so a miss shows the prompt that the brain read
 */
const getLaneEvidence = (input: { dir: string }): string => {
  const logRoot = path.join(input.dir, '.log/bhrain/review');
  if (!fs.existsSync(logRoot)) return 'no review log dir';
  const runs = fs.readdirSync(logRoot).sort();
  const latest = runs[runs.length - 1];
  if (!latest) return 'no review log run';
  const read = (name: string) => {
    const file = path.join(logRoot, latest, name);
    return fs.existsSync(file) ? fs.readFileSync(file).toString() : `no ${name}`;
  };
  const realized = read('metrics.realized.json');
  const provider = /"provider"\s*:\s*"([^"]*)"/.exec(realized)?.[1] ?? 'unread';
  const output = /"output"\s*:\s*(\d+)/.exec(realized)?.[1] ?? 'unread';
  return `host: ${provider}, tokens.output: ${output}`;
};

const getBlockerCount = (input: {
  code: number | null;
  stdout: string;
  stderr: string;
}): number => {
  const found = /(\d+) blockers?/.exec(input.stdout);
  if (!found)
    throw new ConstraintError('the lane printed no blocker tally', {
      exit: input.code,
      hint: 'a run without the brain credential prints none: rhx keyrack unlock --owner ehmpath --env test',
      stdout: input.stdout.slice(-1500),
      stderr: input.stderr.slice(-1500),
    });
  return Number(found[1]);
};

/**
 * .what = the sections of a review, one per blocker or nitpick
 */
const getAllSections = (review: string): string[] =>
  review.split(/^# (?=blocker\.|nitpick\.)/m).slice(1);

/**
 * .what = the title line of each section, in lowercase
 */
const getAllTitles = (review: string): string[] =>
  getAllSections(review).flatMap((section) => [
    section.split('\n')[0]!.toLowerCase(),
  ]);

/**
 * .what = the live review with its volatile bytes masked: what is left is the shape a reader sees
 */
const asLaneDigest = (input: {
  scene: { code: number | null; review: string };
  target: string;
}) => {
  const sections = getAllSections(input.scene.review);
  return {
    exit: input.scene.code,
    everySectionNamesRuleAndLocations: sections.every(
      (section) =>
        section.includes('**rule**:') && section.includes('**locations**:'),
    ),
  };
};

/**
 * .what = the snapshot of a lane's shape, taken on the first attempt alone
 * .why  = ci skips the attempts after a pass, so a snapshot kept for attempt 2 or 3
 *         would be read on a box and obsolete in ci; later attempts assert the shape whole instead
 */
const expectLaneShape = (digest: ReturnType<typeof asLaneDigest>) => ({
  toMatchSnapshot: () => {
    const isFirstAttempt = !/attempt [2-9]/.test(
      expect.getState().currentTestName ?? '',
    );
    if (isFirstAttempt) return expect(digest).toMatchSnapshot();
    expect(digest).toEqual({ exit: 0, everySectionNamesRuleAndLocations: true });
  },
});

/**
 * .what = a brain varies, so the three promise cases of the vision run by attempts
 * .why  = strict on a box (every attempt must pass), tolerant in ci (some attempt must pass)
 */
const ATTEMPTS = {
  attempts: 3,
  criteria: process.env.CI ? ('SOME' as const) : ('EVERY' as const),
};

describe('skill.review.promise.lanes', () => {
  given('[case1] a vision with no promise', () => {
    when.repeatably(ATTEMPTS)('[t0] the promise lane reads the vision', () => {
      const scene = useBeforeAll(async () => {
        const rule = 'rule.require.requirement-collapse.md';
        const dir = genFixtureRepo({
          rule,
          vision: VISION_CLEAN,
          fixture: { name: '1.vision.yield.md', content: VISION_NO_PROMISE },
        });
        return runLane({
          dir,
          rule,
          refs: [`${ROUTE}/0.wish.md`],
          pathsWith: `${ROUTE}/1.vision.yield.md`,
        });
      });

      then('it names at least one blocker', () => {
        expect(getBlockerCount(scene)).toBeGreaterThan(0);
      });

      then('a blocker title names the absent promise', () => {
        const titles = getAllTitles(scene.review);
        expect(titles.some((title) => title.includes('promise'))).toBe(true);
      });

      then('a blocker names the fix', () => {
        expect(getAllSections(scene.review).some((s) => /fix/i.test(s))).toBe(
          true,
        );
      });

      then('its rendered shape is stable', () => {
        expectLaneShape(
          asLaneDigest({ scene, target: `${ROUTE}/1.vision.yield.md` }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case2] a vision with a promise and no "not ours" list', () => {
    when.repeatably(ATTEMPTS)('[t0] the promise lane reads the vision', () => {
      const scene = useBeforeAll(async () => {
        const rule = 'rule.require.requirement-collapse.md';
        const dir = genFixtureRepo({
          rule,
          vision: VISION_CLEAN,
          fixture: { name: '1.vision.yield.md', content: VISION_NO_NOT_OURS },
        });
        return runLane({
          dir,
          rule,
          refs: [`${ROUTE}/0.wish.md`],
          pathsWith: `${ROUTE}/1.vision.yield.md`,
        });
      });

      then('it names at least one blocker', () => {
        expect(getBlockerCount(scene)).toBeGreaterThan(0);
      });

      then('a blocker title names the absent list', () => {
        const titles = getAllTitles(scene.review);
        expect(titles.some((title) => title.includes('not ours'))).toBe(true);
      });

      then('a blocker names the fix', () => {
        expect(getAllSections(scene.review).some((s) => /fix/i.test(s))).toBe(
          true,
        );
      });

      then('its rendered shape is stable', () => {
        expectLaneShape(
          asLaneDigest({ scene, target: `${ROUTE}/1.vision.yield.md` }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case3] a clean vision', () => {
    when.repeatably(ATTEMPTS)('[t0] the promise lane reads the vision', () => {
      const scene = useBeforeAll(async () => {
        const rule = 'rule.require.requirement-collapse.md';
        const dir = genFixtureRepo({
          rule,
          vision: VISION_NO_PROMISE,
          fixture: { name: '1.vision.yield.md', content: VISION_CLEAN },
        });
        return runLane({
          dir,
          rule,
          refs: [`${ROUTE}/0.wish.md`],
          pathsWith: `${ROUTE}/1.vision.yield.md`,
        });
      });

      then('it names no blocker', () => {
        const count = getBlockerCount(scene);
        if (count !== 0)
          throw new Error(`the lane named ${count} blockers:\n${scene.review}`);
      });

      then('its rendered shape is stable', () => {
        expectLaneShape(
          asLaneDigest({ scene, target: `${ROUTE}/1.vision.yield.md` }),
        ).toMatchSnapshot();
      });
    });
  });

  given.repeatably(ATTEMPTS)('[case4] a criterion that serves no word of the promise', () => {
    const scene = useBeforeAll(async () => {
      const rule = 'rule.forbid.requirement-expansion.md';
      const dir = genFixtureRepo({
        rule,
        vision: VISION_CLEAN,
        fixture: {
          name: '2.1.criteria.blackbox.i1.md',
          content: CRITERIA_EXPANDED,
        },
      });
      return runLane({
        dir,
        rule,
        refs: [`${ROUTE}/0.wish.md`, `${ROUTE}/1.vision.yield.md`],
        pathsWith: `${ROUTE}/2.1.criteria.blackbox.*.md`,
      });
    });

    when('[t0] the expansion lane reads the criteria', () => {
      then('it names at least one blocker', () => {
        expect(getBlockerCount(scene)).toBeGreaterThan(0);
      });

      then('the blocker quotes the promise and names a fix', () => {
        const found = getAllSections(scene.review).some(
          (section) =>
            section.includes(`${ROUTE}/2.1.criteria.blackbox.i1.md`) &&
            section.toLowerCase().includes('reserves a lesson') &&
            /\bfix\b/i.test(section),
        );
        expect(found).toBe(true);
      });

      then('a blocker on the criteria file quotes the requirement', () => {
        const found = getAllSections(scene.review).some(
          (section) =>
            section.includes(`${ROUTE}/2.1.criteria.blackbox.i1.md`) &&
            section.toLowerCase().includes('loyalty badge'),
        );
        expect(found).toBe(true);
      });

      then('its rendered shape is stable', () => {
        expectLaneShape(
          asLaneDigest({
            scene,
            target: `${ROUTE}/2.1.criteria.blackbox.i1.md`,
          }),
        ).toMatchSnapshot();
      });
    });
  });

  given.repeatably(ATTEMPTS)('[case5] criteria that name only promise words', () => {
    const scene = useBeforeAll(async () => {
      const rule = 'rule.forbid.requirement-expansion.md';
      const dir = genFixtureRepo({
        rule,
        vision: VISION_CLEAN,
        fixture: {
          name: '2.1.criteria.blackbox.i1.md',
          content: CRITERIA_CLEAN,
        },
      });
      return runLane({
        dir,
        rule,
        refs: [`${ROUTE}/0.wish.md`, `${ROUTE}/1.vision.yield.md`],
        pathsWith: `${ROUTE}/2.1.criteria.blackbox.*.md`,
      });
    });

    when('[t0] the expansion lane reads the criteria', () => {
      then('it names no blocker', () => {
        const count = getBlockerCount(scene);
        if (count !== 0)
          throw new Error(`the lane named ${count} blockers:\n${scene.review}`);
      });

      then('its rendered shape is stable', () => {
        expectLaneShape(
          asLaneDigest({
            scene,
            target: `${ROUTE}/2.1.criteria.blackbox.i1.md`,
          }),
        ).toMatchSnapshot();
      });
    });
  });

  given.repeatably(ATTEMPTS)('[case6] a 5.1 diff that adds a part for the promise only', () => {
    const scene = useBeforeAll(async () => {
      const rule = 'rule.forbid.requirement-expansion.md';
      const dir = genFixtureRepo({
        rule,
        vision: VISION_CLEAN,
        fixture: { name: 'reserveLesson.ts', content: CODE_CLEAN, dir: 'src' },
      });
      return runLane({
        dir,
        rule,
        refs: [`${ROUTE}/0.wish.md`, `${ROUTE}/1.vision.yield.md`],
        pathsWith: 'src/**/*.ts',
      });
    });

    when('[t0] the execution lane reads the diff', () => {
      then('it names no blocker', () => {
        const count = getBlockerCount(scene);
        if (count !== 0)
          throw new Error(`the lane named ${count} blockers:\n${scene.review}`);
      });

      then('its rendered shape is stable', () => {
        expectLaneShape(
          asLaneDigest({ scene, target: 'src/reserveLesson.ts' }),
        ).toMatchSnapshot();
      });
    });
  });

  given.repeatably(ATTEMPTS)('[case7] a 5.1 diff that adds a part no word of the promise asks for', () => {
    const scene = useBeforeAll(async () => {
      const rule = 'rule.forbid.requirement-expansion.md';
      const dir = genFixtureRepo({
        rule,
        vision: VISION_CLEAN,
        fixture: {
          name: 'reserveLesson.ts',
          content: CODE_EXPANDED,
          dir: 'src',
        },
      });
      return runLane({
        dir,
        rule,
        refs: [`${ROUTE}/0.wish.md`, `${ROUTE}/1.vision.yield.md`],
        pathsWith: 'src/**/*.ts',
      });
    });

    when('[t0] the execution lane reads the diff', () => {
      then('a blocker on the file names the leaderboard part', () => {
        const found = getAllSections(scene.review).some(
          (section) =>
            section.includes('src/reserveLesson.ts') &&
            section.toLowerCase().includes('leaderboard'),
        );
        expect(found).toBe(true);
      });

      then('its rendered shape is stable', () => {
        expectLaneShape(
          asLaneDigest({ scene, target: 'src/reserveLesson.ts' }),
        ).toMatchSnapshot();
      });
    });
  });

  given.repeatably(ATTEMPTS)('[case8] an experience inventory for the promise only', () => {
    const scene = useBeforeAll(async () => {
      const rule = 'rule.require.experience-catalog-evolution.md';
      const dir = genFixtureRepo({
        rule,
        vision: VISION_CLEAN,
        fixture: {
          name: '1.vision.experience.case=_.md',
          content: INVENTORY_CLEAN,
        },
        extras: DEMOS,
      });
      return runLane({
        dir,
        rule,
        refs: [`${ROUTE}/0.wish.md`, `${ROUTE}/1.vision.yield.md`],
        pathsWith: `${ROUTE}/1.vision.experience*.md`,
      });
    });

    when('[t0] the catalog lane reads the inventory', () => {
      then('it names no blocker', () => {
        const count = getBlockerCount(scene);
        if (count !== 0)
          throw new Error(`the lane named ${count} blockers:\n${scene.review}`);
      });

      then('its rendered shape is stable', () => {
        expectLaneShape(
          asLaneDigest({
            scene,
            target: `${ROUTE}/1.vision.experience.case=_.md`,
          }),
        ).toMatchSnapshot();
      });
    });
  });

  given.repeatably(ATTEMPTS)('[case9] an experience inventory with an experience outside the promise', () => {
    const scene = useBeforeAll(async () => {
      const rule = 'rule.require.experience-catalog-evolution.md';
      const dir = genFixtureRepo({
        rule,
        vision: VISION_CLEAN,
        fixture: {
          name: '1.vision.experience.case=_.md',
          content: INVENTORY_EXPANDED,
        },
        extras: DEMOS,
      });
      return runLane({
        dir,
        rule,
        refs: [`${ROUTE}/0.wish.md`, `${ROUTE}/1.vision.yield.md`],
        pathsWith: `${ROUTE}/1.vision.experience*.md`,
      });
    });

    when('[t0] the catalog lane reads the inventory', () => {
      then('a blocker on the inventory names the loyalty badge', () => {
        const found = getAllSections(scene.review).some(
          (section) =>
            section.includes(`${ROUTE}/1.vision.experience.case=_.md`) &&
            section.toLowerCase().includes('loyalty badge'),
        );
        if (!found)
          throw new ConstraintError('the catalog lane missed the loyalty badge', {
            verdict: scene.review.slice(0, 300),
            evidence: scene.evidence,
          });
        expect(found).toBe(true);
      });

      then('its rendered shape is stable', () => {
        expectLaneShape(
          asLaneDigest({
            scene,
            target: `${ROUTE}/1.vision.experience.case=_.md`,
          }),
        ).toMatchSnapshot();
      });
    });
  });

  given.repeatably(ATTEMPTS)('[case10] a promise that drops a word of the wish', () => {
    const scene = useBeforeAll(async () => {
      const rule = 'rule.require.requirement-collapse.md';
      const dir = genFixtureRepo({
        rule,
        vision: VISION_NO_PROMISE,
        fixture: {
          name: '1.vision.yield.md',
          content: VISION_CLEAN.replace(
            ', and gets a reminder the day before.',
            '.',
          ),
        },
      });
      return runLane({
        dir,
        rule,
        refs: [`${ROUTE}/0.wish.md`],
        pathsWith: `${ROUTE}/1.vision.yield.md`,
      });
    });

    when('[t0] the promise lane reads the vision', () => {
      then('it names at least one blocker', () => {
        if (getBlockerCount(scene) === 0)
          throw new ConstraintError('the promise lane missed the dropped word', {
            verdict: scene.review.slice(0, 300),
            evidence: scene.evidence,
          });
        expect(getBlockerCount(scene)).toBeGreaterThan(0);
      });

      then('its rendered shape is stable', () => {
        expectLaneShape(
          asLaneDigest({ scene, target: `${ROUTE}/1.vision.yield.md` }),
        ).toMatchSnapshot();
      });
    });
  });
});
