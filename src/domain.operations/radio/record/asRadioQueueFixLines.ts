import type { RadioTaskRecord } from '@src/domain.objects/RadioTaskRecord';

import { asRadioVouchCommand } from '../promise/asRadioVouchCommand';
import { isRadioPromiseHoldReason } from '../promise/isRadioPromiseHoldReason';
import { isRadioUpstreamReasonCuredByAuth } from './isRadioUpstreamReasonCuredByAuth';

/**
 * .what = the next moves for a record the promise gate holds
 * .why = its text may not go public unchecked: the fix reads the full text at its record file
 *        (`get` shows the title only), offers a scrub, then the vouch, then the drop
 *
 * .note = the vouch is for this one record; the next drain, or the next push, then sends it
 */
const asRadioPromiseFixLines = (input: {
  key: string;
  recordPath: string;
  drop: string;
}): string[] => [
  `check its title and body at ${input.recordPath}: anyone can tune in, so keep what's private off the air (e.g., secret sauce, domain distillates, or whatever else only our own should know)`,
  `scrub the body if need be: rhx radio.task.queue set --uuid ${input.key} --description @stdin`,
  `once checked, vouch for it: ${asRadioVouchCommand({ key: input.key })}`,
  input.drop,
];

/**
 * .what = is this fault the test-env guard's refusal of as-human
 * .why = there the gh login is not the cause, so "check the gh login" would mislead
 */
const isRadioTestEnvGuardFault = (input: { detail: string }): boolean =>
  /as-human is forbidden in test environment/.test(input.detail);

/**
 * .what = the next moves for one set-aside record, as copy-paste commands
 * .why = a record set aside must name how to land it (amend its auth) or let it go
 *        (drop it, with a why), so no human has to move a file by hand (#599)
 *
 * .note = a gate-held or wall-held record names no fix here: the lift or the wait is its fix
 * .note = an amend lands one record, chosen per record; no fix line sends the whole queue under
 *         one auth, since a record can arrive by a merge and the human chooses each github write
 *         (F3). `drain --auth` stays in --help, for a human who means it
 * .note = detail is the fault text the record was set aside on, when known (null: none)
 * .note = authOverride is the `drain --auth` the record was just sent under (null: none);
 *         the auth tried decides the fix, so an override under the gh login never suggests it again
 */
export const asRadioQueueFixLines = (input: {
  record: RadioTaskRecord;
  recordPath: string;
  authOverride: string | null;
  detail: string | null;
}): string[] => {
  const { key, reason } = input.record;
  const auth = input.authOverride ?? input.record.auth;
  const drop = `or drop it: rhx radio.task.queue del --uuid ${key} --why "<why>"`;

  // held for its promise: read the text first, scrub it if need be, then vouch
  if (isRadioPromiseHoldReason(reason))
    return asRadioPromiseFixLines({ key, recordPath: input.recordPath, drop });

  // as-human refused by the test-env guard: the gh login is fine, so name the guard and a robot auth
  if (input.detail && isRadioTestEnvGuardFault({ detail: input.detail }))
    return [
      `the test-env guard refuses as-human; amend it to a robot auth: rhx radio.task.queue set --uuid ${key} --auth 'as-robot:env(GH_TOKEN)'`,
      drop,
    ];

  // already under the gh login: an as-ambient amend would loop; the gh login itself is the fix
  const isCuredByAuth = isRadioUpstreamReasonCuredByAuth({ reason });
  const isUnderGhLogin = auth === 'as-human' || auth === 'as-ambient';
  if (isCuredByAuth && isUnderGhLogin)
    return [
      `check the gh login on this host: gh auth status (else: gh auth login), then: rhx radio.task.queue drain`,
      drop,
    ];
  // no auth: the default ran as this box's own identity, which may be as-human already; so
  // name the robot as the amend, and the gh login as the check, never as-human again
  if (isCuredByAuth && auth === null)
    return [
      `amend it to the robot: rhx radio.task.queue set --uuid ${key} --auth as-ehmpath-via-keyrack`,
      `or, to send as yourself, check the gh login on this host: gh auth status (else: gh auth login), then: rhx radio.task.queue drain`,
      drop,
    ];
  // as-ambient, never as-human: as-human refuses on a box whose git email is ehmpath
  if (isCuredByAuth)
    return [
      `amend it: rhx radio.task.queue set --uuid ${key} --auth as-ambient (needs a gh login on this host)`,
      drop,
    ];
  // an unknown fault: its text is never kept on disk (F10), so a read with no detail names
  // the drain that prints it again
  if (reason === 'upstream:fault' && input.detail === null)
    return [
      'retry it and print its fault: rhx radio.task.queue drain (this sends every held record whose gate is open)',
      drop,
    ];
  if (reason === 'upstream:fault') return [drop];
  return [];
};
