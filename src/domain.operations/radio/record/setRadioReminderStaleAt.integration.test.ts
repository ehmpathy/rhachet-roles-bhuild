import * as fs from 'fs';
import { asIsoTimeStamp } from 'iso-time';
import * as path from 'path';
import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

import { setRadioReminderStaleAt } from './setRadioReminderStaleAt';

describe('setRadioReminderStaleAt', () => {
  given('[case1] a verdict that goes stale at an instant', () => {
    when('[t0] written', () => {
      const result = useBeforeAll(async () => {
        const dir = genTempDir({ slug: 'radio-stale-at' });
        const file = path.join(dir, 'stale');
        const kept = setRadioReminderStaleAt({
          path: file,
          staleAt: asIsoTimeStamp('2033-05-18T03:34:20Z'),
        });
        return { kept, text: fs.readFileSync(file, 'utf8') };
      });
      then('the file is the epoch second, one line, as bash reads it', () => {
        expect(result.kept).toEqual({ kept: true });
        expect(result.text).toEqual('2000000060\n');
      });
    });
  });

  given('[case2] a verdict no clock can change', () => {
    when('[t0] written', () => {
      const result = useBeforeAll(async () => {
        const dir = genTempDir({ slug: 'radio-stale-at' });
        const file = path.join(dir, 'stale');
        const kept = setRadioReminderStaleAt({ path: file, staleAt: null });
        return { kept, text: fs.readFileSync(file, 'utf8') };
      });
      then('the file is 0, which the bash front reads as never stale', () => {
        expect(result.kept).toEqual({ kept: true });
        expect(result.text).toEqual('0\n');
      });
    });
  });

  given('[case3] a path whose dir is a file', () => {
    when('[t0] written', () => {
      const result = useBeforeAll(async () => {
        const dir = genTempDir({ slug: 'radio-stale-at' });
        const notDir = path.join(dir, 'cache');
        fs.writeFileSync(notDir, 'not a dir\n');
        return setRadioReminderStaleAt({
          path: path.join(notDir, 'stale'),
          staleAt: null,
        });
      });
      then('it reports the system fault by its code, never throws', () => {
        expect(result).toEqual({ kept: false, fault: 'ENOTDIR' });
      });
    });
  });
});
