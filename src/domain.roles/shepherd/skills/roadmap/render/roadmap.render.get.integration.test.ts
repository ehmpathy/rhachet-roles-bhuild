import * as fs from 'fs';
import * as path from 'path';
import { genTempDir, given, then, useBeforeAll, useThen, when } from 'test-fns';
import { pathToFileURL } from 'url';

import { invokeSkillViaBash } from '../../../../../.test/utils/invokeSkillViaBash';

const SKILL = path.join(__dirname, 'roadmap.render.get.sh');
const APPENDIX = '.behavior/v2026_12_01.lesson-reminders/appendix';

/** .what = a git repo with the given files, by path; each path followed to its real place, as the skill does */
const genRepoWithFiles = (input: {
  slug: string;
  files: Record<string, string>;
}): string => {
  const dir = fs.realpathSync(
    genTempDir({ slug: `roadmap-render-get-${input.slug}`, git: true }),
  );
  Object.entries(input.files).forEach(([at, text]) => {
    fs.mkdirSync(path.dirname(path.join(dir, at)), { recursive: true });
    fs.writeFileSync(path.join(dir, at), text);
  });
  return dir;
};

/**
 * .what = a directory with a browser opener that writes each url it is handed, and exits as told
 * .why = a test must never open a window on the host that runs it
 */
const genOpener = (input: { exitCode: number }) => {
  const dir = genTempDir({ slug: 'roadmap-render-get-opener' });
  const log = path.join(dir, 'opened.log');
  ['xdg-open', 'open'].forEach((name) =>
    fs.writeFileSync(
      path.join(dir, name),
      `#!/usr/bin/env bash\necho "$1" >> '${log}'\nexit ${input.exitCode}\n`,
      { mode: 0o755 },
    ),
  );
  return {
    env: { PATH: `${dir}:${process.env.PATH}`, DISPLAY: ':0' },
    getOpened: () => (fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : ''),
  };
};

/** .what = the output with the temp path of the repo masked, since it is host bytes */
const asMasked = (input: { text: string; dir: string }) =>
  input.text.split(input.dir).join('<repo>');

describe('roadmap.render.get.sh', () => {
  given('[case1] the skill is asked for help', () => {
    when('[t0] --help runs', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({ skill: SKILL, args: ['--help'] }),
      );

      then('it names the open, the url, and the skill that draws', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toContain('--open');
        expect(result.stdout).toContain('--output url');
        expect(result.stdout).toContain('rhx roadmap.render.set');
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case2] a route with two versions, each one drawn', () => {
    const scene = useBeforeAll(async () => {
      const dir = genRepoWithFiles({
        slug: 'case2',
        files: {
          [`${APPENDIX}/roadmap.content.v2026.12.01.n001.json`]:
            '{ "meta": {} }',
          [`${APPENDIX}/roadmap.v2026.12.01.n001.html`]: '<html></html>',
          [`${APPENDIX}/roadmap.content.v2026.12.02.n002.json`]:
            '{ "meta": { "asOf": "2026-12-03" } }',
          [`${APPENDIX}/roadmap.v2026.12.02.n002.html`]: '<html></html>',
        },
      });
      const url = pathToFileURL(
        path.join(dir, `${APPENDIX}/roadmap.v2026.12.02.n002.html`),
      ).href;
      return { dir, url };
    });

    when('[t0] it runs', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({ skill: SKILL, args: [], cwd: scene.dir }),
      );

      then('it names the page of the newest version, and its url', () => {
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toContain(`url: ${scene.url}`);
        expect(
          asMasked({ text: result.stdout, dir: scene.dir }),
        ).toMatchSnapshot();
      });
    });

    when('[t1] the url alone is asked', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--output', 'url'],
          cwd: scene.dir,
        }),
      );

      then('it prints the url and no more', () => {
        expect(result).toEqual({
          exitCode: 0,
          stdout: `${scene.url}\n`,
          stderr: '',
        });
      });
    });

    when('[t2] it is asked to open the page', () => {
      const result = useThen('the skill runs', () => {
        const opener = genOpener({ exitCode: 0 });
        const run = invokeSkillViaBash({
          skill: SKILL,
          args: ['--open'],
          cwd: scene.dir,
          env: opener.env,
        });
        return { run, opened: opener.getOpened() };
      });

      then('the browser is handed that url, once', () => {
        expect(result.run.exitCode).toEqual(0);
        expect(result.opened).toEqual(`${scene.url}\n`);
        expect(
          asMasked({ text: result.run.stdout, dir: scene.dir }),
        ).toMatchSnapshot();
      });
    });

    when('[t3] it is asked to open the page, on a seat with no screen', () => {
      const result = useThen('the skill runs', () => {
        const opener = genOpener({ exitCode: 0 });
        const run = invokeSkillViaBash({
          skill: SKILL,
          args: ['--open'],
          cwd: scene.dir,
          env: { ...opener.env, DISPLAY: '', WAYLAND_DISPLAY: '' },
        });
        return { run, opened: opener.getOpened() };
      });

      then('it refuses with exit 2, and names the url to open by hand', () => {
        expect(result.run.exitCode).toEqual(2);
        expect(result.opened).toEqual('');
        expect(result.run.stderr).toContain(scene.url);
        expect(
          asMasked({ text: result.run.stderr, dir: scene.dir }),
        ).toMatchSnapshot();
      });
    });

    when('[t4] the browser fails to open', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--open'],
          cwd: scene.dir,
          env: genOpener({ exitCode: 3 }).env,
        }),
      );

      then('it exits 1, and names the url to open by hand', () => {
        expect(result.exitCode).toEqual(1);
        expect(result.stderr).toContain('it exited 3');
        expect(
          asMasked({ text: result.stderr, dir: scene.dir }),
        ).toMatchSnapshot();
      });
    });

    when('[t5] an older page is named', () => {
      const result = useThen('the skill runs', () =>
        invokeSkillViaBash({
          skill: SKILL,
          args: ['--page', `${APPENDIX}/roadmap.v2026.12.01.n001.html`],
          cwd: scene.dir,
        }),
      );

      then('it names that page', () => {
        expect(result.exitCode).toEqual(0);
        expect(
          asMasked({ text: result.stdout, dir: scene.dir }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case3] a call it cannot take', () => {
    const REFUSALS: {
      name: string;
      files: Record<string, string>;
      args: string[];
    }[] = [
      { name: 'a repo with no roadmap', files: {}, args: [] },
      {
        name: 'a repo with a roadmap in two routes',
        files: {
          [`${APPENDIX}/roadmap.content.v2026.12.01.n001.json`]: '{}',
          '.behavior/v2026_12_02.board-rentals/appendix/roadmap.content.v2026.12.01.n001.json':
            '{}',
        },
        args: [],
      },
      {
        name: 'a newest version that is not drawn, beside an older page',
        files: {
          [`${APPENDIX}/roadmap.v2026.12.01.n001.html`]: '<html></html>',
          [`${APPENDIX}/roadmap.content.v2026.12.02.n002.json`]: '{}',
        },
        args: ['--open'],
      },
      {
        name: 'content that is not json',
        files: {
          [`${APPENDIX}/roadmap.content.v2026.12.01.n001.json`]: '{ meta: ',
          [`${APPENDIX}/roadmap.v2026.12.01.n001.html`]: '<html></html>',
        },
        args: [],
      },
      { name: 'an absent page', files: {}, args: ['--page', 'absent.html'] },
      {
        name: 'a page that is not html',
        files: { 'notes.md': '' },
        args: ['--page', 'notes.md'],
      },
      { name: 'an unknown output', files: {}, args: ['--output', 'json'] },
      { name: 'a flag with no value', files: {}, args: ['--page'] },
      { name: 'an unknown option', files: {}, args: ['--opened'] },
    ];

    REFUSALS.forEach((refusal, i) =>
      when(`[t${i}] ${refusal.name}`, () => {
        const result = useThen('the skill runs', () =>
          invokeSkillViaBash({
            skill: SKILL,
            args: refusal.args,
            cwd: genRepoWithFiles({
              slug: `case3-${i}`,
              files: refusal.files,
            }),
          }),
        );

        then('it refuses with exit 2, the fix named', () => {
          expect(result.exitCode).toEqual(2);
          expect(result.stdout).toEqual('');
          expect(result.stderr).toContain('fix:');
          expect(result.stderr).toMatchSnapshot();
        });
      }),
    );
  });

  given('[case4] a page of another repo', () => {
    when('[t0] it is named from this repo', () => {
      const result = useThen('the skill runs', () => {
        const elsewhere = genRepoWithFiles({
          slug: 'case4-elsewhere',
          files: { 'page.html': '<html></html>' },
        });
        const run = invokeSkillViaBash({
          skill: SKILL,
          args: ['--page', path.join(elsewhere, 'page.html')],
          cwd: genRepoWithFiles({ slug: 'case4-here', files: {} }),
        });
        return { run, elsewhere };
      });

      then('it refuses with exit 2, and says where to run it', () => {
        expect(result.run.exitCode).toEqual(2);
        expect(
          asMasked({ text: result.run.stderr, dir: result.elsewhere }),
        ).toMatchSnapshot();
      });
    });
  });
});
