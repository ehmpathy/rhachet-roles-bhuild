import * as fs from 'fs';
import * as path from 'path';
import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

/**
 * .what = the seam between the words roadmap.progress.set posts for a route, and the page that reads them
 * .why  = the page tells a fact of the branch from a read that failed by those words alone; a reword of
 *         one side would draw a merged branch as a route no one could read
 */
// eslint-disable-next-line @typescript-eslint/no-var-requires
const progressSet = require('./roadmap.progress.set.js');

const TEMPLATE = path.join(__dirname, '../roadmap.template.html');
const REPO = 'sandpine/svc-lessons';
const BRANCH = 'beav/feat-lesson-reminders';

type RoutePosted = {
  stone: string | null;
  status: string;
  passed: number;
  total: number;
  source: string;
};

// the page's own words for a route, cut from the template
const getPageWords = (route: RoutePosted): string => {
  const text = fs.readFileSync(TEMPLATE, 'utf8');
  const from = text.indexOf('const asStoneText = (route) => {');
  const until = text.indexOf("// the line a task's route shows");
  if (from < 0 || until < from)
    throw new Error(
      'the stone words of the page are not where the seam test reads them: update the markers',
    );
  // eslint-disable-next-line no-new-func
  return new Function(
    'route',
    `${text.slice(from, until)}\nreturn asStoneText(route);`,
  )(route);
};

describe('the words of a route, posted by the read and drawn by the page', () => {
  given('[case1] a crew with no local clone here', () => {
    const scene = useBeforeAll(async () => ({
      clones: genTempDir({ slug: 'progress-page-noclones' }),
    }));

    // each is the read's own answer, taken before any network call
    const getUnfound = (input: {
      heads: Record<string, string> | null;
      pullStatus: string;
    }): RoutePosted => {
      const read = progressSet.getTreeRouteStatus({
        clones: scene.clones,
        repo: REPO,
        branch: BRANCH,
        heads: input.heads,
        headsFault: null,
        prior: null,
        pullStatus: input.pullStatus,
      });
      return {
        stone: null,
        status: read.why,
        passed: 0,
        total: 0,
        source: read.source,
      };
    };

    when('[t0] its branch is absent from origin', () => {
      then('one never pushed reads as such', () => {
        expect(
          getPageWords(getUnfound({ heads: {}, pullStatus: 'no pull yet' })),
        ).toEqual('its branch is not yet pushed to origin');
      });

      then('one whose pull merged reads as deleted on merge', () => {
        expect(
          getPageWords(getUnfound({ heads: {}, pullStatus: 'merged' })),
        ).toEqual('its branch is deleted on merge');
      });

      then('one whose pull closed reads as deleted on close', () => {
        expect(
          getPageWords(getUnfound({ heads: {}, pullStatus: 'closed' })),
        ).toEqual('its branch is deleted on close');
      });
    });

    when('[t1] origin itself went unread', () => {
      then('it reads as unread, since no fact is known', () => {
        expect(
          getPageWords(getUnfound({ heads: null, pullStatus: 'merged' })),
        ).toEqual('route unread (none)');
      });
    });
  });

  given('[case2] a tree whose files were read', () => {
    const ROUTE = '.behavior/v2026_12_01.feat-lesson-reminders';
    const asRead = (input: {
      files: string[];
      passage: string;
    }): RoutePosted => {
      const read = progressSet.asRouteStatus({
        files: input.files,
        readFile: () => input.passage,
        branch: BRANCH,
      });
      return {
        stone: read.stone || null,
        status: read.found ? read.status : read.why,
        passed: read.passed || 0,
        total: read.total || 0,
        source: 'local',
      };
    };

    when('[t0] each status the read can post is drawn', () => {
      const TEST_CASES = [
        {
          of: 'no route bound to the branch',
          files: [],
          passage: '',
          words: 'no route is bound to its branch yet',
        },
        {
          of: 'a route with no stone yet',
          files: [`${ROUTE}/0.wish.md`],
          passage: '',
          words: 'no stone in its route yet (local)',
        },
        {
          of: 'a route at its first stone',
          files: [`${ROUTE}/1.vision.stone`, `${ROUTE}/4.1.roadmap.stone`],
          passage: '',
          words: 'stone 1 of 2, vision: not begun (local)',
        },
        {
          of: 'a route whose every stone passed',
          files: [`${ROUTE}/1.vision.stone`, `${ROUTE}/.route/passage.jsonl`],
          passage: '{"stone":"1.vision","status":"passed"}\n',
          words: 'route done, 1 of 1 stones (local)',
        },
      ];
      TEST_CASES.forEach((testCase) =>
        then(`${testCase.of} reads as such`, () => {
          expect(getPageWords(asRead(testCase))).toEqual(testCase.words);
        }),
      );
    });
  });
});
