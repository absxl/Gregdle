import { describe, expect, it } from "vitest";
import { computeProfileStats, type ProfileResultRow } from "./profile";

// Rows as profile_page returns them: newest-first, losses included.
const TODAY = "2026-11-22";

function row(date: string, won: boolean, guesses: number | null = null): ProfileResultRow {
  return { date, difficulty: "hard", won, guesses, hints: 0 };
}

describe("computeProfileStats currentStreak (D51)", () => {
  it("reports the leading run, not the run containing the oldest wins", () => {
    // The reported bug: wins 11-18..11-21 plus an older two-day run showed 2.
    const rows = [
      row("2026-11-21", true, 4),
      row("2026-11-20", true, 5),
      row("2026-11-19", true, 5),
      row("2026-11-18", true, 3),
      row("2026-11-17", false),
      row("2026-11-11", true, 4),
      row("2026-11-10", true, 3),
    ];
    const stats = computeProfileStats(rows, TODAY);
    expect(stats.currentStreak).toBe(4);
    expect(stats.maxStreak).toBe(4);
    expect(stats.wins).toBe(6);
  });

  it("keeps yesterday's run when today was played and lost", () => {
    const rows = [row(TODAY, false), row("2026-11-21", true, 4), row("2026-11-20", true, 2)];
    expect(computeProfileStats(rows, TODAY).currentStreak).toBe(2);
  });

  it("includes today's win", () => {
    const rows = [row(TODAY, true, 3), row("2026-11-21", true, 4), row("2026-11-20", true, 2)];
    expect(computeProfileStats(rows, TODAY).currentStreak).toBe(3);
  });

  it("is 0 when the newest win is older than yesterday", () => {
    expect(computeProfileStats([row("2026-11-10", true, 2)], TODAY).currentStreak).toBe(0);
  });

  it("still counts the newest win as played for lastPlayed even when unwon", () => {
    const rows = [row(TODAY, false)];
    const stats = computeProfileStats(rows, TODAY);
    expect(stats.currentStreak).toBe(0);
    expect(stats.lastPlayed).toBe(TODAY);
    expect(stats.played).toBe(1);
    expect(stats.wins).toBe(0);
  });
});
