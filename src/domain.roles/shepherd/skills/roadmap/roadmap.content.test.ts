import * as path from 'path';
import { given, then, when } from 'test-fns';

// the module is plain js, since the shell skill runs it with node and no build
// eslint-disable-next-line @typescript-eslint/no-require-imports
const roadmapContent = require(path.join(__dirname, 'roadmap.content.js'));

const APPENDIX = '.behavior/v2026_12_01.feat-lesson-reminders/appendix';

describe('roadmap.content.js', () => {
  given('[case1] a day and an iteration', () => {
    when('[t0] they are cast to a version', () => {
      then('the iteration is padded to three digits', () => {
        const asVersion = (iteration: number) =>
          roadmapContent.asContentVersion({ day: '2026-12-31', iteration });
        expect(asVersion(1)).toEqual('v2026.12.31.n001');
        expect(asVersion(40)).toEqual('v2026.12.31.n040');
        expect(asVersion(1000)).toEqual('v2026.12.31.n1000');
      });
    });
  });

  given('[case2] the version a content file declares', () => {
    const getFault = (input: { version: unknown; file: string }) =>
      roadmapContent.getContentVersionFault({
        version: input.version,
        file: `${APPENDIX}/${input.file}`,
      });

    when('[t0] it carries the iteration of its file', () => {
      then('there is no fault', () => {
        expect(
          getFault({
            version: 'v2026.12.31.n002',
            file: 'roadmap.content.v2.json',
          }),
        ).toEqual(null);
      });
    });

    when('[t1] its file has no iteration in its name', () => {
      then('there is none to disagree with, so no fault', () => {
        expect(
          getFault({ version: 'v2026.12.31.n002', file: 'roadmap.json' }),
        ).toEqual(null);
      });
    });

    when('[t2] it names another iteration than its file', () => {
      then('the fix is its own day, with the iteration of the file', () => {
        expect(
          getFault({
            version: 'v2026.12.31.n001',
            file: 'roadmap.content.v2.json',
          }),
        ).toEqual({
          msg: 'content.meta.version v2026.12.31.n001 names iteration 1, but its file is roadmap.content.v2.json',
          fix: 'set it to v2026.12.31.n002',
        });
      });
    });

    when('[t3] it has another shape', () => {
      then('each is refused, and the fix shows the shape', () => {
        for (const version of [
          'v8',
          'lessons v8',
          'v2026-12-31.n008',
          'v2026.12.31.n8',
          'v2026.13.31.n008',
          null,
        ])
          expect(
            getFault({ version, file: 'roadmap.content.v8.json' }),
          ).toEqual({
            msg: `content.meta.version ${version} is no v<year>.<month>.<day>.n<iteration>`,
            fix: 'write the day this content was written, then its iteration, e.g. v2026.12.01.n008',
          });
      });
    });
  });
});
