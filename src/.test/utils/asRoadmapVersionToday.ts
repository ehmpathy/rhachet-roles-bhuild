/**
 * .what = the version a roadmap content file carries when it is posted today, e.g. v2026.12.31.n002
 * .why = a post is named by the day it is made, so a test that reads one back must name that day too
 */
export const asRoadmapVersionToday = (input: { iteration: number }): string => {
  const at = new Date();
  const month = String(at.getMonth() + 1).padStart(2, '0');
  const day = String(at.getDate()).padStart(2, '0');
  const iteration = String(input.iteration).padStart(3, '0');
  return `v${at.getFullYear()}.${month}.${day}.n${iteration}`;
};
