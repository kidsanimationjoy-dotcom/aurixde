export type StoreCardStatus = "available" | "coming_soon";
export type StoreCardCategory = "tournaments" | "identity";

export interface StoreCard {
  id: string;
  name: string;
  price: number;
  category: StoreCardCategory;
  description: string;
  benefit: string;
  status: StoreCardStatus;
  purchaseRoute?: string;
}

const nameCard: StoreCard = {
  id: "name-card",
  name: "Name Card",
  price: 5000,
  category: "identity",
  description: "Change your public player name without changing your login or progress.",
  benefit: "One display-name change. Every new player receives one free Name Card.",
  status: "available",
  purchaseRoute: "/profile/name-card/purchase"
};

// These five cards are visible as coming soon. They cannot be purchased until
// their complete server-side benefits and redemption flows are implemented.
const plannedCards: StoreCard[] = [
  {
    id: "tournament-entry-card",
    name: "Tournament Entry Card",
    price: 5000,
    category: "tournaments",
    description: "Entry pass for one eligible tournament that accepts this card.",
    benefit: "One tournament entry; event qualification and rank rules still apply.",
    status: "coming_soon"
  },
  {
    id: "open-cup-entry-card",
    name: "Open Cup Entry Card",
    price: 3500,
    category: "tournaments",
    description: "Entry pass for one eligible Open Cup.",
    benefit: "One Open Cup entry; event eligibility rules still apply.",
    status: "coming_soon"
  },
  {
    id: "duo-cup-entry-card",
    name: "Duo Cup Entry Card",
    price: 4500,
    category: "tournaments",
    description: "Entry pass for one eligible Duo Cup with a teammate.",
    benefit: "One Duo Cup entry; both players must meet event requirements.",
    status: "coming_soon"
  },
  {
    id: "name-style-card",
    name: "Name Style Card",
    price: 2200,
    category: "identity",
    description: "Unlock an additional display-name style.",
    benefit: "One additional approved name style.",
    status: "coming_soon"
  },
  {
    id: "profile-title-card",
    name: "Profile Title Card",
    price: 2600,
    category: "identity",
    description: "Unlock one title to display on your player profile.",
    benefit: "One profile title.",
    status: "coming_soon"
  }
];

export const HACKACOINS_CARD_CATALOG: readonly StoreCard[] = [
  nameCard,
  ...plannedCards
];

export function listStoreCards(): StoreCard[] {
  return HACKACOINS_CARD_CATALOG.map(card => ({ ...card }));
}
