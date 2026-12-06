import { getError, given, then, useThen, when } from 'test-fns';

import { getAllPhoneSlackLookupPages } from './getAllPhoneSlackLookupPages';

type Answer =
  | { page: { items: string[]; nextCursor: string | null } }
  | { fail: string };

describe('getAllPhoneSlackLookupPages', () => {
  given('[case1] two pages, the first with a cursor', () => {
    when('[t0] the pages are walked', () => {
      const result = useThen('it reads each page', async () => {
        const cursors: (string | null)[] = [];
        const answers: Answer[] = [
          { page: { items: ['bert', 'mina'], nextCursor: 'dXNlcjpVMDYx' } },
          { page: { items: ['reef'], nextCursor: null } },
        ];
        const walked = await getAllPhoneSlackLookupPages<string, string>({
          getPage: async ({ cursor }) => {
            cursors.push(cursor);
            return answers[cursors.length - 1]!;
          },
        });
        return { walked, cursors };
      });

      then('it returns the items of both pages in order', () => {
        expect(result.walked).toEqual({ items: ['bert', 'mina', 'reef'] });
      });

      then('the second call carries the cursor of the first', () => {
        expect(result.cursors).toEqual([null, 'dXNlcjpVMDYx']);
      });
    });
  });

  given('[case2] a second page that the app refuses', () => {
    when('[t0] the pages are walked', () => {
      const result = useThen('it ends on the fail', async () => {
        const answers: Answer[] = [
          { page: { items: ['bert'], nextCursor: 'next' } },
          { fail: 'ratelimited' },
        ];
        const cursors: (string | null)[] = [];
        return getAllPhoneSlackLookupPages<string, string>({
          getPage: async ({ cursor }) => {
            cursors.push(cursor);
            return answers[cursors.length - 1]!;
          },
        });
      });

      then('it returns the fail as is', () => {
        expect(result).toEqual({ fail: 'ratelimited' });
      });
    });
  });

  given('[case3] a cursor that never ends', () => {
    when('[t0] the pages are walked', () => {
      const result = useThen('it stops at the cap', async () => ({
        error: await getError(
          getAllPhoneSlackLookupPages<string, string>({
            getPage: async () => ({
              page: { items: ['a'], nextCursor: 'again' },
            }),
          }),
        ),
      }));

      then('it fails loud', () => {
        expect(result.error.message).toContain('the cursor does not end');
      });
    });
  });
});
