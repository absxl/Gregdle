import { describe, expect, it } from "vitest";
import { currentStreak } from "./streak";

describe("currentStreak", () => {
  const today = "2026-11-22";

  it("counts a run ending yesterday when today is unplayed", () => {
    expect(currentStreak(["2026-11-21", "2026-11-20", "2026-11-19"], today)).toBe(3);
  });

  it("includes today's win", () => {
    expect(currentStreak(["2026-11-22", "2026-11-21", "2026-11-20"], today)).toBe(3);
  });

  it("counts only the leading run when a gap splits the history (D51 bug case)", () => {
    // Wins 11-18..11-21 plus an older two-day run — must be 4, not 2.
    expect(
      currentStreak(
        ["2026-11-21", "2026-11-20", "2026-11-19", "2026-11-18", "2026-11-10", "2026-11-11"],
        today,
      ),
    ).toBe(4);
  });

  it("is 0 when the newest win is older than yesterday (chain already broken)", () => {
    expect(currentStreak(["2026-11-20", "2026-11-19"], today)).toBe(0);
  });

  it("keeps yesterday's run when today was played and lost", () => {
    // A loss today is not in winDates — the run through yesterday stands.
    expect(currentStreak(["2026-11-21", "2026-11-20"], today)).toBe(2);
  });

  it("breaks at the first missing day inside the run", () => {
    // Won today, missed yesterday, won the day before — leading run is 1.
    expect(currentStreak(["2026-11-22", "2026-11-20", "2026-11-19"], today)).toBe(1);
  });

  it("dedupes repeated dates", () => {
    expect(currentStreak(["2026-11-21", "2026-11-21", "2026-11-20"], today)).toBe(2);
  });

  it("handles month and year boundaries", () => {
    expect(currentStreak(["2026-10-31"], "2026-11-01")).toBe(1);
    expect(currentStreak(["2026-10-30", "2026-10-31", "2026-11-01"], "2026-11-02")).toBe(3);
    expect(currentStreak(["2026-12-31", "2027-01-01"], "2027-01-02")).toBe(2);
  });

  it("is 0 for empty input", () => {
    expect(currentStreak([], today)).toBe(0);
  });

  it("ignores future-dated wins (bad data)", () => {
    expect(currentStreak(["2026-11-23", "2026-11-22"], today)).toBe(0);
  });
});
