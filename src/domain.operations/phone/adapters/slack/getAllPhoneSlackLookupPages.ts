import { MalfunctionError } from 'helpful-errors';

/**
 * .what = the most pages one lookup walks
 * .why = a cursor that never ends must not stall the seat; 100 pages of 200 is 20 000 lines, far
 *        past any workspace a human adds contacts in
 */
const PAGES_MAX = 100;

/**
 * .what = every item of a paged list, walked by its cursor until the cursor is null
 * .why = an app hands a roster in pages; a lookup that reads one page would miss most of a large
 *        workspace. the first fail ends the walk and is returned as is, so the adapter casts it
 *        to its own fix
 *
 * .note = a page is `{ page }`, or `{ fail }` for an answer that is no page; this op knows no app
 */
export const getAllPhoneSlackLookupPages = async <TItem, TFail>(input: {
  getPage: (input: {
    cursor: string | null;
  }) => Promise<
    { page: { items: TItem[]; nextCursor: string | null } } | { fail: TFail }
  >;
}): Promise<{ items: TItem[] } | { fail: TFail }> => {
  const walk = async (at: {
    cursor: string | null;
    pages: number;
    items: TItem[];
  }): Promise<{ items: TItem[] } | { fail: TFail }> => {
    if (at.pages >= PAGES_MAX)
      throw new MalfunctionError(
        `the app handed more than ${PAGES_MAX} pages; the cursor does not end`,
        { pages: at.pages },
      );
    const answer = await input.getPage({ cursor: at.cursor });
    if ('fail' in answer) return answer;
    const items = [...at.items, ...answer.page.items];
    if (answer.page.nextCursor === null) return { items };
    return walk({
      cursor: answer.page.nextCursor,
      pages: at.pages + 1,
      items,
    });
  };
  return walk({ cursor: null, pages: 0, items: [] });
};
