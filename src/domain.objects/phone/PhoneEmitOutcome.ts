/**
 * .what = what an adapter's emitter reports back for one text
 * .why = each supplier speaks its own error words; the adapter casts them onto the three fates
 *        the core settles a record with, so the core never reads a supplier's words
 *
 * .note = `mayHaveLanded` on a FAULTED outcome says whether the far end may have the text: a
 *         resend is safe only when it is false
 * .note = `isIdWrong` on a REFUSED outcome says the supplier knows no peer by the stored id (a
 *         typo), so a contact set clears that id and its rerun asks for it again
 */
export type PhoneEmitOutcome =
  | { fate: 'DELIVERED'; exid: string }
  | { fate: 'REFUSED'; reason: string; fix: string; isIdWrong: boolean }
  | { fate: 'FAULTED'; reason: string; mayHaveLanded: boolean };
