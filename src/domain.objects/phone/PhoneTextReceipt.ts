import { DomainLiteral } from 'domain-objects';
import type { IsoTimeStamp } from 'iso-time';

/**
 * .what = the answer a laptop gave to one spooled text, as the grove keeps it
 * .why = the entry leaves the spool on the ack, and the sender's `out` copy learns the fate only by
 *        a separate push leg; the receipt is the grove's own proof the text was taken, so a
 *        withdraw after the take is refused truthfully and the sender's status survives the entry
 *
 * .note = kept at least 24h past `takenAt` (i014); it lives in the spool, never under git
 */
interface PhoneTextReceipt {
  /**
   * the text this receipt answers, by its uuid
   */
  text: { uuid: string };

  /**
   * the receiver's tree, as the spool path names it
   */
  tree: string;

  /**
   * the grove name of the laptop that took the text
   */
  takenBy: string;

  /**
   * when the grove reader got the ack
   */
  takenAt: IsoTimeStamp;

  /**
   * KEPT = the laptop kept the text (a repeat is KEPT too); REFUSED = the laptop refused it
   */
  answer: 'KEPT' | 'REFUSED';

  /**
   * why the laptop refused it; null when KEPT, which carries no reason
   */
  reason: string | null;
}

class PhoneTextReceipt
  extends DomainLiteral<PhoneTextReceipt>
  implements PhoneTextReceipt {}

export { PhoneTextReceipt };
