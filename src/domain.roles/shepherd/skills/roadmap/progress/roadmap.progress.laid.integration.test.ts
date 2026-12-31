import * as fs from 'fs';
import * as path from 'path';
import { given, then, useBeforeAll, when } from 'test-fns';

/**
 * .what = the seam between the two copies of the roadmap schedule: the page and the progress check
 *         each lay the roadmap, and a change to one must move the other
 * .why  = the live day the sponsor reads on the page and the live day the shepherd chases against
 *         come from two copies of one rule; this test lays the same roadmap through both and compares
 */
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { getRoadmapLaid } = require('./roadmap.progress.get.js');

const TEMPLATE = path.join(__dirname, '../roadmap.template.html');

// the page's own layout block, cut from the template: it needs only META, DAY0, and TASKS
const getPageLaid = (input: {
  meta: { day0: string };
  tasks: unknown[];
}): Record<string, Record<string, number>> => {
  const text = fs.readFileSync(TEMPLATE, 'utf8');
  const from = text.indexOf('const laid = {};');
  const until = text.indexOf('// the critical path, derived');
  if (from < 0 || until < from)
    throw new Error(
      'the layout block of the page is not where the seam test reads it: update the markers',
    );
  const [y, m, d] = input.meta.day0
    .split('-')
    .reduce<number[]>((acc, s) => [...acc, Number(s)], []);
  const body = `${text.slice(from, until)}\nreturn laid;`;
  // eslint-disable-next-line no-new-func
  return new Function('META', 'DAY0', 'TASKS', body)(
    input.meta,
    new Date(Date.UTC(y!, m! - 1, d!)),
    input.tasks,
  );
};

describe('the roadmap schedule, laid by the page and by the check', () => {
  given(
    '[case1] a sandpine roadmap with a build wait, a prove wait, a task with no code, and a task added in delivery',
    () => {
      const roadmap = {
        meta: { day0: '2026-12-02' },
        tasks: [
          { slug: 'M1.0.1B', size: [2, 1], waits: [], calls: [] },
          {
            slug: 'M1.0.2F',
            size: [1, 1],
            waits: [['M1.0.1B', 'build', 'the rental api', 'it returns']],
            calls: [],
          },
          {
            slug: 'M1.1.1B',
            size: [3, 2],
            waits: [['M1.0.1B', 'prove', 'the rental api', 'it is live']],
            calls: [],
          },
          {
            slug: 'M1.1.2B',
            size: [0, 1],
            waits: [['M1.1.1B', 'prove', 'the forecast feed', 'it is live']],
            calls: [],
          },
          {
            slug: 'M1.2.1F',
            size: [2, 1],
            addedAt: '2026-12-07',
            waits: [['M1.0.2F', 'build', 'the screen', 'it renders']],
            calls: [],
          },
        ],
      };
      const scene = useBeforeAll(async () => ({
        page: getPageLaid(roadmap),
        check: getRoadmapLaid({
          tasks: roadmap.tasks,
          day0: roadmap.meta.day0,
        }),
      }));

      when('[t0] each lays the same roadmap', () => {
        then(
          'every task starts, ends its code, and ends on the same day',
          () => {
            for (const task of roadmap.tasks) {
              for (const key of ['start', 'codeEnd', 'relStart', 'end']) {
                expect([task.slug, key, scene.check[task.slug][key]]).toEqual([
                  task.slug,
                  key,
                  scene.page[task.slug]![key],
                ]);
              }
            }
          },
        );

        then(
          'the task added in delivery starts no earlier than its add day',
          () => {
            expect(scene.check['M1.2.1F'].start).toBeGreaterThanOrEqual(5);
          },
        );
      });
    },
  );
});
