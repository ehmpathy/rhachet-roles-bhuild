import { asHooksOfDispatchManifest } from './asHooksOfDispatchManifest';

const TEST_CASES = [
  {
    description: 'reads one hook from its header line',
    given: {
      manifest:
        '# Stop · * · 10s · repo=bhuild/role=pioneer · rhx pioneer.peer.check\nStop\x1f*\x1f10\x1frhx pioneer.peer.check',
    },
    expect: {
      output: [
        {
          event: 'Stop',
          matcher: '*',
          author: 'repo=bhuild/role=pioneer',
          command: 'rhx pioneer.peer.check',
        },
      ],
    },
  },
  {
    description: 'keeps a command that itself holds the cell separator',
    given: {
      manifest: '# PreToolUse · Bash · 5s · repo=a/role=b · echo a · b',
    },
    expect: {
      output: [
        {
          event: 'PreToolUse',
          matcher: 'Bash',
          author: 'repo=a/role=b',
          command: 'echo a · b',
        },
      ],
    },
  },
  {
    description: 'drops the title line, which holds no cells',
    given: {
      manifest:
        '# rhachet hooks.dispatch manifest v1 — written by `rhx init --hooks`; fields split by \\x1f',
    },
    expect: { output: [] },
  },
  {
    description: 'drops a header with too few cells to name a command',
    given: { manifest: '# Stop · * · 10s · repo=a/role=b' },
    expect: { output: [] },
  },
  {
    description: 'reads an empty manifest as no hooks',
    given: { manifest: '' },
    expect: { output: [] },
  },
];

describe('asHooksOfDispatchManifest', () => {
  TEST_CASES.map((thisCase) =>
    test(thisCase.description, () => {
      expect(asHooksOfDispatchManifest(thisCase.given)).toEqual(
        thisCase.expect.output,
      );
    }),
  );
});
