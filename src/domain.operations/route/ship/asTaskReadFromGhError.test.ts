import { given, then, when } from 'test-fns';

import { asPullBodyWithCalls, asTaskReadFromGhError } from './getShipVerdict';

const CASES_ABSENT = [
  'GraphQL: Could not resolve to an issue or pull request with the number of 999999. (repository.issue)',
  "GraphQL: Could not resolve to a Repository with the name 'sandpine/svc-nope'. (repository)",
  'HTTP 404: Not Found (https://api.github.com/repos/sandpine/svc-lessons/issues/9)',
];

const CASES_FAULT = [
  'network down: api.github.com',
  'HTTP 502: Bad Gateway',
  'HTTP 401: Bad credentials',
  '',
];

describe('asTaskReadFromGhError', () => {
  CASES_ABSENT.forEach((err, index) =>
    given(
      `[case${index + 1}] a real not-found text: ${err.slice(0, 40)}`,
      () => {
        when('[t0] it is read', () => {
          then('it reads as absent', () => {
            expect(asTaskReadFromGhError({ err })).toEqual('absent');
          });
        });
      },
    ),
  );

  CASES_FAULT.forEach((err, index) =>
    given(
      `[case${CASES_ABSENT.length + index + 1}] any other text: ${err || '(empty)'}`,
      () => {
        when('[t0] it is read', () => {
          then('it reads as a fault', () => {
            expect(asTaskReadFromGhError({ err })).toEqual('fault');
          });
        });
      },
    ),
  );
});

describe('asPullBodyWithCalls', () => {
  given('[case1] a body with a calls section and a footnote', () => {
    const body = [
      '## solution',
      '',
      'the shipgate refuses what is unsent.',
      '',
      '## calls to check',
      '',
      '- [F012] named by the driver, with prose',
      '',
      '## pushback footnote',
      '',
      'tell us if it is wrong.',
    ].join('\n');

    when('[t0] a new call joins', () => {
      then(
        'the call named stays, the new one joins, the footnote stays last',
        () => {
          const out = asPullBodyWithCalls({
            body,
            entries: ['- [F014] a new call'],
            links: [
              '[F014]: https://github.com/sandpine/svc-lessons/blob/abc/f.md',
            ],
          });
          expect(out).toContain('- [F012] named by the driver, with prose');
          expect(out).toContain('- [F014] a new call');
          expect(out.indexOf('## calls to check')).toBeLessThan(
            out.indexOf('## pushback footnote'),
          );
          expect(out.trimEnd().endsWith('tell us if it is wrong.')).toEqual(
            true,
          );
          expect(out.match(/## calls to check/g)).toHaveLength(1);
        },
      );
    });
  });

  given('[case2] a body with CRLF line ends', () => {
    const body = [
      '## solution',
      '',
      'it works.',
      '',
      '## calls to check',
      '',
      '- [F012] named by the driver',
      '',
      '## pushback footnote',
      '',
      'tell us.',
    ].join('\r\n');

    when('[t0] a new call joins', () => {
      then('it keeps one section, and the call it named', () => {
        const out = asPullBodyWithCalls({
          body,
          entries: ['- [F014] a new call'],
          links: [],
        });
        expect(out.match(/## calls to check/g)).toHaveLength(1);
        expect(out).toContain('- [F012] named by the driver');
        expect(out).toContain('- [F014] a new call');
      });
    });
  });

  given('[case3] a body with no calls section', () => {
    when('[t0] a call joins', () => {
      then('the body gets a section, at the end', () => {
        const out = asPullBodyWithCalls({
          body: '## solution\n\nit works.',
          entries: ['- [F001] a call'],
          links: [],
        });
        expect(out.trimEnd().endsWith('- [F001] a call')).toEqual(true);
      });
    });
  });
});
