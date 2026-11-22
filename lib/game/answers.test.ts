import { describe, expect, it } from "vitest";
import { dailyPool, fallbackDailyAnswerId } from "./answers";
import type { MachineEntry } from "@/pipeline/schema";

// Minimal fixture entries; only the fields dailyPool reads are meaningful.
function entry(id: string, difficulty: "easy" | "hard", deprecated?: boolean): MachineEntry {
  return {
    id,
    name: id,
    dataset: "gtnh:machines",
    image: null,
    source_url: `https://wiki.gtnewhorizons.com/wiki/${id}`,
    difficulty,
    aliases: [],
    attributes: {
      tier: "HV",
      structure: "multiblock",
      size: { l: 3, w: 3, h: 3 },
      functionCategory: "solid-processing",
      functionTypeRaw: "Test",
      energyHatches: null,
      dynamoHatches: null,
      extras: [],
      pollution: null,
      ...(deprecated ? { deprecated: true } : {}),
    },
    flagged: false,
  } as MachineEntry;
}

const entries = [
  entry("easy-a", "easy"),
  entry("easy-deprecated", "easy", true),
  entry("hard-a", "hard"),
  entry("hard-deprecated", "hard", true),
];

describe("dailyPool (D52)", () => {
  it("easy pool: easy-tagged, deprecated excluded", () => {
    const pool = dailyPool(entries, "easy");
    expect(pool.map((e) => e.id)).toEqual(["easy-a"]);
  });

  it("hard pool: all difficulties, deprecated excluded", () => {
    const pool = dailyPool(entries, "hard");
    expect(pool.map((e) => e.id)).toEqual(["easy-a", "hard-a"]);
  });
});

describe("fallbackDailyAnswerId", () => {
  it("never picks a deprecated machine across many dates", () => {
    const deprecated = new Set(["easy-deprecated", "hard-deprecated"]);
    for (let i = 0; i < 200; i++) {
      const date = `2026-01-${String((i % 28) + 1).padStart(2, "0")}`;
      for (const difficulty of ["easy", "hard"] as const) {
        const id = fallbackDailyAnswerId(entries, "gtnh:machines", difficulty, date);
        expect(deprecated.has(id)).toBe(false);
      }
    }
  });
});
