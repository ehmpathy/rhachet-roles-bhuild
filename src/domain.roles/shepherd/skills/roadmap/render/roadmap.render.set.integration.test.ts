import * as fs from 'fs';
import * as path from 'path';
import { genTempDir, given, then, useBeforeAll, useThen, when } from 'test-fns';

import { invokeSkillViaBash } from '../../../../../.test/utils/invokeSkillViaBash';

const SKILL = path.join(__dirname, 'roadmap.render.set.sh');

/**
 * .what = a small roadmap for a surf school: lesson reminders, board rentals, swell forecasts
 * .why = the skill draws any roadmap from its content file alone; this one has a build wait,
 *        a prove wait, a call, and a cutover, so each rule of the render is reachable */
const asRoadmap = (input: { built?: string; day0?: string }) => ({
  meta: {
    title: 'sandpine lesson reminders',
    what: 'every surfer gets a text the day before a lesson',
    version: 'v2026.12.01.n001',
    built: input.built ?? '2026-12-01',
    status: 'draft',
    roadmap: {
      name: '4.1.roadmap.yield.md',
      source:
        '.behavior/v2026_12_01.feat-lesson-reminders/4.1.roadmap.yield.md',
      tree: { repo: 'sandpine/svc-lessons', branch: 'feat/lesson-reminders' },
    },
    rollout: {
      kind: 'one release per task',
      note: 'the reminders go live once the forecast feed is proven.',
      cutover: 'M1.1.2F',
    },
    day0: input.day0 ?? '2026-12-02',
    critPath: ['M1.0.1B', 'M1.0.2F', 'M1.1.2F'],
  },
  decisions: [
    {
      slug: 'M0.1',
      title: 'which channel sends the reminder',
      status: 'open',
    },
  ],
  majors: [
    {
      slug: 'M1',
      title: 'reminders',
      what: 'a surfer is reminded of a lesson',
    },
  ],
  minors: [
    { slug: 'M1.0', what: 'board rentals and lesson reminders' },
    { slug: 'M1.1', what: 'swell forecasts' },
  ],
  tasks: [
    {
      slug: 'M1.0.1B',
      title: 'board rentals api',
      repo: 'sandpine/svc-lessons',
      size: [2, 1],
      waits: [],
      calls: ['M0.1'],
      steps: ['😶 write the api', '⚙️ cicd releases'],
      benefit: 'a board can be rented for a lesson',
      why: 'a reminder names the board a surfer rents',
      how: ['add the rental record', 'expose it'],
    },
    {
      slug: 'M1.0.2F',
      title: 'lesson reminders screen',
      repo: 'sandpine/svc-lessons',
      size: [1, 1],
      waits: [
        ['M1.0.1B', 'build', 'the rental api', 'the api returns a rental'],
      ],
      calls: [],
      steps: ['😶 build the screen', '👇 review the pull'],
      benefit: 'a surfer sees their next lesson',
      why: 'the reminder is read on a screen',
      how: ['render the next lesson'],
    },
    {
      slug: 'M1.1.1B',
      title: 'swell forecasts feed',
      repo: 'sandpine/svc-lessons',
      size: [1, 1],
      waits: [],
      calls: [],
      steps: ['😶 pull the feed'],
      benefit: 'the school knows the swell',
      why: 'a lesson moves when the swell is flat',
      how: ['read the feed'],
    },
    {
      slug: 'M1.1.2F',
      title: 'swell note on the reminder',
      repo: 'sandpine/svc-lessons',
      size: [1, 1],
      waits: [
        ['M1.0.2F', 'prove', 'the screen is live', 'a surfer saw it'],
        ['M1.1.1B', 'build', 'the feed', 'the feed returns a swell'],
      ],
      calls: [],
      steps: ['😶 add the note', '👇 review the pull'],
      benefit: 'a reminder says whether the swell is up',
      why: 'a surfer decides to come with the swell in view',
      how: ['add the swell line'],
    },
  ],
});

const SLUGS = ['M1.0.1B', 'M1.0.2F', 'M1.1.1B', 'M1.1.2F'];

const writeJson = (input: { dir: string; name: string; content: unknown }) => {
  const file = path.join(input.dir, input.name);
  fs.writeFileSync(file, JSON.stringify(input.content, null, 2));
  return file;
};

describe('roadmap.render.set.sh', () => {
  given('[case1] the skill is asked for help', () => {
    when('[t0] --help runs', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({ skill: SKILL, args: ['--help'] }),
      );

      then('it exits 0', () => {
        expect(result.exitCode).toEqual(0);
      });

      then('the help says what, why, usage, and guarantee', () => {
        for (const part of ['.what', '.why', 'usage:', 'guarantee:'])
          expect(result.stdout).toContain(part);
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case2] a sandpine roadmap in a repo', () => {
    const scene = useBeforeAll(async () => {
      const dir = genTempDir({ slug: 'roadmap-render-case2', git: true });
      const content = writeJson({
        dir,
        name: 'roadmap.json',
        content: asRoadmap({}),
      });
      return { dir, content, page: path.join(dir, 'roadmap.html') };
    });

    when('[t0] it is rendered into a new page', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--content', scene.content, '--into', scene.page],
          cwd: scene.dir,
        }),
      );

      then('it exits 0', () => {
        expect(result.exitCode).toEqual(0);
      });

      then('the page exists and has each task slug', () => {
        expect(fs.existsSync(scene.page)).toEqual(true);
        const html = fs.readFileSync(scene.page, 'utf-8');
        for (const slug of SLUGS) expect(html).toContain(slug);
      });

      then(
        'the content slot of the page is snapped, in place of the whole page',
        () => {
          // the page is a static template plus this one slot, so the slot is the contract
          const html = fs.readFileSync(scene.page, 'utf-8');
          const slot =
            /<script type="application\/json" id="roadmap-content">([\s\S]*?)<\/script>/.exec(
              html,
            );
          expect(slot).not.toBeNull();
          expect(JSON.parse(slot?.[1] ?? 'null').tasks).toHaveLength(
            SLUGS.length,
          );
          // one key per line, so a diff names the key that moved
          expect(
            JSON.stringify(JSON.parse(slot?.[1] ?? 'null'), null, 2),
          ).toMatchSnapshot();
        },
      );

      then('every slot is filled, and the logo travels in the page', () => {
        const html = fs.readFileSync(scene.page, 'utf-8');
        expect(html).not.toContain('__ROADMAP_');
        expect(html).toContain('src="data:image/svg+xml;base64,');
      });

      then('the footer names the version of the template that drew it', () => {
        const { version } = JSON.parse(
          fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf-8'),
        );
        expect(fs.readFileSync(scene.page, 'utf-8')).toContain(`>v${version}<`);
      });
    });

    when('[t1] it is rendered again into the same page, by default', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--content', scene.content, '--into', scene.page],
          cwd: scene.dir,
        }),
      );

      then('it refuses with exit 2 and says the fix', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('--idem upsert');
        // the temp path of the repo is host bytes, so it is masked
        expect(result.stderr.split(scene.dir).join('<repo>')).toMatchSnapshot();
      });
    });

    when('[t2] it is rendered again into the same page, with upsert', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: [
            '--content',
            scene.content,
            '--into',
            scene.page,
            '--idem',
            'upsert',
          ],
          cwd: scene.dir,
        }),
      );

      then('it exits 0', () => {
        expect(result.exitCode).toEqual(0);
      });
    });
  });

  given('[case2b] a sandpine roadmap, rendered by relative paths', () => {
    const scene = useBeforeAll(async () => {
      const dir = genTempDir({
        slug: 'roadmap-render-case2b',
        git: true,
      });
      writeJson({ dir, name: 'roadmap.json', content: asRoadmap({}) });
      return { dir };
    });

    when('[t0] it is rendered into a new page', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--content', 'roadmap.json', '--into', 'roadmap.html'],
          cwd: scene.dir,
        }),
      );

      then('it exits 0 and says what it wrote', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case3] a roadmap with a wait that names a later task', () => {
    const scene = useBeforeAll(async () => {
      const dir = genTempDir({ slug: 'roadmap-render-case3', git: true });
      const roadmap = asRoadmap({});
      const [first, second, ...rest] = roadmap.tasks;
      const content = writeJson({
        dir,
        name: 'later.json',
        content: { ...roadmap, tasks: [second, first, ...rest] },
      });
      return { dir, content, page: path.join(dir, 'later.html') };
    });

    when('[t0] it is rendered', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--content', scene.content, '--into', scene.page],
          cwd: scene.dir,
        }),
      );

      then('it refuses with exit 2, with the task and the wait in view', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('M1.0.2F waits on M1.0.1B');
        expect(result.stderr).toContain('no earlier task');
        expect(result.stderr).toContain(
          'fix: order the tasks so each follows every task it waits on; a wait points only at a lower number',
        );
        expect(result.stderr).toMatchSnapshot();
      });

      then('it writes no page', () => {
        expect(fs.existsSync(scene.page)).toEqual(false);
      });
    });
  });

  given('[case4] a roadmap with a wait that names an absent task', () => {
    const scene = useBeforeAll(async () => {
      const dir = genTempDir({ slug: 'roadmap-render-case4', git: true });
      const roadmap = asRoadmap({});
      const [first, ...rest] = roadmap.tasks;
      const content = writeJson({
        dir,
        name: 'absent.json',
        content: {
          ...roadmap,
          tasks: [
            { ...first, waits: [['M9.9.9B', 'build', 'a ghost', 'none']] },
            ...rest,
          ],
        },
      });
      return { dir, content, page: path.join(dir, 'absent.html') };
    });

    when('[t0] it is rendered', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--content', scene.content, '--into', scene.page],
          cwd: scene.dir,
        }),
      );

      then('it refuses with exit 2, with the absent task in view', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('M9.9.9B, a task the roadmap lacks');
        expect(result.stderr).toContain('fix: correct the slug');
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given(
    '[case5] a roadmap whose day 0 is not the day after it was built',
    () => {
      const scene = useBeforeAll(async () => {
        const dir = genTempDir({ slug: 'roadmap-render-case5', git: true });
        const content = writeJson({
          dir,
          name: 'day0.json',
          content: asRoadmap({ built: '2026-12-01', day0: '2026-12-03' }),
        });
        return { dir, content, page: path.join(dir, 'day0.html') };
      });

      when('[t0] it is rendered', () => {
        const result = useThen('the skill runs', () =>
          invokeSkillViaBash({
            skill: SKILL,
            args: ['--content', scene.content, '--into', scene.page],
            cwd: scene.dir,
          }),
        );

        then('it refuses with exit 2, and says the day it wants', () => {
          expect(result.exitCode).toEqual(2);
          expect(result.stderr).toContain('is not the day after meta.built');
          expect(result.stderr).toContain('2026-12-02');
          expect(result.stderr).toMatchSnapshot();
        });
      });
    },
  );

  given('[case6] a roadmap that has no tasks key', () => {
    const scene = useBeforeAll(async () => {
      const dir = genTempDir({ slug: 'roadmap-render-case6', git: true });
      const { tasks: _tasks, ...bare } = asRoadmap({});
      const content = writeJson({ dir, name: 'bare.json', content: bare });
      return { dir, content, page: path.join(dir, 'bare.html') };
    });

    when('[t0] it is rendered', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--content', scene.content, '--into', scene.page],
          cwd: scene.dir,
        }),
      );

      then('it refuses with exit 2, with the absent key in view', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('content lacks key: tasks');
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case7] a content file in another repo', () => {
    const scene = useBeforeAll(async () => {
      const dir = genTempDir({ slug: 'roadmap-render-case7', git: true });
      const dirOther = genTempDir({
        slug: 'roadmap-render-case7-other',
        git: true,
      });
      const content = writeJson({
        dir: dirOther,
        name: 'board-rentals.json',
        content: asRoadmap({}),
      });
      const contentOwn = writeJson({
        dir,
        name: 'lesson-reminders.json',
        content: asRoadmap({}),
      });
      return {
        dir,
        dirOther,
        content,
        contentOwn,
        page: path.join(dir, 'outside.html'),
      };
    });

    when('[t0] it is rendered from the repo that owns the page', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--content', scene.content, '--into', scene.page],
          cwd: scene.dir,
        }),
      );

      then('it refuses with exit 2, and says where to copy the content', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('path must be within the repo');
        expect(result.stderr).toContain(
          "fix: copy the content into this repo's route appendix, then render from there",
        );
        // the temp path of the content file is host bytes, so it is masked
        expect(
          result.stderr.split(scene.content).join('<content>'),
        ).toMatchSnapshot();
      });

      then('it writes no page', () => {
        expect(fs.existsSync(scene.page)).toEqual(false);
      });
    });

    when('[t1] the page, not the content, is outside the repo', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: [
            '--content',
            scene.contentOwn,
            '--into',
            path.join(scene.dirOther, 'page.html'),
          ],
          cwd: scene.dir,
        }),
      );

      then('it refuses with exit 2, and its fix is about the page', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('fix: pass --into a page');
        // the temp path of the other repo is host bytes, so it is masked
        expect(
          result.stderr.split(scene.dirOther).join('<elsewhere>'),
        ).toMatchSnapshot();
      });

      then('it writes no page', () => {
        expect(fs.existsSync(path.join(scene.dirOther, 'page.html'))).toEqual(
          false,
        );
      });
    });

    when('[t2] the page is in a directory that does not exist', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--content', scene.contentOwn, '--into', 'absent/page.html'],
          cwd: scene.dir,
        }),
      );

      then('it refuses with exit 2, and names the directory', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('directory not found: absent');
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case8] input the skill must refuse, each by its own message', () => {
    type Roadmap = ReturnType<typeof asRoadmap>;
    // a roadmap with each task rewritten by the given function
    const asRoadmapWithTasks = (
      roadmap: Roadmap,
      rewrite: (task: Roadmap['tasks'][number], i: number) => unknown,
    ) => ({
      ...roadmap,
      tasks: roadmap.tasks.reduce<unknown[]>(
        (acc, task, i) => [...acc, rewrite(task, i)],
        [],
      ),
    });
    const ARGS = ['--content', 'roadmap.json', '--into', 'out.html'];
    const REFUSALS: {
      name: string;
      args: string[];
      roadmap: ((roadmap: Roadmap) => unknown) | string | null;
    }[] = [
      { name: 'an unknown option', args: ['--nonesuch'], roadmap: null },
      { name: 'no --content and no --into', args: [], roadmap: null },
      {
        name: 'an absent content file',
        args: ['--content', 'nonesuch.json', '--into', 'out.html'],
        roadmap: null,
      },
      {
        name: 'a bad --idem',
        args: [...ARGS, '--idem', 'nonesuch'],
        roadmap: (p) => p,
      },
      {
        name: 'a content file that is no json',
        args: ARGS,
        roadmap: '{ not json',
      },
      {
        name: 'a roadmap whose meta lacks a key',
        args: ARGS,
        roadmap: (p) => ({ ...p, meta: { ...p.meta, title: undefined } }),
      },
      {
        name: 'a wait of an unknown kind',
        args: ARGS,
        roadmap: (p) =>
          asRoadmapWithTasks(p, (t) => ({
            ...t,
            waits: t.waits.reduce<unknown[]>(
              (acc, w) => [...acc, [w[0], 'nonesuch', ...w.slice(2)]],
              [],
            ),
          })),
      },
      {
        name: 'a call to an undeclared decision',
        args: ARGS,
        roadmap: (p) =>
          asRoadmapWithTasks(p, (t) => ({
            ...t,
            calls: t.calls.length ? ['M9.9'] : [],
          })),
      },
      {
        name: 'a day 0 that is not the day after built',
        args: ARGS,
        roadmap: (p) => ({ ...p, meta: { ...p.meta, day0: '2027-01-01' } }),
      },
      {
        name: 'progress dates out of order',
        args: ARGS,
        roadmap: (p) => {
          // asOf is posted with progress, so the guard on the dates is the one that fires
          const metaPosted = { ...p.meta, asOf: '2026-12-06' };
          return asRoadmapWithTasks({ ...p, meta: metaPosted }, (t, i) =>
            i === 0
              ? {
                  ...t,
                  progress: {
                    started: '2026-12-05',
                    shippable: '2026-12-03',
                    released: null,
                  },
                }
              : t,
          );
        },
      },
      {
        name: 'progress that started before day 0',
        args: ARGS,
        roadmap: (p) => {
          const metaPosted = { ...p.meta, asOf: '2026-12-06' };
          return asRoadmapWithTasks({ ...p, meta: metaPosted }, (t, i) =>
            i === 0
              ? {
                  ...t,
                  progress: {
                    started: '2000-01-01',
                    shippable: null,
                    released: null,
                  },
                }
              : t,
          );
        },
      },
      {
        name: 'dispatched work that waits on directional work',
        args: ARGS,
        roadmap: (p) => ({
          ...p,
          majors: [
            ...p.majors,
            {
              slug: 'M2',
              title: 'forecast widget',
              what: 'a spot forecast',
              directional: true,
            },
          ],
          tasks: [
            { ...p.tasks[0]!, slug: 'M2.0.1B', waits: [], calls: [] },
            {
              ...p.tasks[0]!,
              waits: [['M2.0.1B', 'build', 'the widget api', 'it answers']],
            },
            ...p.tasks.slice(1),
          ],
        }),
      },
      {
        name: 'a critical path that names directional work',
        args: ARGS,
        roadmap: (p) => ({
          ...p,
          majors: [{ ...p.majors[0]!, directional: true }],
          meta: { ...p.meta, critPath: ['M1.0.1B'] },
        }),
      },
      {
        name: 'a cutover that names directional work',
        args: ARGS,
        roadmap: (p) => ({
          ...p,
          majors: [{ ...p.majors[0]!, directional: true }],
          meta: { ...p.meta, critPath: [] },
        }),
      },
      {
        name: 'a task that lacks its waits',
        args: ARGS,
        roadmap: (p) => ({
          ...p,
          tasks: [{ ...p.tasks[0]!, waits: undefined }, ...p.tasks.slice(1)],
        }),
      },
      {
        name: 'a cutover that is no declared task',
        args: ARGS,
        roadmap: (p) => ({
          ...p,
          meta: {
            ...p.meta,
            rollout: { ...p.meta.rollout, cutover: 'M9.9.9B' },
          },
        }),
      },
      {
        name: 'a day0Exempt that names no reason',
        args: ARGS,
        roadmap: (p) => ({ ...p, meta: { ...p.meta, day0Exempt: '  ' } }),
      },
      {
        name: 'a size that is not two whole numbers',
        args: ARGS,
        roadmap: (p) => ({
          ...p,
          tasks: [{ ...p.tasks[0]!, size: [1.5, 1] }, ...p.tasks.slice(1)],
        }),
      },
      {
        name: 'a tree whose repo differs from its task',
        args: ARGS,
        roadmap: (p) => ({
          ...p,
          tasks: [
            {
              ...p.tasks[0]!,
              tree: { repo: 'sandpine/svc-rentals', branch: 'feat/rentals' },
            },
            ...p.tasks.slice(1),
          ],
        }),
      },
      {
        name: 'a laid date its schedule does not derive',
        args: ARGS,
        roadmap: (p) => ({
          ...p,
          tasks: [
            {
              ...p.tasks[0]!,
              laid: { start: '2026-12-02', end: '2026-12-09' },
            },
            ...p.tasks.slice(1),
          ],
        }),
      },
      {
        name: 'an asOf that is no date',
        args: ARGS,
        roadmap: (p) => ({ ...p, meta: { ...p.meta, asOf: 'soon' } }),
      },
      {
        name: 'progress posted with no asOf',
        args: ARGS,
        roadmap: (p) => ({
          ...p,
          tasks: [
            { ...p.tasks[0]!, progress: { started: '2026-12-02' } },
            ...p.tasks.slice(1),
          ],
        }),
      },
      {
        name: 'a progress mark that is no date',
        args: ARGS,
        roadmap: (p) => ({
          ...p,
          meta: { ...p.meta, asOf: '2026-12-06' },
          tasks: [
            { ...p.tasks[0]!, progress: { started: 'soon' } },
            ...p.tasks.slice(1),
          ],
        }),
      },
      {
        name: 'a tree with no branch',
        args: ARGS,
        roadmap: (p) => ({
          ...p,
          tasks: [
            { ...p.tasks[0]!, tree: { repo: 'sandpine/svc-lessons' } },
            ...p.tasks.slice(1),
          ],
        }),
      },
      {
        name: 'a day 0 that is no date',
        args: ARGS,
        roadmap: (p) => ({
          ...p,
          meta: { ...p.meta, built: undefined, day0: 'soon' },
        }),
      },
      { name: 'a flag with no value', args: ['--content'], roadmap: null },
      {
        name: 'a roadmap that never says what it brings',
        args: ARGS,
        roadmap: (p) => ({ ...p, meta: { ...p.meta, what: undefined } }),
      },
      {
        name: 'a roadmap that names no tree',
        args: ARGS,
        roadmap: (p) => ({
          ...p,
          meta: { ...p.meta, roadmap: { ...p.meta.roadmap, tree: undefined } },
        }),
      },
      {
        name: 'a version of another shape',
        args: ARGS,
        roadmap: (p) => ({ ...p, meta: { ...p.meta, version: 'lessons v8' } }),
      },
    ];

    REFUSALS.forEach((refusal, i) =>
      when(`[t${i}] ${refusal.name}`, () => {
        const result = useThen('the skill runs', () => {
          const dir = genTempDir({
            slug: `roadmap-render-case8-${i}`,
            git: true,
          });
          if (typeof refusal.roadmap === 'string')
            fs.writeFileSync(path.join(dir, 'roadmap.json'), refusal.roadmap);
          if (typeof refusal.roadmap === 'function')
            writeJson({
              dir,
              name: 'roadmap.json',
              content: refusal.roadmap(asRoadmap({})),
            });
          return invokeSkillViaBash({
            skill: SKILL,
            args: refusal.args,
            cwd: dir,
          });
        });

        then('it refuses with exit 2, and the message is snapped', () => {
          expect(result.exitCode).toEqual(2);
          expect(result.stderr).toMatch(/\n {3}[├└]─ fix: /);
          expect(result).toMatchSnapshot();
        });
      }),
    );
  });

  given('[case9] a roadmap that declares what the render must accept', () => {
    type Roadmap = ReturnType<typeof asRoadmap>;
    const ACCEPTS: { name: string; roadmap: (roadmap: Roadmap) => unknown }[] =
      [
        {
          name: 'a day 0 laid before the rule, with its reason in day0Exempt',
          roadmap: (p) => ({
            ...p,
            meta: {
              ...p.meta,
              day0: '2027-01-01',
              day0Exempt: 'day 0 laid before rule.require.day0-is-tomorrow',
            },
          }),
        },
        {
          name: 'a sliced rollout, with a null cutover',
          roadmap: (p) => ({
            ...p,
            meta: { ...p.meta, rollout: { ...p.meta.rollout, cutover: null } },
          }),
        },
        {
          name: 'size, tree, and laid dates that its schedule derives',
          roadmap: (p) => ({
            ...p,
            tasks: [
              {
                ...p.tasks[0]!,
                tree: { repo: 'svc-lessons', branch: 'feat/rentals' },
                laid: { start: '2026-12-02', end: '2026-12-05' },
              },
              ...p.tasks.slice(1),
            ],
          }),
        },
      ];

    ACCEPTS.forEach((accept, i) =>
      when(`[t${i}] ${accept.name}`, () => {
        const result = useThen('the skill runs', () => {
          const dir = genTempDir({
            slug: `roadmap-render-case9-${i}`,
            git: true,
          });
          writeJson({
            dir,
            name: 'roadmap.json',
            content: accept.roadmap(asRoadmap({})),
          });
          const run = invokeSkillViaBash({
            skill: SKILL,
            args: ['--content', 'roadmap.json', '--into', 'out.html'],
            cwd: dir,
          });
          return { run, page: path.join(dir, 'out.html') };
        });

        then('it exits 0 and writes the page', () => {
          expect(result.run.exitCode).toEqual(0);
          expect(fs.existsSync(result.page)).toEqual(true);
        });
      }),
    );
  });

  const BRAND_AT =
    '.agent/.config/repo=bhuild/role=shepherd/roadmap.brand.json';

  /** .what = render the roadmap twice in a fresh repo, with the brand file it declares, if any */
  const renderWithBrand = (input: { slug: string; brand: string | null }) => {
    const dir = genTempDir({ slug: input.slug, git: true });
    writeJson({ dir, name: 'roadmap.json', content: asRoadmap({}) });
    fs.writeFileSync(path.join(dir, 'logo.svg'), '<svg/>');
    const brandFile = path.join(dir, BRAND_AT);
    if (input.brand !== null) {
      fs.mkdirSync(path.dirname(brandFile), { recursive: true });
      fs.writeFileSync(brandFile, input.brand);
    }
    const render = (into: string) =>
      invokeSkillViaBash({
        skill: SKILL,
        args: ['--content', 'roadmap.json', '--into', into],
        cwd: dir,
      });
    const run = render('out.html');
    const runAgain = render('out.v2.html');
    const page = path.join(dir, 'out.html');
    return {
      run,
      runAgain,
      html: fs.existsSync(page) ? fs.readFileSync(page, 'utf8') : '',
      brand: fs.existsSync(brandFile)
        ? fs.readFileSync(brandFile, 'utf8')
        : null,
    };
  };

  /** .what = what the brand slot became: all between the page's title and the template's own style */
  const asBrandSlot = (html: string) =>
    html.split('</title>')[1]!.split('</style>')[0]!;

  given('[case10] a repo that may declare its own brand', () => {
    when('[t0] it declares none', () => {
      const result = useThen('the skill runs', () =>
        renderWithBrand({ slug: 'roadmap-render-case10-0', brand: null }),
      );

      then('the page wears the whole default', () => {
        expect(result.run.exitCode).toEqual(0);
        expect(asBrandSlot(result.html)).toMatchSnapshot();
      });

      then(
        'the first render writes the default as its file, and says so',
        () => {
          expect(result.run.stdout).toContain(
            `brand: ✨ findserted the default: ${BRAND_AT}`,
          );
          expect(result.run.stdout).toContain('rhx roadmap.brand.set --help');
          expect(result.brand).toMatchSnapshot();
        },
      );

      then('the next render reads that file, and says no more of it', () => {
        expect(result.runAgain.exitCode).toEqual(0);
        expect(result.runAgain.stdout).toContain(`brand: ${BRAND_AT}`);
        expect(result.runAgain.stdout).not.toContain('findserted');
      });
    });

    when('[t1] it declares every color, every font, and a logo', () => {
      const result = useThen('the skill runs', () =>
        renderWithBrand({
          slug: 'roadmap-render-case10-1',
          brand: JSON.stringify({
            colors: {
              header: '#FCE166',
              ink: '#2B4916',
              critipath: '#C6704F',
              alert: '#C6704F',
              screen: '#FCE166',
              backend: '#DDE4D5',
              quiet: '#697A5D',
              paper: '#FCFBF7',
            },
            fonts: {
              head: 'Josefin Sans',
              body: 'Quicksand',
              mono: 'IBM Plex Mono',
              href: 'https://fonts.googleapis.com/css2?family=Josefin+Sans&family=Quicksand&family=IBM+Plex+Mono&display=swap',
            },
            logo: 'logo.svg',
          }),
        }),
      );

      then('the page wears them, each font with a system fallback', () => {
        expect(result.run.exitCode).toEqual(0);
        expect(result.run.stdout).toContain(`brand: ${BRAND_AT}`);
        expect(result.run.stdout).not.toContain('findserted');
        expect(asBrandSlot(result.html)).toContain('--ink: #2B4916;');
        expect(asBrandSlot(result.html)).toContain(
          '--head: "Josefin Sans", var(--system);',
        );
        expect(asBrandSlot(result.html)).toMatchSnapshot();
      });

      then('the logo is its own, inlined', () => {
        const bytes = Buffer.from('<svg/>').toString('base64');
        expect(result.html).toContain(
          `src="data:image/svg+xml;base64,${bytes}"`,
        );
      });
    });

    when('[t2] it declares one color alone', () => {
      const brand = JSON.stringify({ colors: { ink: '#2B4916' } });
      const result = useThen('the skill runs', () =>
        renderWithBrand({ slug: 'roadmap-render-case10-2', brand }),
      );

      then('that color is set, the rest draw in the default', () => {
        expect(result.run.exitCode).toEqual(0);
        expect(asBrandSlot(result.html)).toContain('--ink: #2B4916;');
        expect(asBrandSlot(result.html)).toContain('--alert: #A9572F;');
        expect(asBrandSlot(result.html)).toContain('--head: "Winky Sans"');
      });

      then('its file is left as it was', () => {
        expect(result.brand).toEqual(brand);
      });
    });

    const REFUSALS: { name: string; brand: string }[] = [
      { name: 'a brand that is not json', brand: '{ colors: ' },
      { name: 'a brand that is a list', brand: '[]' },
      { name: 'an unknown key', brand: '{ "color": {} }' },
      {
        name: 'a color named by its hue',
        brand: '{ "colors": { "blue": "#1B4965" } }',
      },
      {
        name: 'a color that is not #rrggbb',
        brand: '{ "colors": { "ink": "red;} </style>" } }',
      },
      {
        name: 'a font that is a whole stack',
        brand: '{ "fonts": { "head": "Pacifico, cursive" } }',
      },
      {
        name: 'a stylesheet with no https',
        brand: '{ "fonts": { "href": "http://sandpine.example/fonts.css" } }',
      },
      { name: 'a logo that is absent', brand: '{ "logo": "wave.svg" }' },
    ];

    REFUSALS.forEach((refusal, i) =>
      when(`[t${i + 3}] ${refusal.name}`, () => {
        const result = useThen('the skill runs', () =>
          renderWithBrand({
            slug: `roadmap-render-case10-${i + 3}`,
            brand: refusal.brand,
          }),
        );

        then('it refuses with exit 2, the fix named, and no page', () => {
          expect(result.run.exitCode).toEqual(2);
          expect(result.run.stderr).toContain('fix:');
          expect(result.html).toEqual('');
          expect(result.run.stderr).toMatchSnapshot();
        });
      }),
    );
  });

  given('[case11] content written for an older template', () => {
    type Roadmap = ReturnType<typeof asRoadmap>;
    const asRenamed = (entry: object, was: string, now: string) =>
      Object.fromEntries(
        Object.entries(entry).reduce(
          (acc, [key, value]) => [...acc, [key === now ? was : key, value]],
          [] as [string, unknown][],
        ),
      );
    const asFirstTask = (roadmap: Roadmap, seed: object) => ({
      ...roadmap,
      tasks: [{ ...roadmap.tasks[0]!, ...seed }, ...roadmap.tasks.slice(1)],
    });
    const OLDER: { name: string; roadmap: (roadmap: Roadmap) => unknown }[] = [
      {
        name: 'a task keyed by id',
        roadmap: (p) => ({
          ...p,
          tasks: [asRenamed(p.tasks[0]!, 'id', 'slug'), ...p.tasks.slice(1)],
        }),
      },
      {
        name: 'a decision with its status under the old name',
        roadmap: (p) => ({
          ...p,
          decisions: [asRenamed(p.decisions[0]!, 'state', 'status')],
        }),
      },
      {
        name: 'a progress mark under the old name',
        roadmap: (p) => ({
          ...p,
          meta: { ...p.meta, asOf: '2026-12-04' },
          tasks: [
            {
              ...p.tasks[0]!,
              progress: { started: '2026-12-02', codeDone: '2026-12-04' },
            },
            ...p.tasks.slice(1),
          ],
        }),
      },
      {
        name: 'a task that types its own status',
        roadmap: (p) => asFirstTask(p, { status: 'not begun' }),
      },
      {
        name: 'a task marked done',
        roadmap: (p) =>
          asFirstTask(p, { done: { kind: 'released', on: '2026-12-04' } }),
      },
      {
        name: 'laid dates under the old name',
        roadmap: (p) =>
          asFirstTask(p, {
            planned: { start: '2026-12-02', end: '2026-12-05' },
          }),
      },
      {
        name: 'a pull with its status under the old name',
        roadmap: (p) =>
          asFirstTask(p, { progress: { pull: { number: 7, verdict: 'x' } } }),
      },
    ];

    OLDER.forEach((older, i) =>
      when(`[t${i}] ${older.name}`, () => {
        const result = useThen('the skill runs', () => {
          const dir = genTempDir({
            slug: `roadmap-render-case11-${i}`,
            git: true,
          });
          writeJson({
            dir,
            name: 'roadmap.json',
            content: older.roadmap(asRoadmap({})),
          });
          return invokeSkillViaBash({
            skill: SKILL,
            args: ['--content', 'roadmap.json', '--into', 'out.html'],
            cwd: dir,
          });
        });

        then('it refuses with exit 2, and names the new key', () => {
          expect(result.exitCode).toEqual(2);
          expect(result.stderr).toContain('which is now');
          expect(result.stderr).toMatchSnapshot();
        });
      }),
    );
  });
});
