import { genPhoneRefusal, type PhoneRefusal } from './genPhoneRefusal';

/**
 * .what = the refusal a clone meets when it looks up members or channels while its tree meter blocks
 * .why = the lookup names people, so it sits behind the meter that guards the add; the refusal
 *        names the meter and the one human command that lifts it
 */
export const genPhoneContactsLookupRefusal = (input: {
  meter: 'blocked' | 'unset';
}): PhoneRefusal =>
  genPhoneRefusal({
    vibe: 'the dam is shut',
    headline: 'this clone may not look up members or channels',
    nodes: [
      {
        text: `meter: phone.contacts.uses = blocked${input.meter === 'unset' ? ' (default)' : ''}`,
      },
      {
        text: 'lift it (human), from any shell in this tree: rhx phone.contacts.uses allow',
      },
      { text: 'then run this lookup again, or ask a human to run it' },
    ],
  });
