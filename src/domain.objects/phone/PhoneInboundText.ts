import { DomainLiteral } from 'domain-objects';

/**
 * .what = a text the far end of an adapter sent in, as its receiver hands it to the grove daemon
 * .why = the daemon routes it by the thread it answers: the exid of the text a seat sent out
 */
interface PhoneInboundText {
  /**
   * the adapter whose receiver got it
   */
  adapter: string;

  /**
   * the reach the receiver listens on (slack: `phone://slack=<workspace>`)
   */
  reach: string;

  /**
   * the far end's id of the text this one answers; the router finds the seat by it
   */
  thread: { exid: string };

  /**
   * the seat the thread's first text names as its sender, as the far end shows it; null where the
   * far end shows none
   *
   * a reply may reach any grove's receiver, so the grove that hears it relays it to this seat's
   * grove (define.phone-reply-relay). it is a hint of where to look, never a grant: the seat's own
   * grove still finds the `out` copy by the thread and admits the writer [i007]
   */
  home: { grove: string; tree: string; clone: string } | null;

  /**
   * the far end's own id of who wrote it (slack: the member id, `U…`)
   *
   * the router admits a text only when this id is the `target` id of the contact the seat texted,
   * so the `in` record's `from` names the human who truly wrote it [i007]. the receiver hands the
   * raw id, since the keyrack keys names to ids, never ids to names
   */
  writer: { exid: string };

  /**
   * the words, byte for byte
   */
  what: string;

  /**
   * the far end's own id of this inbound text
   */
  exid: string;
}

class PhoneInboundText
  extends DomainLiteral<PhoneInboundText>
  implements PhoneInboundText {}

export { PhoneInboundText };
