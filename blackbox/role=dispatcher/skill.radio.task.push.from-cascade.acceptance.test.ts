import * as fs from 'fs';
import * as path from 'path';

import { given, then, useBeforeAll, when } from 'test-fns';

import {
  genConsumerRepo,
  runRhachetSkill,
  sanitizeOutput,
} from '../.test/infra';

/**
 * .what = radio.task.push --from <cascade file>: each refusal, the send with its write-back, the re-send
 * .why = the flag sends a cascade as its file says, and writes `task:` back so a second push finds the
 *        first. a regression there opens a second issue for one cascade, with every other test green
 *
 * .note = os.fileops is the channel: the same push path as gh.issues, with no github in the way
 */

const OWNER = 'test-owner';

const asCascadeFile = (input: { repo: string; task: string }): string =>
  [
    '---',
    'from: self',
    `repo: ${input.repo}`,
    `task: ${input.task}`,
    '---',
    '# the lesson reminder sends twice',
    '',
    'where: the reminder job',
    '',
  ].join('\n');

const asSnappable = (input: {
  stdout: string;
  stderr: string;
}): { stdout: string; stderr: string } => ({
  stdout: sanitizeOutput(input.stdout).trim(),
  stderr: sanitizeOutput(input.stderr).trim(),
});

describe('radio.task.push --from a cascade file', () => {
  given('[case1] a consumer repo with radio allowed', () => {
    const repoName = `test-repo-from-${Date.now()}`;
    const scene = useBeforeAll(async () => {
      const consumer = await genConsumerRepo({ prefix: 'radio-from-acpt-' });
      const homeDir = path.join(consumer.repoDir, '.home');
      fs.mkdirSync(homeDir);
      runRhachetSkill({
        repo: 'bhuild',
        role: 'dispatcher',
        skill: 'radio.uses',
        args: '--org @all allow',
        repoDir: consumer.repoDir,
        env: { __I_AM_HUMAN: 'true', HOME: homeDir },
        timeout: 30000,
      });
      const cascadeDir = path.join(consumer.repoDir, '.cascades');
      fs.mkdirSync(cascadeDir);
      const runPush = (args: string) =>
        runRhachetSkill({
          repo: 'bhuild',
          role: 'dispatcher',
          skill: 'radio.task.push',
          args,
          repoDir: consumer.repoDir,
          env: { HOME: homeDir },
          timeout: 30000,
        });
      const globalRadioDir = path.join(homeDir, 'git', '.radio', OWNER, repoName);
      return { consumer, cascadeDir, runPush, globalRadioDir };
    });

    afterAll(async () => {
      await fs.promises.rm(scene.globalRadioDir, {
        recursive: true,
        force: true,
      });
    });

    when('[t0] a flag that the file already says is named beside it', () => {
      const result = useBeforeAll(async () => {
        fs.writeFileSync(
          path.join(scene.cascadeDir, 'CL001-reminder-twice.md'),
          asCascadeFile({ repo: `${OWNER}/${repoName}`, task: 'null' }),
        );
        return scene.runPush(
          `--from .cascades/CL001-reminder-twice.md --title "another title"`,
        );
      });

      then('it refuses, and names the flag to drop', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('ConstraintError');
        expect(result.stderr).toContain('drop --title');
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });

    when('[t1] the file is not named as a cascade', () => {
      const result = useBeforeAll(async () => {
        fs.writeFileSync(
          path.join(scene.cascadeDir, 'notes.md'),
          asCascadeFile({ repo: `${OWNER}/${repoName}`, task: 'null' }),
        );
        return scene.runPush('--from .cascades/notes.md');
      });

      then('it refuses, and names the shape of a cascade file', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('CL<nnn>-<slug>.md or CR<nnn>-<slug>.md');
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });

    when('[t2] the file is absent', () => {
      const result = useBeforeAll(async () =>
        scene.runPush('--from .cascades/CL009-absent.md'),
      );

      then('it refuses, and names the file', () => {
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('names a file that is absent');
        expect(asSnappable(result)).toMatchSnapshot();
      });
    });

    when('[t3] the cascade is sent', () => {
      const result = useBeforeAll(async () =>
        scene.runPush(
          '--via os.fileops --from .cascades/CL001-reminder-twice.md',
        ),
      );

      then('it delivers a task made of the title and the body of the file', async () => {
        expect(result.exitCode).toEqual(0);
        const files = await fs.promises.readdir(scene.globalRadioDir);
        const taskFile = files.find(
          (name) => name.startsWith('task.') && name.endsWith('._.md'),
        );
        expect(taskFile).toBeDefined();
        const text = await fs.promises.readFile(
          path.join(scene.globalRadioDir, taskFile as string),
          'utf-8',
        );
        expect(text).toContain('the lesson reminder sends twice');
        expect(text).toContain('where: the reminder job');
      });

      then('it writes the task back into the file, in place of null', () => {
        const text = fs.readFileSync(
          path.join(scene.cascadeDir, 'CL001-reminder-twice.md'),
          'utf-8',
        );
        expect(text).not.toContain('task: null');
        expect(text).toMatch(new RegExp(`task: ${OWNER}/${repoName}#\\S+`));
        expect(text).toContain('# the lesson reminder sends twice');
      });
    });

    when('[t4] the same file is sent again', () => {
      const result = useBeforeAll(async () =>
        scene.runPush(
          '--via os.fileops --from .cascades/CL001-reminder-twice.md',
        ),
      );

      then('it finds the first send, and sends no second task', async () => {
        expect(result.exitCode).toEqual(0);
        expect(result.output).toContain('already sent as');
        const files = await fs.promises.readdir(scene.globalRadioDir);
        const taskFiles = files.filter(
          (name) => name.startsWith('task.') && name.endsWith('._.md'),
        );
        expect(taskFiles).toHaveLength(1);
      });
    });
  });
});
