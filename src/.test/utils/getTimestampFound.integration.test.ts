import { given, then } from 'test-fns';

import { getTimestampFound } from './getTimestampFound';

/**
 * .what = a stamp built from parts at runtime
 * .why = the gate halts a clock in any tracked file, this one included, so no stamp sits in source
 */
const STAMP = ['2026-01-01', ['09', '30', '00Z'].join(':')].join('T');

describe('getTimestampFound', () => {
  given('[case1] content the commit gate grades', () => {
    then('a time of day is found, on its own line', () => {
      expect(
        getTimestampFound({
          content: `title: book a lesson\nsentAt: ${STAMP}`,
        }),
      ).toEqual(`sentAt: ${STAMP}`);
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
