import * as fs from 'fs';
import * as path from 'path';
import { given, then, when } from 'test-fns';

import { getOneProbeReportDir } from './getOneProbeReportDir';
import { setProbeReport } from './setProbeReport';

/**
 * .what = a probe suite that goes green after it makes the dirs
 * .why = run by the tmp-leak clamp under a child jest; never part of the acceptance run
 */
given('[probe] a green run that made the template and a scene', () => {
  when('[t0] the dirs are made', () => {
    then('the suite passes', () => {
      const reportDir = getOneProbeReportDir();
      setProbeReport({ name: 'green', reportDir });

      // the dir assertions live in the parent clamp; here, the report landed
      expect(fs.existsSync(path.join(reportDir, 'green.json'))).toBe(true);
    });
  });
});
