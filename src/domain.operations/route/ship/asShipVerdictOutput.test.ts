import { given, then, when } from 'test-fns';

import {
  asShipVerdictOutput,
  asWrappedLines,
  LINE_WIDTH_MAX,
} from './asShipVerdictOutput';

describe('asShipVerdictOutput', () => {
  given('[case1] a pass with no lines', () => {
    when('[t0] it is rendered', () => {
      const output = asShipVerdictOutput({
        mechanism: 'fellable?',
        verdict: { passed: true, reason: 'the tree is committed', lines: [] },
      });

      then('it opens all square and closes the tree at the reason', () => {
        expect(output.split('\n')[0]).toEqual('🦫 all square');
        expect(output.split('\n').at(-1)).toEqual(
          '   └─ reason: the tree is committed',
        );
      });
    });
  });

  given('[case2] a refusal with a command', () => {
    when('[t0] it is rendered', () => {
      const output = asShipVerdictOutput({
        mechanism: 'flagged?',
        verdict: {
          passed: false,
          reason: 'the pull does not name: F012',
          lines: ['', 'rhx git.pull.description.set --which 891'],
        },
      });

      then(
        'passed is read before reason, and reason before any pasted text',
        () => {
          expect(output.indexOf('passed: false')).toBeLessThan(
            output.indexOf('reason:'),
          );
          expect(output.indexOf('reason:')).toBeLessThan(
            output.indexOf('rhx git.pull'),
          );
        },
      );

      then('the command sits alone on its line, behind the gutter', () => {
        expect(output).toContain(
          '   │  rhx git.pull.description.set --which 891',
        );
      });
    });
  });
});

describe('asWrappedLines', () => {
  given('[case1] a sentence longer than a terminal', () => {
    const text = Array.from({ length: 40 }, () => 'surfboard').join(' ');

    when('[t0] it is wrapped', () => {
      const lines = asWrappedLines({ text, indent: '   ' });

      then('no line overflows the width', () => {
        for (const line of lines)
          expect(line.length).toBeLessThanOrEqual(LINE_WIDTH_MAX);
      });

      then('every word survives the wrap', () => {
        expect(lines.join(' ').split(/\s+/).filter(Boolean)).toHaveLength(40);
      });
    });
  });

  given('[case2] a single word longer than the width', () => {
    when('[t0] it is wrapped', () => {
      const word = 'x'.repeat(LINE_WIDTH_MAX + 20);
      const lines = asWrappedLines({ text: word, indent: '' });

      then('it is kept whole, alone on its line', () => {
        expect(lines).toEqual([word]);
      });
    });
  });
});
