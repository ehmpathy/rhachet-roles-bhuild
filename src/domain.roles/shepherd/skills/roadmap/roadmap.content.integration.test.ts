import * as fs from 'fs';
import * as path from 'path';
import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

// the module is plain js, since the shell skill runs it with node and no build
// eslint-disable-next-line @typescript-eslint/no-require-imports
const roadmapContent = require(path.join(__dirname, 'roadmap.content.js'));

const APPENDIX = '.behavior/v2026_12_01.feat-lesson-reminders/appendix';

// .note = the pure parts are clamped in roadmap.content.test.ts; this suite reads files on this disk
describe('roadmap.content.js, on disk', () => {
  given('[case1] a route with several versions, and one stray name', () => {
    const scene = useBeforeAll(async () => {
      const dir = genTempDir({ slug: 'roadmap-content-case1' });
      fs.mkdirSync(path.join(dir, APPENDIX), { recursive: true });
      for (const name of [
        'roadmap.content.v2026.12.02.n009.json',
        'roadmap.content.v2026.12.03.n010.json',
        'roadmap.content.v2026.12.04.n003.json',
        'roadmap.content.v99.json',
      ])
        fs.writeFileSync(path.join(dir, APPENDIX, name), '{}');
      return { dir };
    });

    when('[t0] the newest is asked', () => {
      then('it is the one of the highest iteration, whatever its day', () => {
        const { newest, routes } = roadmapContent.getNewestContent({
          repoRoot: scene.dir,
        });
        expect(routes).toEqual(['v2026_12_01.feat-lesson-reminders']);
        expect(newest).toMatchObject({
          version: 'v2026.12.03.n010',
          iteration: 10,
        });
        expect(roadmapContent.asPageOfContent({ content: newest })).toEqual(
          path.join(scene.dir, APPENDIX, 'roadmap.v2026.12.03.n010.html'),
        );
      });
    });

    when('[t1] one iteration is asked', () => {
      then('it is found whatever its day, and null where there is none', () => {
        const getOne = (iteration: number) =>
          roadmapContent.getContentOfIteration({
            dir: path.join(scene.dir, APPENDIX),
            iteration,
          });
        expect(getOne(9)).toMatchObject({ version: 'v2026.12.02.n009' });
        expect(getOne(11)).toEqual(null);
      });
    });
  });
});
