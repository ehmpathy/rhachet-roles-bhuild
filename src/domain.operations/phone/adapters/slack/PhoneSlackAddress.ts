import { DomainLiteral } from 'domain-objects';

/**
 * .what = a slack address: one member or one channel, in one workspace
 * .why = a slack text goes to exactly one of the two; the name is the human's own label, and the
 *        keyrack keeps the slack id it stands for
 *
 * .note = canonical: `phone://slack=<workspace>/member=<name>` · `phone://slack=<workspace>/channel=<name>`
 */
interface PhoneSlackAddress {
  /**
   * the slack workspace: the subdomain of `<workspace>.slack.com`
   */
  workspace: string;

  /**
   * a direct message to one member, or a post in one channel
   */
  kind: 'member' | 'channel';

  /**
   * the human's label for that member or channel
   */
  name: string;
}

class PhoneSlackAddress
  extends DomainLiteral<PhoneSlackAddress>
  implements PhoneSlackAddress {}

export { PhoneSlackAddress };
