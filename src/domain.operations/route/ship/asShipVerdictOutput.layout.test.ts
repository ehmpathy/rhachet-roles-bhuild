import { asShipVerdictOutput } from './asShipVerdictOutput';

describe('asShipVerdictOutput layout', () => {
  const out = asShipVerdictOutput({
    mechanism: 'dispatched?',
    verdict: {
      passed: false,
      reason: '2 problems with the cascades',
      lines: [
        '',
        '├─ CL001: task is null',
        '├─ CR002: no repo',
        '',
        '',
        'send each:',
        '',
      ],
    },
  }).split('\n');

  test('no two blank gutter lines sit side by side', () => {
    out.forEach((line, index) => {
      if (line.trim() === '│') expect(out[index + 1]?.trim()).not.toEqual('│');
    });
  });

  test('the last branch carries text', () => {
    expect(out[out.length - 1]).toEqual('   └─ send each:');
  });

  test('a blank at the end leaves no empty branch', () => {
    expect(out.join('\n')).not.toMatch(/└─\s*$/);
  });
});
