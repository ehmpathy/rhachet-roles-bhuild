import * as fs from 'fs';
import * as path from 'path';
import { genTempDir, given, then, useBeforeAll, useThen, when } from 'test-fns';

import { asRoadmapTodayMasked } from '../../../../../.test/utils/asRoadmapTodayMasked';
import { asRoadmapVersionToday } from '../../../../../.test/utils/asRoadmapVersionToday';
import { genCrewTreeOnDisk } from '../../../../../.test/utils/genCrewTreeOnDisk';
import { invokeSkillViaBash } from '../../../../../.test/utils/invokeSkillViaBash';

const SKILL = path.join(__dirname, 'roadmap.pulse.sh');

/**
 * .what = the version of one iteration: the first is authored on 2026-12-01, each later one is posted today
 */
const asVersion = (iteration: number): string =>
  iteration === 1 ? 'v2026.12.01.n001' : asRoadmapVersionToday({ iteration });

/**
 * .what = the output with each day count masked, and the day of each version posted today
 * .why = both read the clock; the words are the contract
 */
const asDaysMasked = (stdout: string): string =>
  asRoadmapTodayMasked(stdout)
    .replace(/\b\d+\.\d\b/g, 'N.N')
    .replace(/\bday \d+/g, 'day N');

/**
 * .note = a real pulse pulls trees over the network, through git and gh. this test runs
 *         only offline paths: the help, the refusals that fire before any read, a roadmap
 *         whose tasks name no tree, and a crew's tree on this disk with a `gh` shim. each
 *         alarm has its own case in roadmap.pulse.alarm.test.ts
 */
describe('roadmap.pulse.sh', () => {
  given('[case2] the skill is asked for help', () => {
    when('[t0] --help runs', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({ skill: SKILL, args: ['--help'] }),
      );

      then('it exits 0', () => {
        expect(result.exitCode).toEqual(0);
      });

      then('the help names what, why, usage, and guarantee', () => {
        for (const part of ['.what', '.why', 'usage:', 'guarantee:'])
          expect(result.stdout).toContain(part);
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case3] an idle window that is no positive number', () => {
    when('[t0] it runs with --idle-days 0', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({ skill: SKILL, args: ['--idle-days', '0'] }),
      );

      then('it refuses with exit 2 before any read', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain(
          '--idle-days must be a positive number',
        );
      });
    });
  });

  given(
    '[case4] a roadmap whose tasks declare no tree, and whose day 0 is far ahead',
    () => {
      const CONTENT = '.behavior/v2026_12_01.feat-lesson-reminders/appendix';
      const FILE = `${CONTENT}/roadmap.content.v2026.12.01.n001.json`;

      // no tree to read, and a day 0 that is ahead of any clock, so no task runs behind
      const roadmap = {
        meta: {
          title: 'sandpine lesson reminders',
          day0: '2099-01-01',
          rollout: { cutover: 'M1.1.1B' },
          critPath: ['M1.1.1B'],
        },
        tasks: [
          {
            slug: 'M1.1.1B',
            title: 'reminder sends on schedule',
            size: [3, 1],
            waits: [],
            calls: [],
          },
        ],
      };

      const scene = useBeforeAll(async () => {
        const dir = genTempDir({ slug: 'pulse-case4', git: true });
        fs.mkdirSync(path.join(dir, CONTENT), { recursive: true });
        fs.writeFileSync(path.join(dir, FILE), JSON.stringify(roadmap));
        // the page of v1 is present, so the pulse renders naught and stays offline
        fs.writeFileSync(
          path.join(dir, CONTENT, 'roadmap.v2026.12.01.n001.html'),
          '<html/>',
        );
        // the pulse keeps its alarm keys in the os temp dir: point it at a dir of this test
        const tmp = genTempDir({ slug: 'pulse-case4-tmp' });
        return { dir, tmp };
      });

      when('[t0] one pulse runs', () => {
        const result = useThen('the skill runs', () =>
          invokeSkillViaBash({
            skill: SKILL,
            args: [],
            cwd: scene.dir,
            env: { TMPDIR: scene.tmp },
          }),
        );

        then('it exits 0, and no act is owed', () => {
          expect(result.exitCode).toEqual(0);
          expect(result.stdout).toContain('alarms: 0 in all, 0 new');
          expect(result.stdout).toContain('naught new: no act owed this pulse');
          expect(result.stdout).toMatchSnapshot();
        });

        then('it posts no new version of the content', () => {
          expect(
            fs.existsSync(
              path.join(
                scene.dir,
                CONTENT,
                `roadmap.content.${asVersion(2)}.json`,
              ),
            ),
          ).toEqual(false);
        });
      });
    },
  );

  given('[case5] input the skill must refuse', () => {
    const scene = useBeforeAll(async () => {
      const mk = (slug: string) => genTempDir({ slug, git: true });
      const put = (dir: string, route: string, name: string, text: string) => {
        fs.mkdirSync(path.join(dir, route, 'appendix'), { recursive: true });
        fs.writeFileSync(path.join(dir, route, 'appendix', name), text);
      };
      const none = mk('pulse-case5-none');
      const bad = mk('pulse-case5-bad');
      const two = mk('pulse-case5-two');
      const bare = mk('pulse-case5-bare');
      const undated = mk('pulse-case5-undated');
      const v = 'roadmap.content.v2026.12.01.n001.json';
      put(bad, '.behavior/v2026_12_01.a', v, '{ not json');
      put(two, '.behavior/v2026_12_01.a', v, '{}');
      put(two, '.behavior/v2026_12_01.b', v, '{}');
      put(bare, '.behavior/v2026_12_01.a', v, '{}');
      put(undated, '.behavior/v2026_12_01.a', v, '{"meta":{},"tasks":[]}');
      const tmp = genTempDir({ slug: 'pulse-case5-tmp' });
      return { none, bad, two, bare, undated, tmp };
    });

    const REFUSALS: {
      name: string;
      dir: 'none' | 'bad' | 'two' | 'bare' | 'undated';
      args: string[];
    }[] = [
      { name: 'no roadmap content at all', dir: 'none', args: [] },
      { name: 'a content file that is no json', dir: 'bad', args: [] },
      { name: 'roadmap content in two routes', dir: 'two', args: [] },
      { name: 'an unknown option', dir: 'none', args: ['--nonesuch'] },
      { name: 'a bad idle window', dir: 'none', args: ['--idle-days', '0'] },
      { name: 'a content file with no tasks', dir: 'bare', args: [] },
      { name: 'a content file with no day 0', dir: 'undated', args: [] },
      { name: 'a flag with no value', dir: 'none', args: ['--idle-days'] },
    ];
    REFUSALS.forEach((refusal, i) =>
      when(`[t${i}] ${refusal.name}`, () => {
        const result = useThen('the skill runs', () =>
          invokeSkillViaBash({
            skill: SKILL,
            args: refusal.args,
            cwd: scene[refusal.dir],
            env: { TMPDIR: scene.tmp },
          }),
        );

        then('it refuses with exit 2, and the message is snapped', () => {
          expect(result.exitCode).toEqual(2);
          expect(result.stderr).toContain('fix:');
          expect(result).toMatchSnapshot();
        });

        then('its fix names no flag the pulse would refuse', () => {
          expect(result.stderr).not.toContain('--content');
        });
      }),
    );
  });

  given(
    '[case6] a roadmap whose task began late, so a behind alarm fires',
    () => {
      const CONTENT = '.behavior/v2026_12_01.feat-lesson-reminders/appendix';
      // day 0 long past, and no progress: the check flags each task, and the pulse alarms
      const roadmap = {
        meta: {
          title: 'sandpine lesson reminders',
          day0: '2020-01-01',
          rollout: { cutover: 'M1.1.1B' },
          critPath: ['M1.1.1B'],
        },
        tasks: [
          {
            slug: 'M1.1.1B',
            title: 'reminder sends on schedule',
            size: [3, 1],
            waits: [],
            calls: [],
          },
        ],
      };
      const scene = useBeforeAll(async () => {
        const dir = genTempDir({ slug: 'pulse-case6', git: true });
        fs.mkdirSync(path.join(dir, CONTENT), { recursive: true });
        fs.writeFileSync(
          path.join(dir, CONTENT, 'roadmap.content.v2026.12.01.n001.json'),
          JSON.stringify(roadmap),
        );
        // the page of v1 is present, so the pulse renders naught and stays offline
        fs.writeFileSync(
          path.join(dir, CONTENT, 'roadmap.v2026.12.01.n001.html'),
          '<html/>',
        );
        const tmp = genTempDir({ slug: 'pulse-case6-tmp' });
        return { dir, tmp };
      });

      when('[t0] a pulse runs twice, then once with --all', () => {
        const first = useThen('the first pulse runs', () =>
          invokeSkillViaBash({
            skill: SKILL,
            args: [],
            cwd: scene.dir,
            env: { TMPDIR: scene.tmp },
          }),
        );
        const second = useThen('the second pulse runs', () =>
          invokeSkillViaBash({
            skill: SKILL,
            args: [],
            cwd: scene.dir,
            env: { TMPDIR: scene.tmp },
          }),
        );
        const all = useThen('the --all pulse runs', () =>
          invokeSkillViaBash({
            skill: SKILL,
            args: ['--all'],
            cwd: scene.dir,
            env: { TMPDIR: scene.tmp },
          }),
        );

        then(
          'the first pulse tail slaps with exit 2, and names the act',
          () => {
            expect(first.exitCode).toEqual(2);
            expect(first.stdout).toContain('tail slap');
            expect(first.stdout).toContain('M1.1.1B start-late');
            expect(first.stdout).toContain('act:');
          },
        );

        then('the alarm reason and the act it prescribes are snapped', () => {
          expect(asDaysMasked(first.stdout)).toMatchSnapshot();
        });

        then('the second pulse alarms naught new, so exits 0', () => {
          expect(second.exitCode).toEqual(0);
          expect(second.stdout).toContain('naught new: no act owed this pulse');
        });

        then('--all names the alarm again, marked as no longer new', () => {
          expect(all.exitCode).toEqual(0);
          expect(all.stdout).toContain('M1.1.1B start-late');
          expect(all.stdout).not.toContain('✨ new');
          expect(asDaysMasked(all.stdout)).toMatchSnapshot();
        });
      });
    },
  );

  given('[case7] a roadmap whose newest version has no page yet', () => {
    const CONTENT = '.behavior/v2026_12_01.feat-lesson-reminders/appendix';
    // whole enough for the real render skill to draw
    const roadmap = {
      meta: {
        title: 'sandpine lesson reminders',
        what: 'every surfer gets a text the day before a lesson',
        version: 'v2026.12.01.n001',
        built: '2098-12-31',
        status: 'draft',
        roadmap: {
          name: '4.1.roadmap.yield.md',
          source:
            '.behavior/v2026_12_01.feat-lesson-reminders/4.1.roadmap.yield.md',
          tree: {
            repo: 'sandpine/svc-lessons',
            branch: 'feat/lesson-reminders',
          },
        },
        rollout: {
          kind: 'one release per task',
          note: 'the reminders go live.',
          cutover: 'M1.1.1B',
        },
        day0: '2099-01-01',
        critPath: ['M1.1.1B'],
      },
      decisions: [],
      majors: [
        {
          slug: 'M1',
          title: 'reminders',
          what: 'a surfer is reminded of a lesson',
        },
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
    const scene = useBeforeAll(async () => {
      const dir = genTempDir({ slug: 'pulse-case7', git: true });
      fs.mkdirSync(path.join(dir, CONTENT), { recursive: true });
      fs.writeFileSync(
        path.join(dir, CONTENT, 'roadmap.content.v2026.12.01.n001.json'),
        JSON.stringify(roadmap),
      );
      const tmp = genTempDir({ slug: 'pulse-case7-tmp' });
      // a temp repo links no role, so `rhx roadmap.render.set` is a shim onto the real render skill
      const bin = genTempDir({ slug: 'pulse-case7-bin' });
      const render = path.join(__dirname, '../render/roadmap.render.set.sh');
      fs.writeFileSync(
        path.join(bin, 'rhx'),
        `#!/usr/bin/env bash\nshift\nexec bash '${render}' "$@"\n`,
        { mode: 0o755 },
      );
      return { dir, tmp, bin };
    });

    when('[t0] a pulse runs, though no version moved', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: [],
          cwd: scene.dir,
          env: {
            TMPDIR: scene.tmp,
            PATH: `${scene.bin}:${process.env.PATH}`,
          },
        }),
      );

      then(
        'it renders the page of the newest version, so a failed render is retried',
        () => {
          expect(result.stderr).toEqual('');
          expect(result.exitCode).toEqual(0);
          expect(result.stdout).toContain(
            `rendered: ${CONTENT}/roadmap.v2026.12.01.n001.html`,
          );
          expect(
            fs.existsSync(
              path.join(scene.dir, CONTENT, 'roadmap.v2026.12.01.n001.html'),
            ),
          ).toEqual(true);
          expect(result.stdout).toMatchSnapshot();
        },
      );
    });

    when('[t1] a pulse runs after the tree of a task moved', () => {
      const moved = useBeforeAll(async () => {
        // the seat line is bhrain's own render, read from this repo's node_modules
        const dir = genTempDir({
          slug: 'pulse-case7-moved',
          git: true,
          symlink: [{ at: 'node_modules', to: 'node_modules' }],
        });
        const crew = genCrewTreeOnDisk({ slug: 'pulse-case7-moved' });
        const tmp = genTempDir({ slug: 'pulse-case7-moved-tmp' });
        fs.mkdirSync(path.join(dir, CONTENT), { recursive: true });
        fs.writeFileSync(
          path.join(dir, CONTENT, 'roadmap.content.v2026.12.01.n001.json'),
          JSON.stringify({
            ...roadmap,
            tasks: [{ ...roadmap.tasks[0], tree: crew.tree }],
          }),
        );
        return { dir, crew, tmp };
      });
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--clones', moved.crew.clones],
          cwd: moved.dir,
          env: {
            ...moved.crew.env,
            PATH: `${scene.bin}:${moved.crew.env.PATH}`,
            TMPDIR: moved.tmp,
          },
        }),
      );

      then('it posts the new version, and draws its page', () => {
        expect(result.stderr).toEqual('');
        expect(result.stdout).toContain(
          `roadmap.content.${asVersion(2)}.json (new, was v2026.12.01.n001)`,
        );
        expect(result.stdout).toContain(
          `rendered: ${CONTENT}/roadmap.${asVersion(2)}.html`,
        );
        expect(asRoadmapTodayMasked(result.stdout)).toMatchSnapshot();
        expect(
          fs.existsSync(
            path.join(moved.dir, CONTENT, `roadmap.${asVersion(2)}.html`),
          ),
        ).toEqual(true);
      });
    });
  });

  given(
    '[case8] a late task, and a human who looks with --all before the first pulse',
    () => {
      const CONTENT = '.behavior/v2026_12_01.feat-lesson-reminders/appendix';
      const roadmap = {
        meta: {
          title: 'sandpine lesson reminders',
          day0: '2020-01-01',
          rollout: { cutover: 'M1.1.1B' },
          critPath: ['M1.1.1B'],
        },
        tasks: [
          {
            slug: 'M1.1.1B',
            title: 'reminder sends on schedule',
            size: [3, 1],
            waits: [],
            calls: [],
          },
        ],
      };
      const scene = useBeforeAll(async () => {
        const dir = genTempDir({ slug: 'pulse-case8', git: true });
        fs.mkdirSync(path.join(dir, CONTENT), { recursive: true });
        fs.writeFileSync(
          path.join(dir, CONTENT, 'roadmap.content.v2026.12.01.n001.json'),
          JSON.stringify(roadmap),
        );
        fs.writeFileSync(
          path.join(dir, CONTENT, 'roadmap.v2026.12.01.n001.html'),
          '<html/>',
        );
        const tmp = genTempDir({ slug: 'pulse-case8-tmp' });
        return { dir, tmp };
      });

      when('[t0] --all runs, then the first scheduled pulse', () => {
        const look = useThen('the --all look runs', () =>
          invokeSkillViaBash({
            skill: SKILL,
            args: ['--all'],
            cwd: scene.dir,
            env: { TMPDIR: scene.tmp },
          }),
        );
        const tick = useThen('the first pulse runs after it', () =>
          invokeSkillViaBash({
            skill: SKILL,
            args: [],
            cwd: scene.dir,
            env: { TMPDIR: scene.tmp },
          }),
        );

        then(
          'the look marks no alarm as seen, so the tick still alarms',
          () => {
            expect(look.stdout).toContain('M1.1.1B start-late ✨ new');
            expect(tick.exitCode).toEqual(2);
            expect(tick.stdout).toContain('tail slap');
            expect(tick.stdout).toContain('M1.1.1B start-late');
          },
        );
      });
    },
  );

  given('[case9] a late task whose page the render cannot draw', () => {
    const CONTENT = '.behavior/v2026_12_01.feat-lesson-reminders/appendix';
    // whole enough for the check and the alarms, never for the render: it lacks decisions, majors, and minors
    const roadmap = {
      meta: {
        title: 'sandpine lesson reminders',
        day0: '2020-01-01',
        rollout: { cutover: 'M1.1.1B' },
        critPath: ['M1.1.1B'],
      },
      tasks: [
        {
          slug: 'M1.1.1B',
          title: 'reminder sends on schedule',
          size: [3, 1],
          waits: [],
          calls: [],
        },
      ],
    };
    const scene = useBeforeAll(async () => {
      const dir = genTempDir({ slug: 'pulse-case9', git: true });
      fs.mkdirSync(path.join(dir, CONTENT), { recursive: true });
      fs.writeFileSync(
        path.join(dir, CONTENT, 'roadmap.content.v2026.12.01.n001.json'),
        JSON.stringify(roadmap),
      );
      const tmp = genTempDir({ slug: 'pulse-case9-tmp' });
      const bin = genTempDir({ slug: 'pulse-case9-bin' });
      const render = path.join(__dirname, '../render/roadmap.render.set.sh');
      fs.writeFileSync(
        path.join(bin, 'rhx'),
        `#!/usr/bin/env bash\nshift\nexec bash '${render}' "$@"\n`,
        { mode: 0o755 },
      );
      return { dir, tmp, bin };
    });

    when('[t0] a pulse runs', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: [],
          cwd: scene.dir,
          env: {
            TMPDIR: scene.tmp,
            PATH: `${scene.bin}:${process.env.PATH}`,
          },
        }),
      );

      then(
        'the refusal is named in the output, and the alarm still fires',
        () => {
          expect(result.exitCode).toEqual(2);
          expect(result.stdout).toContain('🟡 render refused:');
          expect(result.stdout).toContain('M1.1.1B start-late');
          expect(asDaysMasked(result.stdout)).toMatchSnapshot();
        },
      );
    });
  });

  given('[case10] a late task with a pull, and a github that goes down', () => {
    const CONTENT = '.behavior/v2026_12_01.feat-lesson-reminders/appendix';
    const COMMENT = {
      id: 7,
      user: { login: 'surf-reviewer' },
      created_at: '2026-12-05',
      body: 'name the board in the reminder',
    };

    const scene = useBeforeAll(async () => {
      // the seat line is bhrain's own render, read from this repo's node_modules
      const dir = genTempDir({
        slug: 'pulse-case10',
        git: true,
        symlink: [{ at: 'node_modules', to: 'node_modules' }],
      });
      const crew = genCrewTreeOnDisk({ slug: 'pulse-case10' });
      const tmp = genTempDir({ slug: 'pulse-case10-tmp' });
      fs.mkdirSync(path.join(dir, CONTENT), { recursive: true });
      // day 0 long past, and a pull already posted: the task is late whatever github says
      fs.writeFileSync(
        path.join(dir, CONTENT, 'roadmap.content.v2026.12.01.n001.json'),
        JSON.stringify({
          meta: {
            title: 'sandpine lesson reminders',
            day0: '2020-01-01',
            rollout: { cutover: 'M1.1.1B' },
            critPath: ['M1.1.1B'],
          },
          tasks: [
            {
              slug: 'M1.1.1B',
              title: 'reminder sends on schedule',
              size: [3, 1],
              waits: [],
              calls: [],
              tree: crew.tree,
              progress: { pull: { number: 42, status: 'ready for review' } },
            },
          ],
        }),
      );
      // each page is present, so no pulse here renders
      for (const iteration of [1, 2])
        fs.writeFileSync(
          path.join(dir, CONTENT, `roadmap.${asVersion(iteration)}.html`),
          '<html/>',
        );
      return { dir, crew, tmp };
    });

    const runPulse = (github: { down: boolean; comments: object[] }) => {
      scene.crew.setGithub(github);
      return invokeSkillViaBash({
        skill: SKILL,
        args: ['--clones', scene.crew.clones],
        cwd: scene.dir,
        env: { ...scene.crew.env, TMPDIR: scene.tmp },
      });
    };

    when('[t0] the first pulse runs while github is down', () => {
      const result = useThen('the skill runs', () =>
        runPulse({ down: true, comments: [] }),
      );

      then('the late task still alarms, and each unread is named', () => {
        expect(result).toMatchObject({ exitCode: 2, stderr: '' });
        expect(result.stdout).toContain('M1.1.1B release-late');
        expect(result.stdout).toContain('read faulted, prior read kept');
        expect(result.stdout).toContain('the reviews of pull #42 went unread');
        expect(asDaysMasked(result.stdout)).toMatchSnapshot();
      });
    });

    when('[t1] github is back, with a review comment', () => {
      const result = useThen('the skill runs', () =>
        runPulse({ down: false, comments: [COMMENT] }),
      );

      then('it alarms feedback-unread', () => {
        expect(result).toMatchObject({ exitCode: 2, stderr: '' });
        expect(result.stdout).toContain('M1.1.1B feedback-unread');
        expect(result.stdout).toContain('from surf-reviewer');
        expect(asDaysMasked(result.stdout)).toMatchSnapshot();
      });
    });

    when('[t2] github is down again', () => {
      const result = useThen('the skill runs', () =>
        runPulse({ down: true, comments: [] }),
      );

      then('it claims naught of what it could not read', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.stdout).toContain('naught new in what could be read');
        expect(result.stdout).not.toContain('no act owed');
        expect(asDaysMasked(result.stdout)).toMatchSnapshot();
      });
    });

    when('[t3] github is back, with the same comment', () => {
      const result = useThen('the skill runs', () =>
        runPulse({ down: false, comments: [COMMENT] }),
      );

      then('the comment it already raised does not alarm twice', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.stdout).toContain('naught new: no act owed this pulse');
      });
    });
  });

  given(
    '[case11] a repo that lacks bhrain, so no seat line can be read',
    () => {
      const CONTENT = '.behavior/v2026_12_01.feat-lesson-reminders/appendix';
      const scene = useBeforeAll(async () => {
        const dir = genTempDir({ slug: 'pulse-case11', git: true });
        const crew = genCrewTreeOnDisk({ slug: 'pulse-case11' });
        const tmp = genTempDir({ slug: 'pulse-case11-tmp' });
        fs.mkdirSync(path.join(dir, CONTENT), { recursive: true });
        // a day 0 far ahead, so no task is late: only the pull and the seat line can speak
        fs.writeFileSync(
          path.join(dir, CONTENT, 'roadmap.content.v2026.12.01.n001.json'),
          JSON.stringify({
            meta: {
              title: 'sandpine lesson reminders',
              day0: '2099-01-01',
              rollout: { cutover: 'M1.1.1B' },
              critPath: ['M1.1.1B'],
            },
            tasks: [
              {
                slug: 'M1.1.1B',
                title: 'reminder sends on schedule',
                size: [3, 1],
                waits: [],
                calls: [],
                tree: crew.tree,
              },
            ],
          }),
        );
        // each page is present, so no pulse here renders
        for (const iteration of [1, 2, 3])
          fs.writeFileSync(
            path.join(dir, CONTENT, `roadmap.${asVersion(iteration)}.html`),
            '<html/>',
          );
        return { dir, crew, tmp };
      });

      const runPulse = () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--clones', scene.crew.clones],
          cwd: scene.dir,
          env: { ...scene.crew.env, TMPDIR: scene.tmp },
        });

      when('[t0] the first pulse runs', () => {
        const result = useThen('the skill runs', () => runPulse());

        then('it names the seat line that went unread, and why', () => {
          expect(result).toMatchObject({ exitCode: 2, stderr: '' });
          expect(result.stdout).toContain('its seat line went unread');
          expect(result.stdout).toContain('M1.1.1B review-owed');
          expect(asRoadmapTodayMasked(result.stdout)).toMatchSnapshot();
        });
      });

      when('[t1] the next pulse runs, and naught moved', () => {
        const result = useThen('the skill runs', () => runPulse());

        then('it still claims no quiet fleet', () => {
          expect(result).toMatchObject({ exitCode: 0, stderr: '' });
          expect(result.stdout).toContain('its seat line went unread');
          expect(result.stdout).toContain('naught new in what could be read');
          expect(result.stdout).not.toContain('no act owed');
          expect(asRoadmapTodayMasked(result.stdout)).toMatchSnapshot();
        });
      });

      when('[t2] a bhrain is there, and draws a blank line', () => {
        const result = useThen('the skill runs', () => {
          const renderAt = path.join(
            scene.dir,
            'node_modules/rhachet-roles-bhrain/dist/domain.operations/route/stepRouteStatusLine.js',
          );
          fs.mkdirSync(path.dirname(renderAt), { recursive: true });
          fs.writeFileSync(
            renderAt,
            'exports.stepRouteStatusLine = async () => ({ line: null });\n',
          );
          return runPulse();
        });

        then('it names the new reason, never the last one', () => {
          expect(result).toMatchObject({ exitCode: 0, stderr: '' });
          expect(result.stdout).toContain('bhrain rendered a blank line');
          expect(result.stdout).not.toContain('has no rhachet-roles-bhrain');
          expect(asRoadmapTodayMasked(result.stdout)).toMatchSnapshot();
        });
      });
    },
  );

  given(
    '[case12] a crew whose passage record is torn, beside a task that runs late',
    () => {
      const CONTENT = '.behavior/v2026_12_01.feat-lesson-reminders/appendix';
      const scene = useBeforeAll(async () => {
        // the seat line is bhrain's own render, read from this repo's node_modules
        const dir = genTempDir({
          slug: 'pulse-case12',
          git: true,
          symlink: [{ at: 'node_modules', to: 'node_modules' }],
        });
        const crew = genCrewTreeOnDisk({ slug: 'pulse-case12' });
        crew.setPassageTorn();
        const tmp = genTempDir({ slug: 'pulse-case12-tmp' });
        fs.mkdirSync(path.join(dir, CONTENT), { recursive: true });
        const task = { size: [3, 1], waits: [], calls: [] };
        fs.writeFileSync(
          path.join(dir, CONTENT, 'roadmap.content.v2026.12.01.n001.json'),
          JSON.stringify({
            meta: {
              title: 'sandpine lesson reminders',
              day0: '2020-01-01',
              rollout: { cutover: 'M1.1.1B' },
              critPath: ['M1.1.1B'],
            },
            tasks: [
              {
                ...task,
                slug: 'M1.1.1B',
                title: 'reminder sends on schedule',
                tree: crew.tree,
              },
              {
                ...task,
                slug: 'M1.1.2F',
                title: 'lesson page shows the reminder opt-in',
              },
            ],
          }),
        );
        // each page is present, so no pulse here renders
        for (const iteration of [1, 2])
          fs.writeFileSync(
            path.join(dir, CONTENT, `roadmap.${asVersion(iteration)}.html`),
            '<html/>',
          );
        return { dir, crew, tmp };
      });

      when('[t0] a pulse runs', () => {
        const result = useThen('the skill runs', () =>
          invokeSkillViaBash({
            skill: SKILL,
            args: ['--clones', scene.crew.clones],
            cwd: scene.dir,
            env: { ...scene.crew.env, TMPDIR: scene.tmp },
          }),
        );

        then('the late task beside it still alarms', () => {
          expect(result).toMatchObject({ exitCode: 2, stderr: '' });
          expect(result.stdout).toContain('M1.1.2F start-late');
        });

        then('it names the torn line, whose it is, and the fix', () => {
          expect(result.stdout).toContain('M1.1.1B: read faulted');
          expect(result.stdout).toContain('line 2 of .behavior/');
          expect(result.stdout).toContain('fix:');
          expect(asDaysMasked(result.stdout)).toMatchSnapshot();
        });

        then('it posts the pull, and no stone it could not be sure of', () => {
          const posted = JSON.parse(
            fs.readFileSync(
              path.join(
                scene.dir,
                CONTENT,
                `roadmap.content.${asVersion(2)}.json`,
              ),
              'utf8',
            ),
          ).tasks[0].progress;
          expect(posted.pull).toMatchObject({
            number: 42,
            status: 'ready for review',
          });
          expect(posted.route).toEqual(undefined);
          expect(result.stdout).toContain('M1.1.1B review-owed');
        });
      });
    },
  );

  given(
    '[case13] a crew whose local tree is not whole, beside a task that runs late',
    () => {
      const CONTENT = '.behavior/v2026_12_01.feat-lesson-reminders/appendix';
      const scene = useBeforeAll(async () => {
        // the seat line is bhrain's own render, read from this repo's node_modules
        const dir = genTempDir({
          slug: 'pulse-case13',
          git: true,
          symlink: [{ at: 'node_modules', to: 'node_modules' }],
        });
        const crew = genCrewTreeOnDisk({ slug: 'pulse-case13' });
        crew.setDreamGone();
        // each page is present, so no pulse here renders
        fs.mkdirSync(path.join(dir, CONTENT), { recursive: true });
        for (const iteration of [1, 2, 3])
          fs.writeFileSync(
            path.join(dir, CONTENT, `roadmap.${asVersion(iteration)}.html`),
            '<html/>',
          );
        const tmp = genTempDir({ slug: 'pulse-case13-tmp' });
        const task = { size: [3, 1], waits: [], calls: [] };
        fs.writeFileSync(
          path.join(dir, CONTENT, 'roadmap.content.v2026.12.01.n001.json'),
          JSON.stringify({
            meta: {
              title: 'sandpine lesson reminders',
              day0: '2020-01-01',
              rollout: { cutover: 'M1.1.1B' },
              critPath: ['M1.1.1B'],
            },
            tasks: [
              {
                ...task,
                slug: 'M1.1.1B',
                title: 'reminder sends on schedule',
                tree: crew.tree,
              },
              {
                ...task,
                slug: 'M1.1.2F',
                title: 'lesson page shows the reminder opt-in',
              },
            ],
          }),
        );
        return { dir, crew, tmp };
      });

      const runPulse = (args: string[]) =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--clones', scene.crew.clones, ...args],
          cwd: scene.dir,
          env: { ...scene.crew.env, TMPDIR: scene.tmp },
        });

      when('[t0] its route links to a dream that is gone', () => {
        const result = useThen('the skill runs', () => runPulse([]));

        then('its tree is read whole, and the late task alarms', () => {
          expect(result).toMatchObject({ exitCode: 2, stderr: '' });
          expect(result.stdout).not.toContain('🟡');
          expect(result.stdout).toContain('M1.1.2F start-late');
          expect(asDaysMasked(result.stdout)).toMatchSnapshot();
        });
      });

      when('[t1] git refuses to read its clone', () => {
        const result = useThen('the skill runs', () => {
          scene.crew.setCloneUnread();
          return runPulse(['--all']);
        });

        then('its task is named, and each late task still alarms', () => {
          expect(result).toMatchObject({ exitCode: 0, stderr: '' });
          expect(result.stdout).toContain('M1.1.1B: read faulted');
          expect(result.stdout).toContain('its local tree went unread');
          expect(result.stdout).toContain('M1.1.1B release-late');
          expect(result.stdout).toContain('M1.1.2F start-late');
          // the words after the comma are git's own
          expect(
            asDaysMasked(result.stdout).replace(
              /(local tree went unread, ).*/,
              '$1{GIT_FAULT}',
            ),
          ).toMatchSnapshot();
        });
      });

      when('[t2] its pull goes back to a draft, its clone still unread', () => {
        const getProgressPosted = (version: number) =>
          JSON.parse(
            fs.readFileSync(
              path.join(
                scene.dir,
                CONTENT,
                `roadmap.content.${asVersion(version)}.json`,
              ),
              'utf8',
            ),
          ).tasks[0].progress;
        const result = useThen('the skill runs', () => {
          scene.crew.setPull({ isDraft: true });
          return runPulse(['--all']);
        });

        then('it posts the pull, and keeps the route it last read', () => {
          expect(result).toMatchObject({ stderr: '' });
          expect(result.stdout).toContain(
            'read faulted, prior read kept; pull: #42 draft ✨ moved',
          );
          expect(getProgressPosted(3).pull.status).toEqual('draft');
          expect(getProgressPosted(2).route).toMatchObject({
            stone: '4.1.roadmap',
          });
          expect(getProgressPosted(3).route).toEqual(
            getProgressPosted(2).route,
          );
        });
      });
    },
  );
});
