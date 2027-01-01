import { execSync, spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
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
 *         where the fixture is the only diff. the verdict is a brain's, so the checks read the
 *         tally and a quote, never a snapshot of the prose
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

/**
 * .what = a temp git repo where `main` has the wish, the vision, and the rule, and the branch adds one fixture
 */
const genFixtureRepo = (input: {
  rule: string;
  vision: string;
  fixture: { name: string; content: string };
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
  git('config user.email test@example.com');
  git('config user.name "Test Human"');
  git('add -A');
  git('commit -q -m base');

  // the branch: one fixture, the only diff
  git('checkout -q -b feat/fixture');
  fs.writeFileSync(
    path.join(dir, ROUTE, input.fixture.name),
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
}): { code: number | null; stdout: string; stderr: string; review: string } => {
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

  // keep the review in the gitignored log dir, so a reader of a run sees what the brain said
  const logDir = path.join(REPO_ROOT, '.log/promise-lanes');
  fs.mkdirSync(logDir, { recursive: true });
  fs.writeFileSync(
    path.join(logDir, `${input.rule}.${path.basename(input.dir)}.md`),
    review,
  );
  return {
    code: result.status,
    stdout: result.stdout?.toString() ?? '',
    stderr: result.stderr?.toString() ?? '',
    review,
  };
};

const getBlockerCount = (input: {
  code: number | null;
  stdout: string;
  stderr: string;
}): number => {
  const found = /(\d+) blockers?/.exec(input.stdout);
  if (!found)
    throw new Error(
      `the lane printed no blocker tally (exit ${input.code})\nstdout: ${input.stdout.slice(-1500)}\nstderr: ${input.stderr.slice(-1500)}`,
    );
  return Number(found[1]);
};

describe('skill.review.promise.lanes', () => {
  given('[case1] a vision with no promise', () => {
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

    when('[t0] the promise lane reads the vision', () => {
      then('it names at least one blocker', () => {
        expect(getBlockerCount(scene)).toBeGreaterThan(0);
      });

      then('the blocker names the absent promise', () => {
        expect(scene.review.toLowerCase()).toContain('promise');
      });
    });
  });

  given('[case2] a vision with a promise and no "not ours" list', () => {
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

    when('[t0] the promise lane reads the vision', () => {
      then('it names at least one blocker', () => {
        expect(getBlockerCount(scene)).toBeGreaterThan(0);
      });

      then('the blocker names the absent list', () => {
        expect(scene.review.toLowerCase()).toContain('not ours');
      });
    });
  });

  given('[case3] a clean vision', () => {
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

    when('[t0] the promise lane reads the vision', () => {
      then('it names no blocker', () => {
        const count = getBlockerCount(scene);
        if (count !== 0)
          throw new Error(`the lane named ${count} blockers:\n${scene.review}`);
      });
    });
  });

  given('[case4] a criterion that serves no word of the promise', () => {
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

      then('the blocker quotes the requirement', () => {
        expect(scene.review.toLowerCase()).toContain('loyalty badge');
      });
    });
  });

  given('[case5] criteria that name only promise words', () => {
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
    });
  });
});
