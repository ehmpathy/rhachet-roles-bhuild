import { genPhoneRefusal } from '../../render/genPhoneRefusal';
import type { PhoneAddressPart } from '../PhoneAdapter';
import { PHONE_SLACK_LIMITS } from './PHONE_SLACK_LIMITS';
import { PhoneSlackAddress } from './PhoneSlackAddress';

/**
 * .what = casts the parts of a `phone://slack=…` address into a slack address, or refuses it loud
 * .why = a slack address names one workspace and one member or channel; any other shape is a
 *        typo the sender must see at once, with the forms that parse
 */
export const asPhoneSlackAddress = (input: {
  raw: string;
  root: string;
  rest: PhoneAddressPart[];
}): PhoneSlackAddress => {
  // the workspace is the first key's value
  if (!PHONE_SLACK_LIMITS.workspacePattern.test(input.root))
    throw genSlackMalformedRefusal({
      raw: input.raw,
      fault: `slack=${input.root || '<none>'} is not a workspace name; the subdomain of <workspace>.slack.com, lowercase`,
    });

  // exactly one more part: member= or channel=
  const [part, ...extra] = input.rest;
  if (!part || extra.length > 0)
    throw genSlackMalformedRefusal({
      raw: input.raw,
      fault:
        'after slack=<workspace> comes exactly one of member=<name> or channel=<name>',
    });
  if (part.key !== 'member' && part.key !== 'channel')
    throw genSlackMalformedRefusal({
      raw: input.raw,
      fault: `${part.key}= is not a slack key; use member=<name> or channel=<name>`,
    });
  if (!PHONE_SLACK_LIMITS.namePattern.test(part.value))
    throw genSlackMalformedRefusal({
      raw: input.raw,
      fault: `${part.key}=${part.value || '<none>'} is not one plain name; lowercase letters, digits, . _ -`,
    });

  return new PhoneSlackAddress({
    workspace: input.root,
    kind: part.key,
    name: part.value,
  });
};

/**
 * .what = the refusal for a slack address that does not parse: the fault, then the forms that do
 * .why = one refusal shape for every parse fault, so a sender sees the same fix list each time
 */
const genSlackMalformedRefusal = (input: { raw: string; fault: string }) =>
  genPhoneRefusal({
    vibe: 'bummer, that slack address does not parse',
    headline: `${input.raw} is not a slack address`,
    nodes: [
      { text: `fault: ${input.fault}` },
      {
        text: 'accepted forms',
        children: [
          {
            text: 'phone://slack=<workspace>/member=<name>    (a direct message)',
          },
          {
            text: 'phone://slack=<workspace>/channel=<name>   (a post in a channel)',
          },
        ],
      },
    ],
  });
