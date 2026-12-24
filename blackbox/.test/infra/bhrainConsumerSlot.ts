/**
 * .what = the env key that hands the bhrain consumer template's slot to every worker
 * .why = the acceptance globalSetup mints the slot in the main process, before jest
 *        forks its workers, so each worker inherits it; the findsert reads it and
 *        refuses to build anywhere else
 *
 * .note = no imports here: the globalSetup loads this file outside jest's module
 *         mapper, so it must stay free of every `@src` alias and every heavy module
 */
export const BHRAIN_CONSUMER_SLOT_ENV_KEY = 'BHUILD_BHRAIN_CONSUMER_SLOT';
