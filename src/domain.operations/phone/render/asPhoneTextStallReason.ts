import type { PhoneStallCause } from '@src/domain.objects/phone/PhoneStallCause';
import { PHONE_TEXT_STALL_BOUND } from '@src/domain.objects/phone/PhoneTextStallBound';

/**
 * .what = the head of every stall reason: the bound passed, then why the peer withholds
 * .note = read off the bound the clock checks, so the two never disagree
 */
const PREFIX_OF_STALL = `withheld ${PHONE_TEXT_STALL_BOUND.minutes}m+`;

/**
 * .what = the reason a stalled text carries: what withholds it, the suspect, the check, the cure
 * .why = a stalled text may never land on its own, so its reason must let an operator act: the
 *        suspect points at the likely cause, and the check comes before any cure, so a teardown
 *        never wipes a human's half-typed turn on a guess
 *
 * .note = the parts join on `; `, each named by its label, so a reader splits on the labels and
 *         renders each part on its own line. a part may carry its own `; ` inside
 * .note = only a box that reads as typed text names a host suspect: the host's screen classifier
 *         decides that verdict, and an older classifier misreads a ghost suggestion as typed text.
 *         a modal or an unrecognized screen is read the same by every build, so it names none
 */
export const asPhoneTextStallReason = (input: {
  withheld: string;
  reasonOfWithheld: string;
  cause: PhoneStallCause | null;
  seat: { clone: string; tree: string };
}): string => {
  const head = `${PREFIX_OF_STALL}: ${input.reasonOfWithheld}`;
  // the tree leads and the command ends the line, so the command copies whole
  const where = `in tree ${input.seat.tree}`;
  const commandOfDebug = `rhx clone get @:${input.seat.clone} --debug`;
  const commandOfBuffer = `rhx clone get @:${input.seat.clone} --what buffer`;
  const checkOfDebug = `check: ${where} → ${commandOfDebug}`;
  const checkOfBuffer = `check: ${where} → ${commandOfBuffer}`;

  // a box that reads as typed text: the host's age names the suspect
  if (input.withheld === 'input-region-dirty')
    return [
      head,
      asSuspectOfDirtyBox({ cause: input.cause }),
      input.cause?.kind === 'current'
        ? `check: ${where}, twice a second apart (lines that grow are a human mid-type) → ${commandOfBuffer}`
        : checkOfBuffer,
      input.cause?.kind === 'current'
        ? "cure: a human's text → let it clear; a ghost → tear the seat down and re-enroll it"
        : "cure: a ghost or an empty box → tear the seat down and re-enroll it; a human's text → let it clear",
    ].join('; ');

  // a modal: an attended seat clears it at its tty
  if (input.withheld === 'modal-holds-focus')
    return [
      head,
      checkOfDebug,
      'cure: an attended seat clears the modal at its tty; a detached seat has none → tear it down and re-enroll it',
    ].join('; ');

  // a screen not at its prompt, or a verdict this phone does not know
  return [
    head,
    checkOfDebug,
    'cure: a turn that never ends, a 0x0 pane, or a host with no tty never clears → tear the seat down and re-enroll it',
  ].join('; ');
};

/**
 * .what = the suspect part of a dirty-box stall, by the host's age
 * .why = an older screen classifier misreads a ghost suggestion as typed text, so the host's age
 *        parts a stale host from a human's half-typed turn
 */
const asSuspectOfDirtyBox = (input: {
  cause: PhoneStallCause | null;
}): string => {
  const { cause } = input;
  if (cause?.kind === 'stale')
    return `suspect: stale host bundle — the seat spawned before this tree's rhachet ${cause.version}, so its host may run an older screen classifier`;
  if (cause?.kind === 'current')
    return "suspect: text a human left in the box, or a ghost the brain has not redrawn — the seat's host is current";
  return `suspect: unread — ${cause?.why ?? 'the host age was not read'}, so stale and current can not be told apart; read the seat's spawn time by hand: rhx clone list`;
};
