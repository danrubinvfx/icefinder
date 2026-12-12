export type AffiliateCategory = "figure_buyon" | "stick_and_puck" | "hockey_dropin";

export interface AffiliatePartner {
  id: string;
  title: string;
  tagline: string;
  categories: readonly AffiliateCategory[];
  badge: string;
  ctaLabel: string;
  url: string;
}

export const AFFILIATE_PARTNERS: readonly AffiliatePartner[] = [
  {
    id: "itrain-hockey",
    title: "iTrain Hockey (iTH+)",
    tagline:
      "Structured edgework, puck control & shooting drills to practice during stick-and-puck sessions.",
    categories: ["stick_and_puck", "hockey_dropin"],
    badge: "Online Hockey Training",
    ctaLabel: "Explore iTH+ Drills",
    url: "",
  },
  {
    id: "icoach-skating",
    title: "iCoachSkating",
    tagline:
      "Step-by-step video breakdowns for jumps, spins, edges & off-ice conditioning.",
    categories: ["figure_buyon"],
    badge: "Figure Skating Training",
    ctaLabel: "Browse Video Library",
    url: "",
  },
] as const;

/**
 * Returns active affiliate partners for a given session category.
 * Filters out any entry with an empty `url` so nothing renders prematurely
 * before partner links/codes are configured.
 */
export function getActiveAffiliatesForCategory(category: string): AffiliatePartner[] {
  return AFFILIATE_PARTNERS.filter(
    (partner) =>
      partner.url.trim() !== "" &&
      partner.categories.includes(category as AffiliateCategory),
  );
}
