import fs from 'fs';
import path from 'path';
import { genTempDir, given, then, useBeforeAll, useThen, when } from 'test-fns';
import { pathToFileURL } from 'url';

import {
  genConsumerRepo,
  runRhachetSkill,
  setShepherdLinked,
} from '../.test/infra';
import { asRoadmapTodayMasked } from '../../src/.test/utils/asRoadmapTodayMasked';
import { asRoadmapVersionToday } from '../../src/.test/utils/asRoadmapVersionToday';
import { genCrewTreeOnDisk } from '../../src/.test/utils/genCrewTreeOnDisk';
import { asSnapshotStable } from '../role=behaver/.test/skill.init.behavior.utils';

const APPENDIX = '.behavior/v2026_12_01.lesson-reminders/appendix';
const CONTENT = `${APPENDIX}/roadmap.content.v2026.12.01.n001.json`;
const PAGE = `${APPENDIX}/roadmap.v2026.12.01.n001.html`;
// a post is named by the day it is made: today, by the clock
const VERSION_POSTED = asRoadmapVersionToday({ iteration: 2 });
const CONTENT_POSTED = `${APPENDIX}/roadmap.content.${VERSION_POSTED}.json`;
const PAGE_POSTED = `${APPENDIX}/roadmap.${VERSION_POSTED}.html`;

/**
 * .what = the demo roadmap: one task, whole enough to draw, and late since day 0 is long past
 * .note = the scene gives the task its crew's tree, which sits on this disk, so no read leaves this host
 */
const ROADMAP = {
  meta: {
    title: 'sandpine lesson reminders',
    what: 'every surfer gets a text the day before a lesson',
    version: 'v2026.12.01.n001',
    built: '2019-12-31',
    status: 'draft',
    roadmap: {
      name: '4.1.roadmap.yield.md',
      source: '.behavior/v2026_12_01.lesson-reminders/4.1.roadmap.yield.md',
      tree: { repo: 'sandpine/svc-lessons', branch: 'feat/lesson-reminders' },
    },
    rollout: {
      kind: 'one release per task',
      note: 'the reminders go live.',
      cutover: 'M1.1.1B',
    },
    day0: '2020-01-01',
    critPath: ['M1.1.1B'],
  },
  decisions: [],
  majors: [
    { slug: 'M1', title: 'reminders', what: 'a surfer is reminded of a lesson' },
  ],
  minors: [{ slug: 'M1.1', what: 'swell forecasts' }],
  tasks: [
    {
      slug: 'M1.1.1B',
      title: 'reminder sends on schedule',
      repo: 'sandpine/svc-lessons',
      size: [3, 1],
      waits: [],
      calls: [],
      steps: ['😶 write the sender'],
      benefit: 'a surfer is reminded',
      why: 'a lesson is not missed',
      how: ['send the reminder'],
    },
  ],
};

/**
 * .what = the output with each day count masked
 * .why = a pulse counts days by the clock; the words are the contract
 */
const asDaysMasked = (stdout: string): string =>
  asPostDayMasked(asSnapshotStable(stdout))
    .replace(/\b\d+\.\d\b/g, 'N.N')
    .replace(/\bday \d+/g, 'day N');

/**
 * .what = the output with the day of the post masked, in its own line and in each version it names
 * .why = a pull posts as of the day it runs, by the clock
 */
const asPostDayMasked = (stdout: string): string =>
  asRoadmapTodayMasked(stdout).replace(/posted: \d{4}-\d{2}-\d{2}/, 'posted: {TODAY}');

/**
 * .why = a shepherd reaches each roadmap skill by `rhx`, from a repo that linked the role; the
 *        suites beside the skills run them by path, so only this one proves that reach, and that
 *        the pulse finds the render through it
 * .note = each step reads what the last one wrote: the pull posts v2 from the crew's tree, and the
 *         check and the pulse read v2
 */
describe('roadmap skills acceptance (as consumer)', () => {
  given('[case1] a consumer with the shepherd role and one roadmap', () => {
    const scene = useBeforeAll(async () => {
      const { repoDir } = genConsumerRepo({
        prefix: 'roadmap-journey',
        branchName: 'lesson-reminders',
      });
      setShepherdLinked({ repoDir });
      fs.mkdirSync(path.join(repoDir, APPENDIX), { recursive: true });
      const crew = genCrewTreeOnDisk({ slug: 'roadmap-journey' });
      fs.writeFileSync(
        path.join(repoDir, CONTENT),
        JSON.stringify(
          {
            ...ROADMAP,
            tasks: [{ ...ROADMAP.tasks[0], tree: crew.tree }],
          },
          null,
          2,
        ),
      );
      // the pull and the pulse keep what they read in the os temp dir: give this journey its own
      const tmp = genTempDir({ slug: 'roadmap-journey-tmp' });
      return { repoDir, crew, tmp };
    });

    const run = (skill: string, args: string) =>
      runRhachetSkill({
        repo: 'bhuild',
        role: 'shepherd',
        skill,
        args,
        repoDir: scene.repoDir,
        env: { ...scene.crew.env, TMPDIR: scene.tmp },
      });

    when('[t0] the shepherd sets the brand of its pages', () => {
      const result = useThen('the skill runs', () =>
        run('roadmap.brand.set', `--colors.ink '#2B4916' --mode apply`),
      );

      then('the brand is written', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.stdout).toContain('ink: #2B4916');
        expect(asSnapshotStable(result.stdout)).toMatchSnapshot();
      });
    });

    when('[t1] it renders the roadmap', () => {
      const result = useThen('the skill runs', () =>
        run('roadmap.render.set', `--content ${CONTENT} --into ${PAGE}`),
      );

      then('the page is drawn, and wears the brand', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        const page = fs.readFileSync(path.join(scene.repoDir, PAGE), 'utf8');
        expect(page).toContain('M1.1.1B');
        expect(page).toContain('--ink: #2B4916;');
        expect(asSnapshotStable(result.stdout)).toMatchSnapshot();
      });
    });

    when('[t2] it renders into the same page again', () => {
      const result = useThen('the skill runs', () =>
        run('roadmap.render.set', `--content ${CONTENT} --into ${PAGE}`),
      );

      then('it is refused with exit 2, and the fix named', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.output).toContain('page already present');
        expect(result.output).toContain('fix:');
        expect(asSnapshotStable(result.output)).toMatchSnapshot();
      });
    });

    when('[t3] it pulls the progress of each task', () => {
      const result = useThen('the skill runs', () =>
        run(
          'roadmap.progress.set',
          `--from trees --mode apply --clones ${scene.crew.clones}`,
        ),
      );

      then('it reads the tree of the crew, and posts version 2', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.stdout).toContain('M1.1.1B: stone 2 of 3');
        expect(result.stdout).toContain(`posted: ${CONTENT_POSTED}`);
        expect(
          asPostDayMasked(asSnapshotStable(result.stdout)),
        ).toMatchSnapshot();
      });
    });

    when('[t4] it asks what runs behind', () => {
      const result = useThen('the skill runs', () =>
        run('roadmap.progress.get', '--now 2020-01-10'),
      );

      then('it reads version 2, names the late task and the day lost', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.output).toContain(`--content ${CONTENT_POSTED}`);
        expect(result.output).toContain('M1.1.1B release-late');
        expect(result.output).toContain('slipped 6d');
        expect(
          asPostDayMasked(asSnapshotStable(result.output)),
        ).toMatchSnapshot();
      });
    });

    when('[t5] a pulse runs, and version 2 has no page yet', () => {
      const result = useThen('the skill runs', () =>
        run('roadmap.pulse', `--clones ${scene.crew.clones}`),
      );

      then('it draws the page through rhx, and alarms the late task', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.output).toContain(`rendered: ${PAGE_POSTED}`);
        expect(result.output).toContain('M1.1.1B release-late');
        expect(
          fs.readFileSync(path.join(scene.repoDir, PAGE_POSTED), 'utf8'),
        ).toContain('4.1.roadmap, yield');
        expect(asDaysMasked(result.output)).toMatchSnapshot();
      });
    });

    when('[t6] a human asks for the url of the page', () => {
      const result = useThen('the skill runs', () =>
        run('roadmap.render.get', '--output url'),
      );

      then('the last line is the url of the page the pulse drew', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        const page = fs.realpathSync(path.join(scene.repoDir, PAGE_POSTED));
        expect(result.stdout.trim().split('\n').pop()).toEqual(
          pathToFileURL(page).href,
        );
      });
    });

    when('[t7] a human asks for the brand of the pages', () => {
      const result = useThen('the skill runs', () =>
        run('roadmap.brand.get', ''),
      );

      then('it shows the color the shepherd set', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.stdout).toContain('ink: #2B4916');
        expect(result.stdout).not.toContain('✨');
      });
    });
  });
});
