import * as fs from 'fs';
import * as path from 'path';
import { genTempDir, given, then, useBeforeAll, useThen, when } from 'test-fns';

import { asRoadmapTodayMasked } from '../../../../../.test/utils/asRoadmapTodayMasked';
import { asRoadmapVersionToday } from '../../../../../.test/utils/asRoadmapVersionToday';
import { genCrewTreeOnDisk } from '../../../../../.test/utils/genCrewTreeOnDisk';
import { invokeSkillViaBash } from '../../../../../.test/utils/invokeSkillViaBash';

const SKILL = path.join(__dirname, 'roadmap.progress.set.sh');

/**
 * .what = the content file of one iteration: the first is authored on 2026-12-01, each later one is posted today
 */
const asContentNamed = (iteration: number): string =>
  `roadmap.content.${
    iteration === 1 ? 'v2026.12.01.n001' : asRoadmapVersionToday({ iteration })
  }.json`;

/**
 * .note = a real pull reads trees over the network, through git and gh. cases 1 to 4 run
 *         offline: the help, the refusals that fire before any read, and a roadmap whose tasks
 *         name no tree. [case6] reads a crew's tree on this disk, and posts what moved.
 *         [case7] reads that tree as origin, over git, and withholds a file of it.
 *         [case5] reads the real origin through git and gh, so it needs the
 *         network and a gh login, and it fails loud when it has neither. the pure parts are
 *         clamped in roadmap.progress.set.test.ts
 */
describe('roadmap.progress.set.sh', () => {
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

  given('[case2] a mode the skill does not know', () => {
    when('[t0] it runs with --mode nonesuch', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({ skill: SKILL, args: ['--mode', 'nonesuch'] }),
      );

      then('it refuses with exit 2 before any read', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('--mode must be plan or apply');
      });
    });
  });

  given('[case3] a roadmap whose tasks declare no tree', () => {
    const CONTENT = '.behavior/v2026_12_01.feat-lesson-reminders/appendix';
    const FILE = `${CONTENT}/roadmap.content.v2026.12.01.n001.json`;

    // no task names a tree, so the pull has no repo to read and stays offline
    const roadmap = {
      meta: { title: 'sandpine lesson reminders', day0: '2026-12-01' },
      tasks: [
        { slug: 'M1.1.1B', title: 'reminder sends on schedule' },
        { slug: 'M1.1.2F', title: 'lesson page shows the reminder opt-in' },
      ],
    };

    const scene = useBeforeAll(async () => {
      const dir = genTempDir({ slug: 'pull-case4', git: true });
      fs.mkdirSync(path.join(dir, CONTENT), { recursive: true });
      fs.writeFileSync(path.join(dir, FILE), JSON.stringify(roadmap));
      // the skill keeps its read cache in the os temp dir: point it at a dir of this test
      const tmp = genTempDir({ slug: 'pull-case4-tmp' });
      return { dir, tmp };
    });

    when('[t0] it runs in plan mode', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--content', FILE, '--mode', 'plan'],
          cwd: scene.dir,
          env: { TMPDIR: scene.tmp },
        }),
      );

      then('it exits 0 and says each task has no tree', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toContain('M1.1.1B: no tree declared');
        expect(result.stdout).toContain('M1.1.2F: no tree declared');
        expect(result.stdout).toMatchSnapshot();
      });
    });

    when('[t1] it runs in apply mode, with naught moved', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--content', FILE, '--mode', 'apply'],
          cwd: scene.dir,
          env: { TMPDIR: scene.tmp },
        }),
      );

      then('it exits 0 and posts no new version', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toContain('naught moved; no new version');
        expect(
          fs.existsSync(path.join(scene.dir, CONTENT, asContentNamed(2))),
        ).toEqual(false);
      });
    });
  });

  given('[case6] a task whose tree moved: a stone passed, a pull open', () => {
    const CONTENT = '.behavior/v2026_12_01.feat-lesson-reminders/appendix';

    const scene = useBeforeAll(async () => {
      // the seat line is bhrain's own render, read from this repo's node_modules
      const dir = genTempDir({
        slug: 'pull-case7',
        git: true,
        symlink: [{ at: 'node_modules', to: 'node_modules' }],
      });
      const crew = genCrewTreeOnDisk({ slug: 'pull-case7' });
      const tmp = genTempDir({ slug: 'pull-case7-tmp' });
      fs.mkdirSync(path.join(dir, CONTENT), { recursive: true });
      fs.writeFileSync(
        path.join(dir, CONTENT, 'roadmap.content.v2026.12.01.n001.json'),
        JSON.stringify({
          meta: {
            title: 'sandpine lesson reminders',
            version: 'v2026.12.01.n001',
            day0: '2026-12-01',
          },
          tasks: [
            {
              slug: 'M1.1.1B',
              title: 'reminder sends on schedule',
              tree: crew.tree,
            },
            { slug: 'M1.1.2F', title: 'lesson page shows the opt-in' },
          ],
        }),
      );
      return { dir, crew, tmp };
    });

    const runSet = (mode: 'plan' | 'apply') =>
      invokeSkillViaBash({
        skill: SKILL,
        args: ['--mode', mode, '--clones', scene.crew.clones],
        cwd: scene.dir,
        env: { ...scene.crew.env, TMPDIR: scene.tmp },
      });
    const pathOfVersion = (version: number) =>
      path.join(scene.dir, CONTENT, asContentNamed(version));

    when('[t0] it runs in plan mode', () => {
      const result = useThen('the skill runs', () => runSet('plan'));

      then('it names what moved and how to post it, and writes naught', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.stdout).toContain('✨ moved');
        expect(
          result.stdout.split(scene.crew.clones).join('{CLONES}'),
        ).toMatchSnapshot();
        expect(fs.existsSync(pathOfVersion(2))).toEqual(false);
      });

      then('the apply it names reads the same clones as this plan', () => {
        expect(result.stdout).toContain(
          `rhx roadmap.progress.set --clones ${scene.crew.clones} --mode apply`,
        );
      });
    });

    when('[t1] it runs in apply mode', () => {
      const result = useThen('the skill runs', () => runSet('apply'));

      then('it posts a new version, and says which', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.stdout).toContain(`${asContentNamed(2)} (1 moved)`);
        expect(asRoadmapTodayMasked(result.stdout)).toMatchSnapshot();
      });

      then('the new version has the read; the other task is untouched', () => {
        const posted = JSON.parse(fs.readFileSync(pathOfVersion(2), 'utf8'));
        expect(posted.meta.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(posted.meta.version).toEqual(
          `v${posted.meta.asOf.split('-').join('.')}.n002`,
        );
        expect(posted.tasks[0].progress.route).toMatchObject({
          stone: '4.1.roadmap',
          passed: 1,
          total: 3,
          source: 'local',
          lineWhy: null,
        });
        expect(posted.tasks[0].progress.pull).toMatchObject({
          number: 42,
          status: 'ready for review',
        });
        expect(posted.tasks[1].progress).toEqual(undefined);
      });

      then('the version it read stays as it was', () => {
        const prior = JSON.parse(fs.readFileSync(pathOfVersion(1), 'utf8'));
        expect(prior.tasks[0].progress).toEqual(undefined);
      });
    });

    when('[t2] it runs again, with no move since', () => {
      const result = useThen('the skill runs', () => runSet('apply'));

      then('it posts no third version', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.stdout).toContain('naught moved; no new version');
        expect(asRoadmapTodayMasked(result.stdout)).toMatchSnapshot();
        expect(fs.existsSync(pathOfVersion(3))).toEqual(false);
      });
    });

    when('[t3] it applies from v1, whose next version is on disk', () => {
      const before = useThen('v2 is read', () => ({
        text: fs.readFileSync(pathOfVersion(2), 'utf8'),
      }));
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: [
            ...[
              '--content',
              `${CONTENT}/roadmap.content.v2026.12.01.n001.json`,
            ],
            ...['--mode', 'apply', '--clones', scene.crew.clones],
          ],
          cwd: scene.dir,
          env: { ...scene.crew.env, TMPDIR: scene.tmp },
        }),
      );

      then('it refuses, and never writes over a posted version', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('next version already exists');
        expect(result.stderr).toContain('fix:');
        expect(asRoadmapTodayMasked(result.stderr)).toMatchSnapshot();
        expect(fs.readFileSync(pathOfVersion(2), 'utf8')).toEqual(before.text);
      });
    });

    when('[t4] a day went by since the last post, and naught moved', () => {
      const getPosted = (version: number) =>
        JSON.parse(fs.readFileSync(pathOfVersion(version), 'utf8'));
      const result = useThen('the skill runs twice', () => {
        const posted = getPosted(2);
        const meta = { ...posted.meta, asOf: '2026-12-01' };
        fs.writeFileSync(pathOfVersion(2), JSON.stringify({ ...posted, meta }));
        return { first: runSet('apply'), second: runSet('apply') };
      });

      then(
        'the first read of the day is posted, so it never reads stale',
        () => {
          expect(result.first).toMatchObject({ exitCode: 0, stderr: '' });
          expect(asRoadmapTodayMasked(result.first.stdout)).toMatchSnapshot();
          expect(getPosted(3).meta.asOf > '2026-12-01').toEqual(true);
          expect(getPosted(3).tasks).toEqual(getPosted(2).tasks);
        },
      );

      then('the next read of that day posts no more', () => {
        expect(result.second).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.second.stdout).toContain('naught moved; no new version');
        expect(fs.existsSync(pathOfVersion(4))).toEqual(false);
      });
    });
  });

  given('[case7] a crew with no local clone here, read from origin', () => {
    const CONTENT = '.behavior/v2026_12_01.feat-lesson-reminders/appendix';

    const scene = useBeforeAll(async () => {
      const dir = genTempDir({
        slug: 'pull-case8',
        git: true,
        symlink: [{ at: 'node_modules', to: 'node_modules' }],
      });
      const crew = genCrewTreeOnDisk({ slug: 'pull-case8' });
      // no clone is offered, so each read goes to origin, a file at a time
      const clones = genTempDir({ slug: 'pull-case8-noclones' });
      const tmp = genTempDir({ slug: 'pull-case8-tmp' });
      fs.mkdirSync(path.join(dir, CONTENT), { recursive: true });
      fs.writeFileSync(
        path.join(dir, CONTENT, 'roadmap.content.v2026.12.01.n001.json'),
        JSON.stringify({
          meta: {
            title: 'sandpine lesson reminders',
            version: 'v2026.12.01.n001',
            day0: '2026-12-01',
          },
          tasks: [
            {
              slug: 'M1.1.1B',
              title: 'reminder sends on schedule',
              tree: crew.tree,
            },
          ],
        }),
      );
      return { dir, crew, clones, tmp };
    });

    const runSet = () =>
      invokeSkillViaBash({
        skill: SKILL,
        args: ['--mode', 'apply', '--clones', scene.clones],
        cwd: scene.dir,
        env: { ...scene.crew.env, TMPDIR: scene.tmp },
      });
    const pathOfVersion = (version: number) =>
      path.join(scene.dir, CONTENT, asContentNamed(version));
    const getRoutePosted = (version: number) =>
      JSON.parse(fs.readFileSync(pathOfVersion(version), 'utf8')).tasks[0]
        .progress.route;

    when('[t0] it runs for the first time', () => {
      const result = useThen('the skill runs', () => runSet());

      then('it posts the read, with the day its tree was pushed', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.stdout).toContain('(origin)');
        expect(result.stdout).toContain('(as pushed 2026-12-04)');
        expect(result.stdout).toContain('1 head fetched');
        expect(asRoadmapTodayMasked(result.stdout)).toMatchSnapshot();
        expect(getRoutePosted(2)).toMatchObject({
          stone: '4.1.roadmap',
          passed: 1,
          source: 'origin',
          lineWhy: null,
        });
      });
    });

    when('[t1] it runs again, with no push since', () => {
      const result = useThen('the skill runs', () => runSet());

      then('it keeps the read, and fetches naught', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.stdout).toContain('0 heads fetched, 1 unmoved and kept');
        expect(asRoadmapTodayMasked(result.stdout)).toMatchSnapshot();
        expect(fs.existsSync(pathOfVersion(3))).toEqual(false);
      });
    });

    when('[t2] the crew passed a stone, and a file of it is refused', () => {
      const result = useThen('the skill runs', () => {
        scene.crew.setStonePassed({ stone: '4.1.roadmap' });
        scene.crew.setPassageServed({ served: false });
        return runSet();
      });

      then('it names the fault, and never posts the crew as not begun', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.stdout).toContain('read faulted, prior read kept');
        expect(result.stdout).not.toContain('not begun');
        expect(fs.existsSync(pathOfVersion(3))).toEqual(false);
        // the words after the comma are git's own, and name an object by its hash
        expect(
          asRoadmapTodayMasked(result.stdout).replace(
            /(unread on origin, ).*/,
            '$1{GIT_FAULT}',
          ),
        ).toMatchSnapshot();
      });
    });

    when('[t3] the file is served again', () => {
      const result = useThen('the skill runs', () => {
        scene.crew.setPassageServed({ served: true });
        return runSet();
      });

      then('the part read was never kept, so the move is posted', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(asRoadmapTodayMasked(result.stdout)).toMatchSnapshot();
        expect(getRoutePosted(3)).toMatchObject({
          stone: '5.1.execution',
          passed: 2,
          source: 'origin',
        });
      });
    });
  });

  given('[case8] a crew whose route is bound, with no stone in it yet', () => {
    const CONTENT = '.behavior/v2026_12_01.feat-lesson-reminders/appendix';
    const FILE = `${CONTENT}/roadmap.content.v2026.12.01.n001.json`;

    const scene = useBeforeAll(async () => {
      const dir = genTempDir({
        slug: 'pull-case9',
        git: true,
        symlink: [{ at: 'node_modules', to: 'node_modules' }],
      });
      const crew = genCrewTreeOnDisk({ slug: 'pull-case9' });
      crew.setStonesUnlaid();
      const tmp = genTempDir({ slug: 'pull-case9-tmp' });
      fs.mkdirSync(path.join(dir, CONTENT), { recursive: true });
      fs.writeFileSync(
        path.join(dir, FILE),
        JSON.stringify({
          meta: { title: 'sandpine lesson reminders', day0: '2026-12-01' },
          tasks: [
            {
              slug: 'M1.1.1B',
              title: 'reminder sends on schedule',
              tree: crew.tree,
            },
          ],
        }),
      );
      return { dir, crew, tmp };
    });

    when('[t0] it runs in plan mode, on a content file it is given', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--content', FILE, '--clones', scene.crew.clones],
          cwd: scene.dir,
          env: { ...scene.crew.env, TMPDIR: scene.tmp },
        }),
      );

      then('it says no stone is there, and never reads as complete', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.stdout).toContain('no stone in its route yet');
        expect(result.stdout).not.toContain('route complete');
        expect(
          result.stdout.split(scene.crew.clones).join('{CLONES}'),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case9] a task whose tree names its repo with no org', () => {
    const CONTENT = '.behavior/v2026_12_01.feat-lesson-reminders/appendix';
    const FILE = `${CONTENT}/roadmap.content.v2026.12.01.n001.json`;

    const scene = useBeforeAll(async () => {
      const dir = genTempDir({ slug: 'pull-case10', git: true });
      const tmp = genTempDir({ slug: 'pull-case10-tmp' });
      fs.mkdirSync(path.join(dir, CONTENT), { recursive: true });
      fs.writeFileSync(
        path.join(dir, FILE),
        JSON.stringify({
          meta: { title: 'sandpine lesson reminders', day0: '2026-12-01' },
          tasks: [
            {
              slug: 'M1.1.1B',
              title: 'reminder sends on schedule',
              tree: {
                repo: 'svc-lessons',
                branch: 'beav/feat-lesson-reminders',
              },
            },
          ],
        }),
      );
      return { dir, tmp };
    });

    when('[t0] it runs in plan mode', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--content', FILE],
          cwd: scene.dir,
          env: { TMPDIR: scene.tmp },
        }),
      );

      then('it names the fix, and asks github naught', () => {
        expect(result).toMatchObject({ exitCode: 0, stderr: '' });
        expect(result.stdout).toContain('write it as <org>/<repo>');
        expect(result.stdout).toContain('reads: 0 repos');
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case5] a task whose tree is a real branch of a public repo', () => {
    const CONTENT = '.behavior/v2026_12_01.feat-lesson-reminders/appendix';
    const FILE = `${CONTENT}/roadmap.content.v2026.12.01.n001.json`;

    // the real boundary: git ls-remote and the gh pr list, against this repo's own origin;
    // no local clone is offered, so the read goes to the git server
    const roadmap = {
      meta: { title: 'sandpine lesson reminders', day0: '2026-12-01' },
      tasks: [
        {
          slug: 'M1.1.1B',
          title: 'reminder sends on schedule',
          tree: { repo: 'ehmpathy/rhachet-roles-bhuild', branch: 'main' },
        },
      ],
    };

    const scene = useBeforeAll(async () => {
      const dir = genTempDir({ slug: 'pull-case6', git: true });
      fs.mkdirSync(path.join(dir, CONTENT), { recursive: true });
      fs.writeFileSync(path.join(dir, FILE), JSON.stringify(roadmap));
      const clones = genTempDir({ slug: 'pull-case6-clones' });
      const tmp = genTempDir({ slug: 'pull-case6-tmp' });
      // the git read is real; the pull list is a `gh` shim, so a github api outage never turns this case red
      const bin = genTempDir({ slug: 'pull-case6-bin' });
      fs.writeFileSync(
        path.join(bin, 'gh'),
        `#!/usr/bin/env bash\nif [[ "$1" == "pr" ]]; then echo '[]'; fi\nexit 0\n`,
        { mode: 0o755 },
      );
      // the same roadmap, against a gh that is down: the outage case
      const binDown = genTempDir({ slug: 'pull-case6-bindown' });
      fs.writeFileSync(
        path.join(binDown, 'gh'),
        `#!/usr/bin/env bash\nif [[ "$1" == "pr" ]]; then echo 'HTTP 502: 502 Bad Gateway' >&2; exit 1; fi\nexit 0\n`,
        { mode: 0o755 },
      );
      return { dir, clones, tmp, bin, binDown };
    });

    when('[t1] it runs while gh is down', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: [
            '--content',
            FILE,
            '--mode',
            'apply',
            '--clones',
            scene.clones,
          ],
          cwd: scene.dir,
          env: {
            TMPDIR: scene.tmp,
            PATH: `${scene.binDown}:${process.env.PATH}`,
          },
        }),
      );

      then(
        'it names the fault, keeps the prior read, and posts no version',
        () => {
          expect(result.exitCode).toEqual(0);
          expect(result.stdout).toContain(
            'M1.1.1B: read faulted, prior read kept',
          );
          expect(result.stdout).toContain(
            '└─ pull read refused, HTTP 502: 502 Bad Gateway',
          );
          expect(result.stdout).toContain(
            'naught new in what could be read; no new version',
          );
          expect(result.stdout).toMatchSnapshot();
          expect(
            fs.existsSync(path.join(scene.dir, CONTENT, asContentNamed(2))),
          ).toEqual(false);
        },
      );
    });

    when('[t0] it runs in plan mode against the real git server', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--content', FILE, '--mode', 'plan', '--clones', scene.clones],
          cwd: scene.dir,
          env: {
            TMPDIR: scene.tmp,
            PATH: `${scene.bin}:${process.env.PATH}`,
          },
        }),
      );

      then('it exits 0, and the read did not fault', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toContain('M1.1.1B:');
        expect(result.stdout).not.toContain('read faulted');
      });

      then('it read one repo from the git server, and posts the read', () => {
        expect(result.stdout).toContain('reads: 1 repo (');
        expect(result.stdout).toContain('(origin)');
      });
    });
  });

  given('[case4] input the skill must refuse', () => {
    const scene = useBeforeAll(async () => {
      const mk = (slug: string) => genTempDir({ slug, git: true });
      const put = (dir: string, route: string, name: string, text: string) => {
        fs.mkdirSync(path.join(dir, route, 'appendix'), { recursive: true });
        fs.writeFileSync(path.join(dir, route, 'appendix', name), text);
      };
      const none = mk('pull-case5-none');
      const bad = mk('pull-case5-bad');
      const keys = mk('pull-case5-keys');
      const two = mk('pull-case5-two');
      const plain = mk('pull-case5-plain');
      const v = 'roadmap.content.v2026.12.01.n001.json';
      put(bad, '.behavior/v2026_12_01.a', v, '{ not json');
      put(keys, '.behavior/v2026_12_01.a', v, JSON.stringify({ meta: {} }));
      put(two, '.behavior/v2026_12_01.a', v, '{}');
      put(two, '.behavior/v2026_12_01.b', v, '{}');
      put(
        plain,
        '.behavior/v2026_12_01.a',
        'roadmap.json',
        JSON.stringify({ meta: {}, tasks: [] }),
      );
      const retitled = mk('pull-case5-retitled');
      put(
        retitled,
        '.behavior/v2026_12_01.a',
        v,
        JSON.stringify({ meta: {}, tasks: [] }),
      );
      fs.writeFileSync(
        path.join(retitled, '.behavior/v2026_12_01.a/4.1.roadmap.yield.md'),
        '# roadmap\n\n## retired ids\n\n| M1.0.2B | board rentals | M1.0.4B | x |\n',
      );
      const tmp = genTempDir({ slug: 'pull-case5-tmp' });
      return { none, bad, keys, two, plain, retitled, tmp };
    });

    const REFUSALS: {
      name: string;
      dir: 'none' | 'bad' | 'keys' | 'two' | 'plain' | 'retitled';
      args: string[];
    }[] = [
      { name: 'no roadmap content at all', dir: 'none', args: [] },
      { name: 'a content file that is no json', dir: 'bad', args: [] },
      { name: 'a content file that lacks a key', dir: 'keys', args: [] },
      { name: 'roadmap content in two routes', dir: 'two', args: [] },
      {
        name: 'an absent content file',
        dir: 'none',
        args: ['--content', 'nonesuch.json'],
      },
      {
        name: 'apply on a file with no version',
        dir: 'plain',
        args: [
          '--content',
          '.behavior/v2026_12_01.a/appendix/roadmap.json',
          '--mode',
          'apply',
        ],
      },
      { name: 'an unknown option', dir: 'none', args: ['--nonesuch'] },
      { name: 'a bad mode', dir: 'none', args: ['--mode', 'nonesuch'] },
      { name: 'a bad source', dir: 'none', args: ['--from', 'nonesuch'] },
      {
        name: 'a roadmap whose retired table wears its old title',
        dir: 'retitled',
        args: [],
      },
      { name: 'a flag with no value', dir: 'none', args: ['--clones'] },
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
      }),
    );
  });
});
