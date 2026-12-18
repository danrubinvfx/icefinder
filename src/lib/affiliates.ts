export type AffiliateCategory =
  | "figure_buyon"
  | "stick_and_puck"
  | "hockey_dropin"
  | "public_skate";

export interface AffiliatePartner {
  id: string;
  title: string;
  tagline: string;
  categories: readonly AffiliateCategory[];
  badge: string;
  ctaLabel: string;
  url: string;
  isAmazon?: boolean;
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
 * Modular "Rink Bag Essentials" Amazon.ca Associates (`icefinder-20`) slot.
 * Entries stay completely hidden until their `url` is populated with a tagged Amazon.ca link.
 */
export const AMAZON_GEAR_ITEMS: readonly AffiliatePartner[] = [
  {
    id: "amazon-figure-tights",
    title: "Thermal Figure Skating Tights",
    tagline:
      "Fleece-lined over-the-boot tights built for cold rink sessions and full range of motion.",
    categories: ["figure_buyon"],
    badge: "Rink Bag Essentials",
    ctaLabel: "View on Amazon.ca",
    url: "",
    isAmazon: true,
  },
  {
    id: "amazon-crash-shorts",
    title: "Padded Crash Shorts & Knee Pads",
    tagline:
      "Low-profile impact protection for practicing jumps, spins, and edgework.",
    categories: ["figure_buyon", "public_skate"],
    badge: "Rink Bag Essentials",
    ctaLabel: "View on Amazon.ca",
    url: "",
    isAmazon: true,
  },
  {
    id: "amazon-thermal-gloves",
    title: "Thermal Grip Skating Gloves",
    tagline:
      "Warm, water-resistant gloves with silicone palm grip for cold ice rinks.",
    categories: ["figure_buyon", "public_skate", "stick_and_puck"],
    badge: "Rink Bag Essentials",
    ctaLabel: "View on Amazon.ca",
    url: "",
    isAmazon: true,
  },
  {
    id: "amazon-blade-soakers",
    title: "Terry Blade Soakers & Hard Guards",
    tagline:
      "Protect your skate edges off-ice and prevent rust in your rink bag after sessions.",
    categories: ["figure_buyon", "stick_and_puck", "hockey_dropin", "public_skate"],
    badge: "Rink Bag Essentials",
    ctaLabel: "View on Amazon.ca",
    url: "",
    isAmazon: true,
  },
] as const;

/**
 * Returns active affiliate partners and gear items for a given session category.
 * Filters out any entry with an empty `url` so nothing renders prematurely
 * before partner or Amazon.ca links are configured.
 */
export function getActiveAffiliatesForCategory(category: string): AffiliatePartner[] {
  return [...AFFILIATE_PARTNERS, ...AMAZON_GEAR_ITEMS].filter(
    (partner) =>
      partner.url.trim() !== "" &&
      partner.categories.includes(category as AffiliateCategory),
  );
}
