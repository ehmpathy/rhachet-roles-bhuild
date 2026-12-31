import { asRoadmapVersionToday } from './asRoadmapVersionToday';

/**
 * .what = the output of a roadmap skill, with today masked in each version it names
 * .why = a post is named by the day it is made, so a snapshot of it would else match for one day alone
 */
export const asRoadmapTodayMasked = (stdout: string): string => {
  const [today] = asRoadmapVersionToday({ iteration: 1 }).split('.n');
  return stdout.split(`${today}.n`).join('v{TODAY}.n');
};
