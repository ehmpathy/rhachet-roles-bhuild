import { daoPhoneContacts } from '@src/access/daos/daoPhoneContacts';

/**
 * .what = whether an address is in a seat's contact book, read now
 * .why = a seat texts, and hears, only a human a human granted it; the send and the inbound router
 *        both ask this one reader, so the two sides can never answer the question two ways. each
 *        caller decides what a no means: the send refuses, the router drops
 */
export const isPhoneContactInBook = async (input: {
  seat: { treeDir: string; clone: string };
  address: string;
}): Promise<boolean> => {
  const { addresses } = await daoPhoneContacts.getAll(input.seat);
  return addresses.includes(input.address);
};
