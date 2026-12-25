import * as fs from 'fs';
import * as path from 'path';
import { given, then, useThen, when } from 'test-fns';

import {
  DURATION_PATTERN_OF_HOOK,
  getTimestampFound,
  TIMESTAMP_PATTERN_OF_HOOK,
} from './getTimestampFound';

/**
 * .what = the value the hook assigns to one shell var, with each `${VAR}` it names expanded
 * .why = read the gate's own source, so a change to the gate turns this suite red; the hook
 *        composes its timestamp pattern from clock parts inside a double-quoted string
 */
const getHookVar = (input: { source: string; name: string }): string | null => {
  const line = input.source
    .split('\n')
    .find(
      (each) =>
        each.startsWith(`${input.name}='`) || each.startsWith(`${input.name}="`),
    );
  if (!line) return null;
  const value = line.slice(input.name.length + 2, -1);
  if (line.startsWith(`${input.name}='`)) return value;
  return value.replace(
    /\$\{(\w+)\}/g,
    (_, name: string) => getHookVar({ source: input.source, name }) ?? '',
  );
};

describe('getTimestampFound', () => {
  given('[case1] the commit gate this repo runs', () => {
    when('[t0] its patterns are read', () => {
      const result = useThen('it reads', async () => {
        const source = fs.readFileSync(
          path.join(__dirname, '..', '..', '..', '.husky', 'check.timestamps.sh'),
          'utf-8',
        );
        return {
          timestamp: getHookVar({ source, name: 'TIMESTAMP_PATTERN' }),
          duration: getHookVar({ source, name: 'DURATION_PATTERN' }),
        };
      });

      then('the test copy of each pattern equals the gate', () => {
        expect(result.timestamp).toEqual(TIMESTAMP_PATTERN_OF_HOOK);
        expect(result.duration).toEqual(DURATION_PATTERN_OF_HOOK);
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

    then('a bare datestamp passes', () => {
      expect(getTimestampFound({ content: 'pushed_at: 2026-01-01' })).toEqual(
        null,
      );
    });

    then('a clock with no seconds is found, as the gate finds it', () => {
      expect(
        getTimestampFound({ content: 'lesson starts 09:30 at the pier' }),
      ).toEqual('lesson starts 09:30 at the pier');
    });

    then('a line:col ref passes, as the gate lets it', () => {
      expect(
        getTimestampFound({ content: 'see src/lesson.ts:12:34' }),
      ).toEqual(null);
    });

    then('a duration passes, as the gate lets it', () => {
      expect(getTimestampFound({ content: 'window: PT12:30:00' })).toEqual(
        null,
      );
    });
  });
});
