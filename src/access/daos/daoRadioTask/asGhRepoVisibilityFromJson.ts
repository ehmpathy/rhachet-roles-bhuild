import { MalfunctionError } from 'helpful-errors';
import { z } from 'zod';

import type { RadioRepoVisibility } from '../../../domain.objects/RadioRepoVisibility';

const schemaOfAnswer = z.object({
  visibility: z.enum(['PUBLIC', 'PRIVATE', 'INTERNAL']),
});

const VISIBILITY_BY_GH_VALUE: Record<
  z.infer<typeof schemaOfAnswer>['visibility'],
  RadioRepoVisibility
> = { PUBLIC: 'public', PRIVATE: 'private', INTERNAL: 'internal' };

/**
 * .what = the visibility gh reported, read from `gh repo view --json visibility` stdout
 * .why = only an exact PRIVATE or INTERNAL may let unvouched text through, so any answer outside
 *        gh's own enum throws, and naught is sent
 *
 * .note = an off-shape answer means gh changed its contract, a defect no caller can fix: it throws
 *         a MalfunctionError, which the send's fault allowlist never holds as a record's fault
 */
export const asGhRepoVisibilityFromJson = (input: {
  stdout: string;
}): RadioRepoVisibility => {
  try {
    const answer = schemaOfAnswer.parse(JSON.parse(input.stdout));
    return VISIBILITY_BY_GH_VALUE[answer.visibility];
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new MalfunctionError(
      'gh answered a repo visibility outside PUBLIC, PRIVATE, or INTERNAL',
      { stdout: input.stdout, cause: error },
    );
  }
};
