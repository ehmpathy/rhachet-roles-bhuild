import { spawnSync } from 'child_process';
import { join } from 'path';
import { given, then, useThen, when } from 'test-fns';

/**
 * .what = a tree quiet past the idle span drops, and one quiet for less does not, on a grove in any timezone
 * .why = the daemon reads its clock as `toMillisecondsSinceEpoch(now())`; a stamp cast that formats
 *        local time with a literal `Z` skews that clock by the grove offset. on a grove east or west of
 *        utc, a tree would then drop hours early or never drop, and the daemon would never sleep
 * .note = the jest config pins TZ=UTC for its own process, where the skew is zero; so each case
 *         runs the idle decision in a child process under the grove timezone it names; the busy mark
 *         is read from the true clock, so a skewed daemon clock can not cancel out of the span
 */
const TIMEZONES = ['UTC', 'America/Chicago', 'Asia/Tokyo'];
const MODULE_PATH = join(__dirname, 'isPhoneTreeQuietPastIdle.ts');
const TSX_BIN = join(process.cwd(), 'node_modules', '.bin', 'tsx');
const IDLE_MS = 30 * 60 * 1000;

/**
 * .what = decides, in a child under one timezone, for a tree quiet since `quietMsAgo` ago
 */
const getDropUnderTimezone = (input: {
  timezone: string;
  quietMsAgo: number;
}): { isDropped: boolean; stderr: string } => {
  const program = [
    `const { toMillisecondsSinceEpoch, now } = require('iso-time');`,
    `const { isPhoneTreeQuietPastIdle } = require(${JSON.stringify(MODULE_PATH)});`,
    `const nowMs = toMillisecondsSinceEpoch(now());`,
    `const isDropped = isPhoneTreeQuietPastIdle({`,
    `  isQuiet: true,`,
    `  busyAtMs: Date.now() - ${input.quietMsAgo},`,
    `  nowMs,`,
    `  idleExit: { minutes: 30 },`,
    `});`,
    `process.stdout.write(String(isDropped));`,
  ].join('\n');
  const result = spawnSync(TSX_BIN, ['-e', program], {
    env: { ...process.env, TZ: input.timezone },
  });
  return {
    isDropped: result.stdout.toString() === 'true',
    stderr: result.stderr.toString(),
  };
};

describe('isPhoneTreeQuietPastIdle', () => {
  TIMEZONES.forEach((timezone) =>
    given(`[case] a grove in ${timezone}`, () => {
      when('[t0] a tree has been quiet for just past the idle span', () => {
        const result = useThen('the child decides', async () =>
          getDropUnderTimezone({ timezone, quietMsAgo: IDLE_MS + 1_000 }),
        );

        then('the tree drops', () => {
          expect(result.stderr).toEqual('');
          expect(result.isDropped).toEqual(true);
        });
      });

      when('[t1] a tree has been quiet for just under the idle span', () => {
        const result = useThen('the child decides', async () =>
          getDropUnderTimezone({ timezone, quietMsAgo: IDLE_MS - 5_000 }),
        );

        then('the tree stays', () => {
          expect(result.stderr).toEqual('');
          expect(result.isDropped).toEqual(false);
        });
      });
    }),
  );
});
