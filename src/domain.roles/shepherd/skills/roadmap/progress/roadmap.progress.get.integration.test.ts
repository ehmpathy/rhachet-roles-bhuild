import * as fs from 'fs';
import * as path from 'path';
import { genTempDir, given, then, useBeforeAll, useThen, when } from 'test-fns';

import { invokeSkillViaBash } from '../../../../../.test/utils/invokeSkillViaBash';

const SKILL = path.join(__dirname, 'roadmap.progress.get.sh');

// .note = the flag rules are clamped in roadmap.progress.get.test.ts; this suite runs the skill
describe('roadmap.progress.get.sh', () => {
  given('[case1] the skill is asked for help', () => {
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

  given('[case2] an option the skill does not know', () => {
    when('[t0] it runs with --nonesuch', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({ skill: SKILL, args: ['--nonesuch'] }),
      );

      then('it refuses with exit 2 and names the fix', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('unknown option');
        expect(result.stderr).toContain('fix:');
      });
    });

    when('[t1] it runs with a flag that has no value', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({ skill: SKILL, args: ['--content'] }),
      );

      then('it refuses with exit 2, and the message is snapped', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('--content lacks its value');
        expect(result).toMatchSnapshot();
      });
    });
  });

  given('[case3] a late task in a route', () => {
    const ROUTE = '.behavior/v2026_12_01.feat-lesson-reminders';
    const COORDINATOR =
      'phone://grove=grove-sandpine-v20260901/tree=svc-lessons.beav.feat-lesson-reminders/clone=director';

    // the demo roadmap: built 2026-11-30, so day 0 is 2026-12-01; M1.1.2F has not begun
    const roadmap = {
      meta: {
        title: 'sandpine lesson reminders',
        built: '2026-11-30',
        day0: '2026-12-01',
        asOf: '2026-12-06',
        rollout: { cutover: 'M3.1.1B' },
        critPath: ['M1.1.1B', 'M1.1.2F', 'M3.1.1B'],
      },
      tasks: [
        {
          slug: 'M1.1.1B',
          title: 'reminder sends on schedule',
          size: [3, 1],
          waits: [],
          calls: [],
          progress: {
            started: '2026-12-01',
            shippable: '2026-12-04',
            released: '2026-12-05',
          },
        },
        {
          slug: 'M1.1.2F',
          title: 'lesson page shows the reminder opt-in',
          size: [2, 1],
          waits: [['M1.1.1B', 'build', 'the reminder api', 'it sends']],
          calls: [],
        },
        {
          slug: 'M3.1.1B',
          title: 'prod cutover',
          size: [1, 1],
          waits: [
            ['M1.1.2F', 'prove', 'the opt-in is live', 'a surfer saw it'],
          ],
          calls: [],
        },
      ],
    };

    const scene = useBeforeAll(async () => {
      const dirNoCharter = genTempDir({
        slug: 'check-case4-no-charter',
        git: true,
      });
      const dirCharter = genTempDir({ slug: 'check-case4-charter', git: true });
      const contentRel = `${ROUTE}/appendix/roadmap.content.v2026.12.01.n001.json`;
      for (const dir of [dirNoCharter, dirCharter]) {
        fs.mkdirSync(path.join(dir, ROUTE, 'appendix'), { recursive: true });
        fs.writeFileSync(path.join(dir, contentRel), JSON.stringify(roadmap));
      }
      fs.writeFileSync(
        path.join(dirCharter, ROUTE, 'charter.granted.shepherd.md'),
        `the coordinator: ${COORDINATOR}\n`,
      );
      return { dirNoCharter, dirCharter, contentRel };
    });

    when('[t0] the route has no granted charter', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--content', scene.contentRel, '--now', '2026-12-06'],
          cwd: scene.dirNoCharter,
        }),
      );

      then('it flags the task and exits 2', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toContain('M1.1.2F start-late');
      });

      then('the chase names no address, and the fix to get one', () => {
        expect(result.stdout).toContain(
          `no coordinator address: charter.granted.shepherd.md is absent from ${ROUTE}/`,
        );
        expect(result.stdout).toContain(
          'fix: ask the sponsor to grant the charter, from charter.outline (role shepherd)',
        );
        expect(result.stdout).not.toContain('rhx phone.text set');
        expect(result.stdout).toMatchSnapshot();
      });
    });

    when(
      '[t1] the route has a granted charter that names the coordinator',
      () => {
        const result = useThen('the skill runs', () =>
          invokeSkillViaBash({
            skill: SKILL,
            args: ['--content', scene.contentRel, '--now', '2026-12-06'],
            cwd: scene.dirCharter,
          }),
        );

        then('the chase texts the coordinator, with no fix owed', () => {
          expect(result.exitCode).toEqual(2);
          expect(result.stdout).toContain(
            `rhx phone.text set --into ${COORDINATOR}`,
          );
          expect(result.stdout).not.toContain('no coordinator address');
          expect(result.stdout).toMatchSnapshot();
        });
      },
    );

    // each variant a caller meets, on the same route, run and snapped: the bytes a reviewer reads
    const VARIANTS: { name: string; args: string[] }[] = [
      {
        name: 'the check-in text, flagged',
        args: ['--as', 'checkin', '--now', '2026-12-06'],
      },
      {
        name: 'the check-in text, on time',
        args: ['--as', 'checkin', '--now', '2026-12-01'],
      },
      { name: 'the on-time output', args: ['--now', '2026-12-01'] },
      { name: 'the stale-post output', args: ['--now', '2026-12-20'] },
      {
        name: 'the stop-hook reminder',
        args: ['--when', 'hook.onStop', '--now', '2026-12-06'],
      },
      { name: 'a bad --as', args: ['--as', 'nonesuch'] },
      { name: 'a bad --when', args: ['--when', 'nonesuch'] },
      { name: 'a bad --now', args: ['--now', 'nonesuch'] },
    ];
    VARIANTS.forEach((variant, i) =>
      when(`[t${i + 2}] ${variant.name}`, () => {
        const result = useThen('the skill runs', () =>
          invokeSkillViaBash({
            skill: SKILL,
            args: ['--content', scene.contentRel, ...variant.args],
            cwd: scene.dirCharter,
          }),
        );

        then('its exit code and both streams are snapped', () => {
          expect(typeof result.exitCode).toEqual('number');
          expect(result).toMatchSnapshot();
        });
      }),
    );

    // the critical task is begun, so the check-in names the days it has spent
    when('[t11] the first unreleased critical task is begun', () => {
      const result = useThen('the skill runs', () => {
        const begun = {
          ...roadmap,
          tasks: roadmap.tasks.reduce<unknown[]>(
            (acc, t) => [
              ...acc,
              t.slug === 'M1.1.2F'
                ? {
                    ...t,
                    progress: {
                      started: '2026-12-04',
                      shippable: null,
                      released: null,
                    },
                  }
                : t,
            ],
            [],
          ),
        };
        const contentRel = `${ROUTE}/appendix/roadmap.content.v2026.12.02.n002.json`;
        fs.writeFileSync(
          path.join(scene.dirCharter, contentRel),
          JSON.stringify(begun),
        );
        return invokeSkillViaBash({
          skill: SKILL,
          args: [
            '--content',
            contentRel,
            '--as',
            'checkin',
            '--now',
            '2026-12-06',
          ],
          cwd: scene.dirCharter,
        });
      });

      then('the check-in names the days spent, and is snapped', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toContain('spent');
        expect(result).toMatchSnapshot();
      });
    });

    // a pinned --now is local midnight, so the flags stay the same on every host zone
    when('[t10] the same --now runs under zones east and west of utc', () => {
      const results = useThen('the skill runs in each zone', () => {
        const out: { stdout: string }[] = [];
        for (const tz of ['UTC', 'Australia/Brisbane', 'America/Los_Angeles'])
          out.push(
            invokeSkillViaBash({
              skill: SKILL,
              args: ['--content', scene.contentRel, '--now', '2026-12-06'],
              cwd: scene.dirCharter,
              env: { TZ: tz },
            }),
          );
        return out;
      });

      then('the output is the same in each zone', () => {
        expect(results[1]?.stdout).toEqual(results[0]?.stdout);
        expect(results[2]?.stdout).toEqual(results[0]?.stdout);
        expect(results[0]?.stdout).toContain('day 5.0');
      });
    });
  });

  given('[case5] a roadmap with one late task of each kind', () => {
    const ROUTE = '.behavior/v2026_12_01.feat-lesson-reminders';
    const NOW = '2026-12-03';

    // day 2: the first task's code ran over, the second is off the live day path, the third waits
    // on its reviewer with a day of buffer left, and the fourth has not begun
    const asRoadmap = (input: { asOf: string | null }) => ({
      meta: {
        title: 'sandpine lesson reminders',
        built: '2026-11-30',
        day0: '2026-12-01',
        ...(input.asOf ? { asOf: input.asOf } : {}),
        rollout: { cutover: 'M3.1.1B' },
        critPath: ['M1.1.1B', 'M3.1.1B'],
      },
      tasks: [
        {
          slug: 'M1.1.1B',
          title: 'reminder sends on schedule',
          size: [1, 2],
          waits: [],
          calls: [],
          progress: { pull: { number: 17, status: 'draft' } },
        },
        {
          slug: 'M1.1.2B',
          title: 'swell forecasts feed',
          size: [1, 0],
          waits: [],
          calls: [],
          progress: { started: '2026-12-01', note: 'the feed is slow' },
        },
        {
          slug: 'M1.1.3F',
          title: 'lesson page shows the reminder opt-in',
          size: [1, 0],
          waits: [],
          calls: [],
          progress: {
            started: '2026-12-01',
            shippable: '2026-12-02',
            pull: { number: 42, status: 'ready for review' },
          },
        },
        {
          slug: 'M1.1.4F',
          title: 'board rentals screen',
          size: [1, 0],
          waits: [],
          calls: [],
        },
        {
          slug: 'M3.1.1B',
          title: 'prod cutover',
          size: [1, 1],
          waits: [
            ['M1.1.1B', 'prove', 'the sender is live', 'a reminder sent'],
            ['M1.1.3F', 'prove', 'the opt-in is live', 'a surfer saw it'],
            ['M1.1.4F', 'prove', 'the screen is live', 'a surfer saw it'],
          ],
          calls: [],
        },
      ],
    });

    const scene = useBeforeAll(async () => {
      const dir = genTempDir({ slug: 'check-case5-kinds', git: true });
      fs.mkdirSync(path.join(dir, ROUTE, 'appendix'), { recursive: true });
      const posted = `${ROUTE}/appendix/roadmap.content.v2026.12.02.n002.json`;
      const unposted = `${ROUTE}/appendix/roadmap.content.v2026.12.01.n001.json`;
      fs.writeFileSync(
        path.join(dir, posted),
        JSON.stringify(asRoadmap({ asOf: NOW })),
      );
      fs.writeFileSync(
        path.join(dir, unposted),
        JSON.stringify(asRoadmap({ asOf: null })),
      );
      // a charter granted before its coordinator had an address
      fs.writeFileSync(
        path.join(dir, ROUTE, 'charter.granted.shepherd.md'),
        'the coordinator: to be named\n',
      );
      return { dir, posted, unposted };
    });

    const CALLS: {
      name: string;
      content: 'posted' | 'unposted';
      args: string[];
      exitCode: number;
      says: string[];
    }[] = [
      {
        name: 'the whole check',
        content: 'posted',
        args: [],
        exitCode: 2,
        says: [
          'M1.1.1B shippable-late',
          'M1.1.2B release-late, off the live day path',
          'M1.1.3F release-late, in review (pull #42), 1d of buffer left',
          'who reviews it, and by when?',
          'M1.1.4F start-late',
          'charter.granted.shepherd.md names no phone address',
        ],
      },
      {
        name: 'the check-in text, with no progress posted',
        content: 'unposted',
        args: ['--as', 'checkin'],
        exitCode: 0,
        says: ['begun: pull #17 draft', 'progress posted never (stale)'],
      },
      {
        name: 'the stop hook, with no progress posted',
        content: 'unposted',
        args: ['--when', 'hook.onStop'],
        exitCode: 0,
        says: ['progress posted never, post it first', '4 behind'],
      },
    ];
    CALLS.forEach((call, i) =>
      when(`[t${i}] ${call.name}`, () => {
        const result = useThen('the skill runs', () =>
          invokeSkillViaBash({
            skill: SKILL,
            args: [
              '--content',
              scene[call.content],
              '--now',
              NOW,
              ...call.args,
            ],
            cwd: scene.dir,
          }),
        );

        then('it says each part, and its output is snapped', () => {
          expect(result).toMatchObject({ exitCode: call.exitCode, stderr: '' });
          for (const part of call.says) expect(result.stdout).toContain(part);
          expect(result.stdout).toMatchSnapshot();
        });
      }),
    );
  });

  given('[case4] a content file the skill must refuse', () => {
    const scene = useBeforeAll(async () => {
      const dirNone = genTempDir({ slug: 'check-case5-none', git: true });
      const dirBad = genTempDir({ slug: 'check-case5-bad', git: true });
      const dirKeys = genTempDir({ slug: 'check-case5-keys', git: true });
      const dirTwo = genTempDir({ slug: 'check-case5-two', git: true });
      const put = (dir: string, route: string, text: string) => {
        fs.mkdirSync(path.join(dir, route, 'appendix'), { recursive: true });
        fs.writeFileSync(
          path.join(
            dir,
            route,
            'appendix',
            'roadmap.content.v2026.12.01.n001.json',
          ),
          text,
        );
      };
      put(dirBad, '.behavior/v2026_12_01.a', '{ not json');
      put(dirKeys, '.behavior/v2026_12_01.a', JSON.stringify({ meta: {} }));
      put(dirTwo, '.behavior/v2026_12_01.a', '{}');
      put(dirTwo, '.behavior/v2026_12_01.b', '{}');
      const dirDay0 = genTempDir({ slug: 'check-case5-day0', git: true });
      const dirCut = genTempDir({ slug: 'check-case5-cut', git: true });
      put(
        dirDay0,
        '.behavior/v2026_12_01.a',
        JSON.stringify({ meta: {}, tasks: [] }),
      );
      put(
        dirCut,
        '.behavior/v2026_12_01.a',
        JSON.stringify({
          meta: {
            day0: '2026-12-02',
            rollout: { cutover: 'M9.9.9B' },
            critPath: [],
          },
          tasks: [
            {
              slug: 'M1.1.1B',
              title: 'reminder',
              size: [1, 1],
              waits: [],
              calls: [],
            },
          ],
        }),
      );
      return { dirNone, dirBad, dirKeys, dirTwo, dirDay0, dirCut };
    });

    const REFUSALS: {
      name: string;
      dir: 'dirNone' | 'dirBad' | 'dirKeys' | 'dirTwo' | 'dirDay0' | 'dirCut';
    }[] = [
      { name: 'no roadmap content at all', dir: 'dirNone' },
      { name: 'a content file that is no json', dir: 'dirBad' },
      { name: 'a content file that lacks a key', dir: 'dirKeys' },
      { name: 'roadmap content in two routes', dir: 'dirTwo' },
      { name: 'a roadmap whose meta lacks day0', dir: 'dirDay0' },
      { name: 'a cutover that names an absent task', dir: 'dirCut' },
    ];
    REFUSALS.forEach((refusal, i) =>
      when(`[t${i}] ${refusal.name}`, () => {
        const result = useThen('the skill runs', () =>
          invokeSkillViaBash({
            skill: SKILL,
            args: ['--now', '2026-12-06'],
            cwd: scene[refusal.dir],
          }),
        );

        then('it refuses with exit 2, and the message is snapped', () => {
          expect(result.exitCode).toEqual(2);
          expect(result.stderr).toContain('fix:');
          expect(result).toMatchSnapshot();
        });
      }),
    );

    // the stop hook never blocks, though the content is bad: it exits 0 and says naught
    when('[t6] the stop hook reads a bad content file', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--now', '2026-12-06', '--when', 'hook.onStop'],
          cwd: scene.dirDay0,
        }),
      );

      then('it exits 0, and prints naught', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toEqual('');
      });
    });

    // a check-in sent from a bad file prints no text: the refusal rides stderr
    when('[t7] the check-in reads a bad content file', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--now', '2026-12-06', '--as', 'checkin'],
          cwd: scene.dirDay0,
        }),
      );

      then('it exits 2 with an empty stdout, and the fix on stderr', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toEqual('');
        expect(result.stderr).toContain('fix:');
      });
    });
  });
});
