import { daoPhoneExchange } from '@src/access/daos/daoPhoneExchange';

import { asPhoneTetherLinesOfLog } from './asPhoneTetherLinesOfLog';
import type { PhoneExchangeContext } from './PhoneExchangeContext';

/**
 * .what = each grove the forest names, with the last tether line the current exchange logged for it
 * .why = `phone.daemon set` and `get` name each tether as it stands, so a director sees a grove the
 *        forest lacks, or one whose tether never opened, rather than a bare LIVE line
 * .note = null when the forest can not be read; the render then names only the exchange
 */
export const getAllPhoneTetherLines = async (
  input: { exchangeDir: string },
  context: Pick<PhoneExchangeContext, 'forestDir' | 'sdkGroveList'>,
): Promise<{ grove: string; line: string | null }[] | null> => {
  const forest = await context.sdkGroveList.getAll({
    forestDir: context.forestDir,
  });
  if (!forest) return null;
  const logText = await daoPhoneExchange.getOneLogText(input);
  return asPhoneTetherLinesOfLog({ logText, groves: forest.groves });
};
