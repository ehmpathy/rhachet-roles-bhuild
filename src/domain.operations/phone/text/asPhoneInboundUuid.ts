import { createHash } from 'crypto';

/**
 * .what = the uuid that one (reach, far-end id) pair always yields, in the v5 shape
 * .why = a far end may deliver one text twice; a uuid derived from its id lands the second
 *        delivery on the first record, so the inbox never has a duplicate. it is the dedupe key of
 *        the inbound leg
 *
 * .note = the reach is part of the key: it names the adapter and the workspace, so two apps, or two
 *         workspaces of one app, that mint the same id never collide
 */
export const asPhoneInboundUuid = (input: {
  reach: string;
  exid: string;
}): string => {
  const hex = createHash('sha256')
    .update(`phone.inbound\n${input.reach}\n${input.exid}`)
    .digest('hex');
  const variant = ((Number.parseInt(hex[16]!, 16) & 0x3) | 0x8).toString(16);
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `5${hex.slice(13, 16)}`,
    `${variant}${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join('-');
};
