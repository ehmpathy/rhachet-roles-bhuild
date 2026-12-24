import { given, then, when } from 'test-fns';

import { getOneProbeReportDir } from './getOneProbeReportDir';
import { setProbeReport } from './setProbeReport';

/**
 * .what = a probe suite that goes red after it makes the dirs
 * .why = run by the tmp-leak clamp under a child jest; never part of the acceptance run
 */
given('[probe] a red run that made the template and a scene', () => {
  when('[t0] the dirs are made', () => {
    then('the suite fails by an assertion', () => {
      setProbeReport({ name: 'red', reportDir: getOneProbeReportDir() });
      expect(true).toBe(false);
    });
  });
});
