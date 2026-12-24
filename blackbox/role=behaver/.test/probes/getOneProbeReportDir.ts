import { ConstraintError } from 'helpful-errors';

import { PROBE_REPORT_DIR_ENV_KEY } from './probeReportDirEnvKey';

/**
 * .what = the dir this probe writes its report into, read from the env
 * .why = a probe runs only under the tmp-leak clamp, which sets the key; a run with no key
 *        is a probe run alone, so its absence is a constraint and never a fallback dir
 */
export const getOneProbeReportDir = (): string => {
  const reportDir = process.env[PROBE_REPORT_DIR_ENV_KEY];
  if (reportDir) return reportDir;
  throw new ConstraintError(
    [
      'the probe has no dir to write its report into',
      `   ├─ env: ${PROBE_REPORT_DIR_ENV_KEY} is unset`,
      '   ├─ cause: a probe ran outside the tmp-leak clamp, which sets this env key',
      '   └─ fix: run the clamp, never the probe alone',
      '      └─ npx jest -c ./jest.acceptance.config.ts blackbox/role=behaver/skill.init.behavior.guards.tmp-leak.acceptance.test.ts',
    ].join('\n'),
  );
};
