import { getError } from 'helpful-errors';
import { given, then, when } from 'test-fns';

import {
  asCascadeTextWithTask,
  asPushFromCascadeFile,
} from './asPushFromCascadeFile';

const FILE = [
  '---',
  'from: self',
  'repo: sandpine/svc-lessons',
  'task: null',
  '---',
  '# the lesson reminder sends twice',
  '',
  'where: the reminder job',
].join('\n');

describe('asPushFromCascadeFile', () => {
  given('a cascade file with a title and a repo', () => {
    when('[t0] it is read', () => {
      then('the title, body, repo, and a null task come back', () => {
        const got = asPushFromCascadeFile({ text: FILE, path: 'CL001.md' });
        expect(got.title).toEqual('the lesson reminder sends twice');
        expect(got.body).toEqual('where: the reminder job');
        expect(got.repo).toEqual('sandpine/svc-lessons');
        expect(got.task).toBeNull();
      });
    });
    when('[t1] a task is written back', () => {
      then('the head names the task and the body is unchanged', () => {
        const text = asCascadeTextWithTask({
          text: FILE,
          task: 'sandpine/svc-lessons#12',
        });
        expect(text).toContain('task: sandpine/svc-lessons#12');
        expect(text).not.toContain('task: null');
        expect(
          asPushFromCascadeFile({ text, path: 'CL001.md' }).task,
        ).toEqual('sandpine/svc-lessons#12');
      });
    });
  });

  given('a cascade file that cannot be sent', () => {
    const cases = [
      ['no repo', FILE.replace('repo: sandpine/svc-lessons', 'repo:')],
      ['dropped', FILE.replace('task: null', 'task: dropped. no longer so')],
      [
        'a title left as what is owed',
        FILE.replace('# the lesson reminder sends twice', '# what is owed'),
      ],
      ['no head', '# a title only'],
    ] as const;
    for (const [label, text] of cases)
      when(`[t0] ${label}`, () => {
        then('it is refused', async () => {
          const error = await getError(() =>
            asPushFromCascadeFile({ text, path: 'CL001.md' }),
          );
          expect(error).toBeDefined();
        });
      });
  });
});
