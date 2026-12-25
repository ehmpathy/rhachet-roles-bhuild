import { RADIO_PROMISE_PUBLIC_REPO } from './RADIO_PROMISE_PUBLIC_REPO';

/**
 * .what = the command that vouches for one held record's text
 * .why = a promise is made per record, once its text is read; every surface that names the vouch
 *        prints this one command, never a vouch that covers many
 *
 * .note = key null prints the `<uuid>` placeholder, for a line that speaks of records in general
 */
export const asRadioVouchCommand = (input: { key: string | null }): string =>
  `rhx radio.task.queue set --uuid ${input.key ?? '<uuid>'} --promise ${RADIO_PROMISE_PUBLIC_REPO}`;
