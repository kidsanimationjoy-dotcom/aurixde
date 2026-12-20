export type StoreCardStatus = "available" | "coming_soon";
export interface StoreCard {
  id: string;
  name: string;
  price: number;
  category: "identity" | "customization" | "creation" | "worlds";
  description: string;
  benefit: string;
  status: StoreCardStatus;
  purchaseRoute?: string;
}

export const HACKACOINS_CARD_CATALOG: readonly StoreCard[] = [
  {
    id: "name-card",
    name: "Name Card",
    price: 5000,
    category: "identity",
    description: "Change your public player name without changing your login or progress.",
    benefit: "One display-name change.",
    status: "available",
    purchaseRoute: "/profile/name-card/purchase"
  },
  {
    id: "profile-frame-card",
    name: "Profile Frame Card",
    price: 3000,
    category: "customization",
    description: "Unlock an additional profile frame style.",
    benefit: "A permanent cosmetic frame for your player profile.",
    status: "coming_soon"
  },
  {
    id: "banner-card",
    name: "Banner Card",
    price: 4000,
    category: "customization",
    description: "Unlock an additional profile banner design.",
    benefit: "A permanent cosmetic banner for your player profile.",
    status: "coming_soon"
  },
  {
    id: "aurix-memory-card",
    name: "AURIX Memory Card",
    price: 8000,
    category: "creation",
    description: "Expand the number of saved project memories available to AURIX.",
    benefit: "One additional persistent project-memory slot.",
    status: "coming_soon"
  },
  {
    id: "creator-blueprint-card",
    name: "Creator Blueprint Card",
    price: 6000,
    category: "creation",
    description: "Unlock an extra reusable creator blueprint slot.",
    benefit: "Save one more reusable project blueprint.",
    status: "coming_soon"
  },
  {
    id: "world-slot-card",
    name: "World Slot Card",
    price: 10000,
    category: "worlds",
    description: "Expand your personal saved-world collection.",
    benefit: "One additional saved-world slot.",
    status: "coming_soon"
  }
] as const;

export function listStoreCards(): StoreCard[] {
  return HACKACOINS_CARD_CATALOG.map(card => ({ ...card }));
}
