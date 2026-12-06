import { DomainLiteral } from 'domain-objects';

/**
 * .what = a phone address whose adapter is not the grove: a reach into an outside app
 * .why = the first key of a `phone://` address names the adapter, so the core can carry any
 *        adapter's address as one shape, and only the adapter reads its parts
 *
 * .note = e.g. `phone://slack=sandpine/member=bert` → { adapter: 'slack', root: 'sandpine', ... }
 */
interface PhoneAddressOfAdapter {
  /**
   * the first key: the adapter that owns this address
   */
  adapter: string;

  /**
   * the first key's value: the root the adapter reaches within (slack: the workspace)
   */
  root: string;

  /**
   * the canonical string, the one form a contact book and a record compare by
   */
  canonical: string;
}

class PhoneAddressOfAdapter
  extends DomainLiteral<PhoneAddressOfAdapter>
  implements PhoneAddressOfAdapter {}

export { PhoneAddressOfAdapter };
