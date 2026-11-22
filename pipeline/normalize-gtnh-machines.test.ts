import { describe, expect, it } from "vitest";
import {
  normalizeEnergy,
  normalizeOverclocks,
  parseDeprecation,
} from "./normalize-gtnh-machines";

describe("normalizeEnergy (D47, D49)", () => {
  it("maps N/A variants to null", () => {
    expect(normalizeEnergy("N/A")).toBeNull();
    expect(normalizeEnergy("n/a")).toBeNull();
    expect(normalizeEnergy("Not Applicable")).toBeNull();
    expect(normalizeEnergy(undefined)).toBeNull();
    expect(normalizeEnergy("")).toBeNull();
  });

  it("unifies Standard into Regular (same hatch, wiki wording varies)", () => {
    expect(normalizeEnergy("Standard")).toBe("Regular");
    expect(normalizeEnergy("standard")).toBe("Regular");
  });

  it("keeps real hatch values as-is", () => {
    expect(normalizeEnergy("Regular")).toBe("Regular");
    expect(normalizeEnergy("Regular, Multi-Amp")).toBe("Regular, Multi-Amp");
    expect(normalizeEnergy("Any")).toBe("Any");
    expect(normalizeEnergy("Regular, 4A")).toBe("Regular, 4A");
  });
});

describe("normalizeOverclocks (D49)", () => {
  it("drops n/a variants so they match machines with no extras", () => {
    expect(normalizeOverclocks("N/A")).toBeNull();
    expect(normalizeOverclocks("n/a")).toBeNull();
    expect(normalizeOverclocks("Not Applicable")).toBeNull();
    expect(normalizeOverclocks(undefined)).toBeNull();
  });

  it("lowercases real overclock values", () => {
    expect(normalizeOverclocks("Imperfect")).toBe("imperfect");
    expect(normalizeOverclocks("Perfect")).toBe("perfect");
  });
});

describe("parseDeprecation (D52)", () => {
  // Mirrors the wiki banner table above the infobox (Industrial_Material_Press).
  const banner = (replacements: string, suffix: string) =>
    `<td><b><span style="color:white;">Deprecated!</span></b><br />` +
    `<span style="color:white;">The X is replaced by ${replacements} ${suffix}</span></td>` +
    `<aside class="portable-infobox"><div data-source="tier">EV</div></aside>`;

  it("detects the banner and captures replacement names", () => {
    const html = banner(
      `the <a href="/wiki/Industrial_Bending_Machine">Industrial Bending Machine</a> and <a href="/wiki/Industrial_Forming_Press">Industrial Forming Press</a>`,
      `on GTNH 2.9.`,
    );
    expect(parseDeprecation(html)).toEqual({
      deprecated: true,
      replacedBy: "Industrial Bending Machine and Industrial Forming Press",
    });
  });

  it("handles the 'in GTNH x.y' wording variant", () => {
    const html = banner(`the <a href="/wiki/Steam_Hearth">Steam Hearth</a>`, `in GTNH 2.9.`);
    expect(parseDeprecation(html)).toEqual({
      deprecated: true,
      replacedBy: "Steam Hearth",
    });
  });

  it("flags deprecated even when no replacement is stated", () => {
    const html = `<b><span>Deprecated!</span></b><p>Removed for reasons of history.</p>`;
    expect(parseDeprecation(html)).toEqual({ deprecated: true });
  });

  it("does not flag pages without the banner", () => {
    const html = `<aside class="portable-infobox"><div data-source="tier">HV</div></aside>`;
    expect(parseDeprecation(html)).toEqual({ deprecated: false });
  });

  it("does not let the replacement match leak past the banner window", () => {
    // "replaced by" wording appears far below the banner marker.
    const html = `<b><span>Deprecated!</span></b>${"<p>filler</p>".repeat(300)}<p>replaced by the Nothing on GTNH 1.0.</p>`;
    expect(parseDeprecation(html)).toEqual({ deprecated: true });
  });
});
