import { getOneGhRepoVisibility } from '@src/access/daos/daoRadioTask/getOneGhRepoVisibility';
import type { ContextGithubAuth } from '@src/domain.objects/RadioContext';
import type { RadioRepoVisibility } from '@src/domain.objects/RadioRepoVisibility';
import type { RadioTaskRecord } from '@src/domain.objects/RadioTaskRecord';

import { asRadioUpstreamFault } from './asRadioUpstreamFault';
import { asRadioUpstreamFaultText } from './asRadioUpstreamFaultText';

/**
 * .what = the visibility of a record's repo; or name the fault that stopped the read
 * .why = the read runs under the record's own auth, on the wire its request would use, so a read
 *        that faults is the fault that request would meet; it is settled the same way
 *
 * .note = asRadioUpstreamFault sorts a fault from a defect, as it does for the request
 *         (setRadioTaskUpstreamFromRecord); a defect rethrows, and fails loud
 */
export const getOneRadioRepoVisibilityRead = async (
  input: { record: RadioTaskRecord },
  context: ContextGithubAuth,
): Promise<
  { visibility: RadioRepoVisibility } | { fault: Error; faultText: string }
> => {
  try {
    return {
      visibility: await getOneGhRepoVisibility(
        { repo: input.record.repo },
        context,
      ),
    };
  } catch (error) {
    // a gh fault is an outcome; all else is a defect, and fails loud
    const fault = asRadioUpstreamFault({ error });
    if (!fault) throw error;
    return { fault, faultText: asRadioUpstreamFaultText({ error }) };
  }
};
