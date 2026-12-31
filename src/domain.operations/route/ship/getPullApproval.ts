export interface PullReview {
  user: { login: string; type: string } | null;
  status: string;
  author_association: string;
  submitted_at: string | null;
}

const ASSOCIATIONS_COUNTED = ['OWNER', 'MEMBER', 'COLLABORATOR'];
const STATUSES_DECISIVE = ['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'];

/**
 * .what = whether the reviews of a pull contain an approval that counts
 * .why = the one rule of ehmpathy for a release: a robot, a bot, or an outsider never counts,
 *        and the latest decisive review of each counted login stands. a push drops naught
 * .note = reads the reviews, never `reviewDecision`
 * .note = `status` is the `state` field of the github review, renamed by the fetcher
 */
export const getPullApproval = (input: {
  reviews: PullReview[];
  robots: string[];
}): {
  approved: boolean;
  approvers: string[];
  changesBy: string[];
  counted: string[];
} => {
  const latest = new Set<string>();
  const byLogin: Record<string, PullReview> = {};
  for (const review of input.reviews) {
    const login = review.user?.login;
    if (!login) continue;
    if (review.user?.type === 'Bot' || login.includes('[bot]')) continue;
    if (input.robots.includes(login)) continue;
    if (!ASSOCIATIONS_COUNTED.includes(review.author_association)) continue;
    if (!STATUSES_DECISIVE.includes(review.status)) continue;
    const prior = byLogin[login];
    if (prior && (review.submitted_at ?? '') < (prior.submitted_at ?? ''))
      continue;
    byLogin[login] = review;
    latest.add(login);
  }
  const logins = [...latest];
  const approvers = logins.filter(
    (login) => byLogin[login]!.status === 'APPROVED',
  );
  const changesBy = logins.filter(
    (login) => byLogin[login]!.status === 'CHANGES_REQUESTED',
  );
  return {
    approved: approvers.length > 0 && changesBy.length === 0,
    approvers,
    changesBy,
    counted: logins,
  };
};
