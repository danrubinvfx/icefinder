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

const ANKLE_GEL_SLEEVES: AffiliatePartner = {
  id: "amazon-ankle-gel-sleeves",
  title: "Ankle Gel Sleeves & Lace-Bite Pads",
  tagline: "Silicone gel sleeves that prevent ankle blisters and boot pressure.",
  categories: ["figure_buyon", "hockey_dropin", "stick_and_puck"],
  badge: "Protection",
  ctaLabel: "View on Amazon.ca",
  url: "https://www.amazon.ca/s?k=figure+skating+ankle+gel+sleeve+bunga+pads&tag=icefinder-20",
  isAmazon: true,
};

/**
 * Modular "Rink Bag Essentials" Amazon.ca Associates (`icefinder-20`) slots,
 * split into independent category-specific lists.
 * Entries stay completely hidden until their `url` is populated with a tagged Amazon.ca link.
 */
export const FIGURE_SKATING_GEAR: readonly AffiliatePartner[] = [
  {
    id: "amazon-guardog-solidz",
    title: "Guardog SolidZ Hard Blade Guards",
    tagline: "Walk-in plastic blade guards for figure skates.",
    categories: ["figure_buyon", "public_skate"],
    badge: "Blade Care",
    ctaLabel: "View on Amazon.ca",
    url: "https://www.amazon.ca/s?k=Guardog+SolidZ+figure+skate+guards&tag=icefinder-20",
    isAmazon: true,
  },
  {
    id: "amazon-figure-tights",
    title: "Figure Skating Tights (Over-the-Boot / Footed)",
    tagline: "Spare practice tights to replace snags and runs.",
    categories: ["figure_buyon"],
    badge: "Apparel",
    ctaLabel: "View on Amazon.ca",
    url: "https://www.amazon.ca/s?k=figure+skating+tights+over+the+boot&tag=icefinder-20",
    isAmazon: true,
  },
  {
    id: "amazon-mondor-gloves",
    title: "Thermal Skating Gloves",
    tagline: "Stretchy, low-bulk gloves for cold morning buy-ons.",
    categories: ["figure_buyon", "public_skate"],
    badge: "Apparel",
    ctaLabel: "View on Amazon.ca",
    url: "https://www.amazon.ca/s?k=Mondor+11900+skating+gloves&tag=icefinder-20",
    isAmazon: true,
  },
  {
    id: "amazon-edea-spinner",
    title: "Edea / FLEXAFIT Off-Ice Spinner",
    tagline: "Practice balance, posture, and spin centering off the ice.",
    categories: ["figure_buyon"],
    badge: "Off-Ice",
    ctaLabel: "View on Amazon.ca",
    url: "https://www.amazon.ca/s?k=Edea+ice+skating+spinner&tag=icefinder-20",
    isAmazon: true,
  },
  {
    id: "amazon-skating-knee-pads",
    title: "Low-Profile Knee Pads / Crash Shorts",
    tagline: "Slim impact protection under leggings or tights.",
    categories: ["figure_buyon"],
    badge: "Protection",
    ctaLabel: "View on Amazon.ca",
    url: "https://www.amazon.ca/s?k=figure+skating+gel+knee+pads&tag=icefinder-20",
    isAmazon: true,
  },
  ANKLE_GEL_SLEEVES,
] as const;

export const HOCKEY_GEAR: readonly AffiliatePartner[] = [
  {
    id: "amazon-elite-pro-guards",
    title: "Elite Hockey Pro-Skate Guards",
    tagline: "VCI rust-prevention soakers with a rubber walking strip.",
    categories: ["hockey_dropin", "stick_and_puck"],
    badge: "Blade Care",
    ctaLabel: "View on Amazon.ca",
    url: "https://www.amazon.ca/s?k=Elite+Hockey+Pro-Skate+Guard&tag=icefinder-20",
    isAmazon: true,
  },
  {
    id: "amazon-howies-soakers",
    title: "Howies Terry Cloth Skate Soakers",
    tagline: "Absorbent blade covers to prevent rust in your bag.",
    categories: ["hockey_dropin", "stick_and_puck", "public_skate"],
    badge: "Blade Care",
    ctaLabel: "View on Amazon.ca",
    url: "https://www.amazon.ca/s?k=Howies+skate+soakers&tag=icefinder-20",
    isAmazon: true,
  },
  {
    id: "amazon-guardog-centipede",
    title: "Guardog Centipede Hockey Blade Guards",
    tagline: "Trim-to-fit hard guards for walking off the mats.",
    categories: ["hockey_dropin", "stick_and_puck"],
    badge: "Blade Care",
    ctaLabel: "View on Amazon.ca",
    url: "https://www.amazon.ca/s?k=Guardog+Centipede+hockey+blade+guards&tag=icefinder-20",
    isAmazon: true,
  },
  {
    id: "amazon-captodor-spray",
    title: "Captodor Gear Odor Destroyer Spray",
    tagline: "Triple-action deodorizer for skates, gloves, and bags.",
    categories: ["hockey_dropin", "stick_and_puck"],
    badge: "Bag Care",
    ctaLabel: "View on Amazon.ca",
    url: "https://www.amazon.ca/s?k=Captodor+odor+destroyer+spray+500ml&tag=icefinder-20",
    isAmazon: true,
  },
  {
    id: "amazon-waxed-laces",
    title: "Spare Waxed Hockey Skate Laces",
    tagline: "Backup laces sized for senior and junior skates.",
    categories: ["hockey_dropin", "stick_and_puck"],
    badge: "Bag Care",
    ctaLabel: "View on Amazon.ca",
    url: "https://www.amazon.ca/s?k=waxed+hockey+skate+laces&tag=icefinder-20",
    isAmazon: true,
  },
  ANKLE_GEL_SLEEVES,
] as const;

export const AMAZON_GEAR_ITEMS: readonly AffiliatePartner[] = [
  ...FIGURE_SKATING_GEAR,
  ...HOCKEY_GEAR,
] as const;

/**
 * Returns all Figure Skating gear items (including placeholders with empty `url`
 * so the /gear/figure-skating page can render a "Coming Soon" state).
 */
export function getFigureSkatingGear(): readonly AffiliatePartner[] {
  return FIGURE_SKATING_GEAR;
}

/**
 * Returns all Hockey & Stick-and-Puck gear items (including placeholders with empty `url`
 * so the /gear/hockey page can render a "Coming Soon" state).
 */
export function getHockeyGear(): readonly AffiliatePartner[] {
  return HOCKEY_GEAR;
}

/**
 * Returns active affiliate partners and gear items for a given session category.
 * Filters out any entry with an empty `url` so nothing renders prematurely
 * before partner or Amazon.ca links are configured.
 */
export function getActiveAffiliatesForCategory(category: string): AffiliatePartner[] {
  const seen = new Set<string>();
  return [...AFFILIATE_PARTNERS, ...FIGURE_SKATING_GEAR, ...HOCKEY_GEAR].filter(
    (partner) => {
      if (
        partner.url.trim() === "" ||
        !partner.categories.includes(category as AffiliateCategory) ||
        seen.has(partner.id)
      ) {
        return false;
      }
      seen.add(partner.id);
      return true;
    },
  );
}
