import { shiftUtcDate } from "./leaderboard-dates";

/**
 * Current-streak semantics (D51): the leading run of consecutive win days in
 * UTC, alive only while the newest win is today or yesterday. Playing today
 * and losing is NOT special-cased (user-approved): the tile keeps showing
 * yesterday's run; the loss breaks the chain via the anchor the following day.
 *
 * The historical bug this replaces counted the run containing the OLDEST win
 * (reset-to-1-and-keep-scanning), which made the tiles never update.
 */
export function currentStreak(winDates: readonly string[], today: string): number {
  const dates = [...new Set(winDates)].sort();
  const newest = dates[dates.length - 1];
  const yesterday = shiftUtcDate(today, -1);
  if (!newest || newest > today || newest < yesterday) return 0;

  // Newest win is today or yesterday — count the consecutive run downward.
  let streak = 0;
  let expect = newest;
  for (let i = dates.length - 1; i >= 0 && dates[i] === expect; i--) {
    streak += 1;
    expect = shiftUtcDate(expect, -1);
  }
  return streak;
}
