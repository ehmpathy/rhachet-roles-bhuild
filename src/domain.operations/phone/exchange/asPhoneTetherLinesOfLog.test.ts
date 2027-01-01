import { asPhoneTetherLinesOfLog } from './asPhoneTetherLinesOfLog';

const GROVE_A = 'grove-sandpine-v20260901';
const GROVE_B = 'grove-sandpine-v20261119';
const GROVE_C = 'grove-sandpine-v20261201';

const TEST_CASES = [
  {
    description:
      '[case1] each grove reads its last tether line of the current exchange',
    given: {
      logText: [
        '[100] exchange up (pid 100)',
        `[100] ${GROVE_A}: tether open; scan found no entries`,
        '[100] exchange down (pid 100)',
        '[200] exchange up (pid 200)',
        `[200] ${GROVE_B}: tether open; scan found no entries`,
        `[200] ${GROVE_B}: text 7f3e9a02 kept for notebook`,
        `[200] ${GROVE_C}: no answer (ssh to ${GROVE_C} timed out); redial in 2s; or wake it: rhx git.grove.wake ${GROVE_C}`,
        `[200] ${GROVE_C}: answered, but its reader did not start (the grove reader exited 2: spool on a network mount); fix it on ${GROVE_C}, and the redial in 4s takes it`,
        '',
      ].join('\n'),
      groves: [GROVE_A, GROVE_B, GROVE_C],
    },
    expect: [
      { grove: GROVE_A, line: null },
      { grove: GROVE_B, line: 'tether open; scan found no entries' },
      {
        grove: GROVE_C,
        line: `answered, but its reader did not start (the grove reader exited 2: spool on a network mount); fix it on ${GROVE_C}, and the redial in 4s takes it`,
      },
    ],
  },
  {
    description: '[case2] an empty log names no line for any grove',
    given: { logText: '', groves: [GROVE_A] },
    expect: [{ grove: GROVE_A, line: null }],
  },
  {
    description:
      '[case3] a grove whose name prefixes another is never read as that other',
    given: {
      logText: `[1] exchange up (pid 1)\n[1] ${GROVE_A}x: tether open; scan found no entries\n`,
      groves: [GROVE_A],
    },
    expect: [{ grove: GROVE_A, line: null }],
  },
];

describe('asPhoneTetherLinesOfLog', () => {
  TEST_CASES.forEach((thisCase) =>
    test(thisCase.description, () => {
      expect(asPhoneTetherLinesOfLog(thisCase.given)).toEqual(thisCase.expect);
    }),
  );
});
