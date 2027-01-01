import { given, then, useBeforeAll, when } from 'test-fns';

import { asShipVerdictOutput } from './asShipVerdictOutput';

describe('asShipVerdictOutput layout', () => {
  given(
    '[case1] a refusal with blank lines at both ends and the middle',
    () => {
      const scene = useBeforeAll(async () => ({
        out: asShipVerdictOutput({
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
        }).split('\n'),
      }));

      when('[t0] it is laid out', () => {
        then('no two blank gutter lines sit side by side', () => {
          scene.out.forEach((line, index) => {
            if (line.trim() === '│')
              expect(scene.out[index + 1]?.trim()).not.toEqual('│');
          });
        });

        then('the last branch carries text', () => {
          expect(scene.out[scene.out.length - 1]).toEqual(
            '      └─ send each:',
          );
        });

        then(
          'the reason is the last branch of the verdict, with the rest under it',
          () => {
            expect(
              scene.out.filter((line) => line.startsWith('   └─')),
            ).toEqual(['   └─ reason: 2 problems with the cascades']);
            expect(scene.out).toContain('      ├─ CL001: task is null');
          },
        );

        then('a blank at the end leaves no empty branch', () => {
          expect(scene.out.join('\n')).not.toMatch(/└─\s*$/);
        });
      });
    },
  );
});
