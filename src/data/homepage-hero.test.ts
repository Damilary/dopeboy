import { describe, expect, it } from "vitest";
import { ACTIVE_HERO_CAMPAIGN, HERO_CAMPAIGNS } from "./homepage-hero";

describe("homepage hero campaigns", () => {
  it("keeps two governed options and defaults to the owner-selected puffer", () => {
    expect(HERO_CAMPAIGNS).toHaveLength(2);
    expect(ACTIVE_HERO_CAMPAIGN).toBe(HERO_CAMPAIGNS[0]);
    expect(ACTIVE_HERO_CAMPAIGN.media.desktop).toBe("/images/hero-puffer-jacket.jpeg");
    expect(HERO_CAMPAIGNS[1].media.desktop).toBe("/images/hero-hoodie.jpeg");
  });
});
