import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { given, then, useThen, when } from 'test-fns';

import {
  CLOCK_COLON_OF_HOOK,
  CLOCK_DASH_OF_HOOK,
  DURATION_PATTERN_OF_HOOK,
  getTimestampFound,
  TIMESTAMP_PATTERN_LINE_OF_HOOK,
  TIMESTAMP_PATTERN_OF_HOOK,
  ZONE_OF_HOOK,
} from './getTimestampFound';

/**
 * .what = the whole pattern the gate scans with, as bash itself composes it from the gate's lines
 * .why = a part-wise match could still miss a composition the gate does; bash's own expansion
 *        is the pattern the gate runs, so the whole is compared to the test copy
 */
const getHookPatternComposed = (input: { source: string }): string => {
  const lines = input.source
    .split('\n')
    .filter((line) =>
      ['CLOCK_COLON=', 'CLOCK_DASH=', 'ZONE=', 'TIMESTAMP_PATTERN='].some(
        (prefix) => line.startsWith(prefix),
      ),
    );
  const run = spawnSync('bash', [
    '-c',
    [...lines, 'printf "%s" "$TIMESTAMP_PATTERN"'].join('\n'),
  ]);
  return run.stdout.toString('utf-8');
};

/**
 * .what = the value the hook assigns to one shell var
 * .why = read the gate's own source, so a change to the gate turns this suite red
 */
const getHookVar = (input: { source: string; name: string }): string | null =>
  input.source
    .split('\n')
    .find((line) => line.startsWith(`${input.name}='`))
    ?.slice(input.name.length + 2, -1) ?? null;

describe('getTimestampFound', () => {
  given('[case1] the commit gate this repo runs', () => {
    when('[t0] its patterns are read', () => {
      const result = useThen('it reads', async () => {
        const source = fs.readFileSync(
          path.join(__dirname, '..', '..', '..', '.husky', 'check.timestamps.sh'),
          'utf-8',
        );
        return {
          composed: getHookPatternComposed({ source }),
          clockColon: getHookVar({ source, name: 'CLOCK_COLON' }),
          clockDash: getHookVar({ source, name: 'CLOCK_DASH' }),
          zone: getHookVar({ source, name: 'ZONE' }),
          duration: getHookVar({ source, name: 'DURATION_PATTERN' }),
          timestampLine:
            source
              .split('\n')
              .find((line) => line.startsWith('TIMESTAMP_PATTERN=')) ?? null,
        };
      });

      then('the test copy of each part equals the gate', () => {
        expect(result.clockColon).toEqual(CLOCK_COLON_OF_HOOK);
        expect(result.clockDash).toEqual(CLOCK_DASH_OF_HOOK);
        expect(result.zone).toEqual(ZONE_OF_HOOK);
        expect(result.duration).toEqual(DURATION_PATTERN_OF_HOOK);
      });

      then('the test composes the parts as the gate does', () => {
        expect(result.timestampLine).toEqual(TIMESTAMP_PATTERN_LINE_OF_HOOK);
      });

      then('the whole pattern, as bash composes it, equals the test copy', () => {
        expect(result.composed).toEqual(TIMESTAMP_PATTERN_OF_HOOK);
      });
    });
  });

  given('[case2] content the gate grades', () => {
    then('a time of day is found, on its own line', () => {
      expect(
        getTimestampFound({
          content: 'title: book a lesson\nheldAt: 2026-01-01T09:30:00Z',
        }),
      ).toEqual('heldAt: 2026-01-01T09:30:00Z');
    });

    then('a clock with no seconds is found, as the gate finds it', () => {
      expect(getTimestampFound({ content: 'lesson at 09:30 sharp' })).toEqual(
        'lesson at 09:30 sharp',
      );
    });

    then('a line:col ref passes, as the gate lets it', () => {
      expect(getTimestampFound({ content: 'see lessons.ts:12:34' })).toEqual(
        null,
      );
    });

    then('a bare datestamp passes', () => {
      expect(getTimestampFound({ content: 'pushed_at: 2026-01-01' })).toEqual(
        null,
      );
    });

    then('a duration passes, as the gate lets it', () => {
      expect(getTimestampFound({ content: 'window: PT12:30:00' })).toEqual(
        null,
      );
    });
  });
});
