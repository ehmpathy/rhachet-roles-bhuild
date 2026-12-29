import { asRadioDrainFaultLines } from './asRadioDrainFaultLines';

const TEST_CASES = [
  {
    description: 'an auth miss nests its checked spots under the fault line',
    given: {
      detail: [
        '✋ ConstraintError: --auth as-ehmpath found no ehmpath token',
        '',
        'checked',
        '├─ keyrack: not granted (status: absent)',
        '└─ ambient: git config user.email = bert@example.com, not an ehmpath email',
        '',
        'fix',
        '└─ send as yourself, on purpose: --auth as-human',
      ].join('\n'),
      reason: 'upstream:auth',
    },
    expect: {
      output: [
        [
          // the class header is cut from a child line (F25); the run's stderr opener still names it
          'fault: --auth as-ehmpath found no ehmpath token',
          '└─ checked',
          '   ├─ keyrack: not granted (status: absent)',
          '   └─ ambient: git config user.email = bert@example.com, not an ehmpath email',
        ].join('\n'),
      ],
    },
  },
  {
    description: 'an upstream fault keeps its one line',
    given: {
      detail:
        'GraphQL: Resource not accessible by integration (updateIssue)\nmore stderr',
      reason: 'upstream:access',
    },
    expect: {
      output: [
        'fault: GraphQL: Resource not accessible by integration (updateIssue)',
      ],
    },
  },
  {
    description:
      'a record that awaits its promise reads `awaits:`, never `fault:`',
    given: {
      detail: 'ehmpathy/rhachet is public; the text needs a promise',
      reason: 'public-repo:unpromised',
    },
    expect: {
      output: ['awaits: ehmpathy/rhachet is public; the text needs a promise'],
    },
  },
  {
    description: 'no detail yields no fault line',
    given: { detail: null, reason: 'upstream:fault' },
    expect: { output: [] },
  },
];

describe('asRadioDrainFaultLines', () => {
  TEST_CASES.map((thisCase) =>
    test(thisCase.description, () => {
      const output = asRadioDrainFaultLines(thisCase.given);
      expect(output).toEqual(thisCase.expect.output);

      // the lines as a human reads them, joined, for a vibecheck without execution
      expect(output.join('\n')).toMatchSnapshot();
    }),
  );
});
