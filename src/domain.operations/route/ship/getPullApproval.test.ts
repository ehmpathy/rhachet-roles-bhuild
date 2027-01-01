import { given, then, when } from 'test-fns';

import { getPullApproval, type PullReview } from './getPullApproval';

const review = (
  input: Partial<PullReview> & { login: string },
): PullReview => ({
  user: { login: input.login, type: 'User' },
  status: 'APPROVED',
  author_association: 'COLLABORATOR',
  submitted_at: 'a1',
  ...input,
});

describe('getPullApproval', () => {
  given('[case1] reviews on a pull', () => {
    when('[t0] a collaborator approved', () => {
      then('it is approved', () => {
        const got = getPullApproval({
          reviews: [review({ login: 'bert' })],
          robots: [],
        });
        expect(got.approved).toEqual(true);
        expect(got.approvers).toEqual(['bert']);
      });
    });

    when('[t1] only a robot and a bot approved', () => {
      then('it is not approved', () => {
        const got = getPullApproval({
          reviews: [
            review({ login: 'seaturtle-bot' }),
            review({ login: 'ci[bot]' }),
          ],
          robots: ['seaturtle-bot'],
        });
        expect(got.approved).toEqual(false);
      });
    });

    when('[t2] an outsider approved', () => {
      then('it is not approved', () => {
        const got = getPullApproval({
          reviews: [review({ login: 'stranger', author_association: 'NONE' })],
          robots: [],
        });
        expect(got.approved).toEqual(false);
      });
    });

    when('[t3] the approval was later dismissed', () => {
      then('it is not approved: the latest decisive review stands', () => {
        const got = getPullApproval({
          reviews: [
            review({ login: 'bert', submitted_at: 'a1' }),
            review({ login: 'bert', status: 'DISMISSED', submitted_at: 'a2' }),
          ],
          robots: [],
        });
        expect(got.approved).toEqual(false);
      });
    });

    when('[t4] one approved and another requests changes', () => {
      then('it is not approved', () => {
        const got = getPullApproval({
          reviews: [
            review({ login: 'bert' }),
            review({ login: 'dana', status: 'CHANGES_REQUESTED' }),
          ],
          robots: [],
        });
        expect(got.approved).toEqual(false);
        expect(got.changesBy).toEqual(['dana']);
      });
    });
  });
});
