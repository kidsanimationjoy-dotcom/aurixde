export type StoreCardStatus = "available" | "coming_soon";
export type StoreCardCategory =
  | "gameplay" | "room_creation" | "tournaments" | "identity" | "customization"
  | "creation" | "worlds" | "social" | "convenience" | "events";

export interface StoreCard {
  id: string;
  name: string;
  price: number;
  category: StoreCardCategory;
  description: string;
  benefit: string;
  status: StoreCardStatus;
  requiredRank?: string;
  purchaseRoute?: string;
}

type CardSeed = [id: string, name: string, price: number, category: StoreCardCategory, benefit: string, requiredRank?: string];

const plannedCards: CardSeed[] = [
  ["profile-frame-card","Profile Frame Card",3000,"customization","Permanently unlock one profile frame."],
  ["banner-card","Banner Card",4000,"customization","Permanently unlock one profile banner."],
  ["aurix-memory-card","AURIX Memory Card",8000,"creation","One additional persistent project-memory slot."],
  ["creator-blueprint-card","Creator Blueprint Card",6000,"creation","One additional reusable creator blueprint slot."],
  ["world-slot-card","World Slot Card",10000,"worlds","One additional saved-world slot."],

  ["replay-save-card","Replay Save Card",1800,"gameplay","Save one additional match replay to your personal library."],
  ["match-review-card","Match Review Card",2200,"gameplay","Unlock an expanded personal match summary."],
  ["practice-challenge-card","Practice Challenge Card",1500,"gameplay","Unlock one extra practice challenge set."],
  ["training-course-card","Training Course Card",2500,"gameplay","Unlock a guided training course."],
  ["custom-controls-card","Custom Controls Card",3000,"gameplay","Save an additional custom control layout."],
  ["hud-layout-card","HUD Layout Card",2400,"gameplay","Save another personal HUD arrangement."],
  ["spectator-view-card","Spectator View Card",3500,"gameplay","Unlock an extra spectator camera preset."],
  ["team-plan-card","Team Plan Card",2000,"gameplay","Save a reusable team strategy note."],
  ["match-notes-card","Match Notes Card",1200,"gameplay","Keep personal notes for another match."],
  ["highlight-export-card","Highlight Export Card",3200,"gameplay","Unlock an additional highlight export slot."],

  ["game-room-vibe-card","Game Room Vibe Card",18000,"room_creation","Unlock AURIX Vibe Coding for one custom HACKATHON room session. It does not create a separate game or change the whole game."],
  ["advanced-room-vibe-card","Advanced Room Vibe Card",24000,"room_creation","Unlock expanded supported room settings and configuration choices for one custom room session."],
  ["team-room-vibe-card","Team Room Vibe Card",16000,"room_creation","Unlock supported team-based objectives and team settings inside one custom room session."],
  ["social-room-vibe-card","Social Room Vibe Card",12000,"room_creation","Unlock supported social, party and cooperative activities inside one custom room session."],
  ["sports-room-vibe-card","Sports Room Vibe Card",18000,"room_creation","Unlock supported sports-style rules and objectives inside one custom room session."],
  ["race-room-vibe-card","Race Room Vibe Card",18000,"room_creation","Unlock supported racing-style routes, checkpoints and session rules inside one custom room session."],
  ["puzzle-room-vibe-card","Puzzle Room Vibe Card",14000,"room_creation","Unlock supported puzzle and logic objectives inside one custom room session."],
  ["obstacle-room-vibe-card","Obstacle Room Vibe Card",15000,"room_creation","Unlock supported obstacle and movement challenges inside one custom room session."],
  ["room-theme-expansion-card","Room Theme Expansion Card",9000,"room_creation","Unlock additional approved visual environment themes for one custom room session."],
  ["room-session-extension-card","Room Session Extension Card",7000,"room_creation","Extend the allowed duration of one custom room session when supported by the room service."],

  ["tournament-entry-card","Tournament Entry Card",5000,"tournaments","Redeem one entry into an eligible tournament. Each event displays its entry requirements."],
  ["open-cup-entry-card","Open Cup Entry Card",3500,"tournaments","Enter one eligible open cup."],
  ["ranked-cup-entry-card","Ranked Cup Entry Card",6500,"tournaments","Enter one eligible ranked cup; rank rules still apply."],
  ["duo-cup-entry-card","Duo Cup Entry Card",4500,"tournaments","Enter one eligible duo tournament with a teammate."],
  ["squad-cup-entry-card","Squad Cup Entry Card",8000,"tournaments","Enter one eligible squad tournament."],
  ["weekend-event-entry-card","Weekend Event Entry Card",3000,"tournaments","Enter one eligible weekend event."],
  ["community-cup-entry-card","Community Cup Entry Card",2500,"tournaments","Enter one eligible community cup."],
  ["season-finals-entry-card","Season Finals Entry Card",12000,"tournaments","Enter season finals when qualification requirements are met.","Legendary"],
  ["creator-cup-entry-card","Creator Cup Entry Card",7000,"tournaments","Enter one eligible creator-hosted cup."],
  ["champion-showcase-entry-card","Champion Showcase Entry Card",15000,"tournaments","Enter a champion showcase event when invited or qualified.","Supreme Legendary"],

  ["rename-style-card","Name Style Card",2200,"identity","Unlock an additional display-name styling option."],
  ["name-colour-card","Name Colour Card",1800,"identity","Unlock an additional name colour."],
  ["profile-title-card","Profile Title Card",2600,"identity","Unlock one profile title."],
  ["signature-card","Signature Card",1500,"identity","Save a custom profile signature."],
  ["profile-badge-card","Profile Badge Card",2800,"identity","Unlock one profile badge."],
  ["player-intro-card","Player Intro Card",3500,"identity","Unlock a profile introduction animation."],
  ["profile-theme-card","Profile Theme Card",3000,"identity","Unlock one profile theme."],
  ["showcase-slot-card","Showcase Slot Card",4000,"identity","Add one featured item slot to your profile."],
  ["achievement-display-card","Achievement Display Card",3200,"identity","Feature another earned achievement on your profile."],
  ["name-card-plus","Name Card Plus",6500,"identity","Receive two display-name change cards."],

  ["avatar-outfit-card","Avatar Outfit Card",5000,"customization","Unlock one original avatar outfit."],
  ["avatar-colour-card","Avatar Colour Card",1800,"customization","Unlock an additional avatar colour palette."],
  ["emote-card","Emote Card",2400,"customization","Unlock one lobby emote."],
  ["victory-pose-card","Victory Pose Card",3000,"customization","Unlock one victory-screen pose."],
  ["lobby-animation-card","Lobby Animation Card",3500,"customization","Unlock one lobby animation."],
  ["nameplate-card","Nameplate Card",2200,"customization","Unlock one profile nameplate."],
  ["room-theme-card","Room Theme Card",4000,"customization","Unlock one private-room visual theme."],
  ["loading-screen-card","Loading Screen Card",2600,"customization","Unlock one loading-screen theme."],
  ["profile-effect-card","Profile Effect Card",3200,"customization","Unlock one profile visual effect."],
  ["collection-display-card","Collection Display Card",2800,"customization","Unlock another collection display layout."],

  ["blueprint-library-card","Blueprint Library Card",7000,"creation","Add one saved blueprint library slot."],
  ["template-pack-card","Template Pack Card",4500,"creation","Unlock an original creator template pack."],
  ["scene-layout-card","Scene Layout Card",3000,"creation","Save another scene layout preset."],
  ["creator-export-card","Creator Export Card",5000,"creation","Unlock an additional project export slot."],
  ["sound-library-card","Sound Library Card",4000,"creation","Unlock an original sound-effect collection."],
  ["animation-preset-card","Animation Preset Card",4200,"creation","Unlock an original animation preset pack."],
  ["character-slot-card","Character Slot Card",9000,"creation","Add one saved original character slot."],
  ["map-draft-slot-card","Map Draft Slot Card",8500,"creation","Add one saved map draft slot."],
  ["collaboration-slot-card","Collaboration Slot Card",7500,"creation","Add one creator collaboration workspace slot."],
  ["project-archive-card","Project Archive Card",6000,"creation","Add one archived project slot."],

  ["private-world-slot-card","Private World Slot Card",12000,"worlds","Add one private world slot."],
  ["world-theme-card","World Theme Card",4500,"worlds","Unlock an original world visual theme."],
  ["world-weather-card","World Weather Card",3800,"worlds","Unlock an additional visual weather preset."],
  ["world-time-card","World Time Card",2600,"worlds","Unlock an additional world time-of-day preset."],
  ["world-prop-pack-card","World Prop Pack Card",5000,"worlds","Unlock a pack of original decorative props."],
  ["world-portal-card","World Portal Card",7000,"worlds","Add a portal link between two owned worlds."],
  ["world-visit-card","World Visit Card",1800,"worlds","Save another community world to your visit list."],
  ["world-publish-card","World Publish Card",5500,"worlds","Unlock one additional world publishing slot."],
  ["world-backup-card","World Backup Card",3000,"worlds","Create one extra manual world backup."],
  ["world-showcase-card","World Showcase Card",4200,"worlds","Feature one of your worlds in your profile showcase."],

  ["friend-slot-card","Friend Slot Card",5000,"social","Add one friend-list capacity slot."],
  ["club-creation-card","Club Creation Card",9000,"social","Unlock one player club creation slot."],
  ["club-banner-card","Club Banner Card",3000,"social","Unlock one club banner design."],
  ["club-room-card","Club Room Card",6000,"social","Unlock one private club room theme."],
  ["group-event-card","Group Event Card",4500,"social","Create one additional community group event."],
  ["team-preset-card","Team Preset Card",2500,"social","Save another team lineup preset."],
  ["invite-design-card","Invite Design Card",1800,"social","Unlock another room invitation design."],
  ["community-board-card","Community Board Card",3500,"social","Add one community showcase post slot."],
  ["mentor-session-card","Mentor Session Card",4000,"social","Schedule one eligible community learning session."],
  ["club-showcase-card","Club Showcase Card",5500,"social","Feature your club in a profile showcase slot."],

  ["control-profile-card","Control Profile Card",1800,"convenience","Save another control profile."],
  ["audio-profile-card","Audio Profile Card",1600,"convenience","Save another audio preference profile."],
  ["accessibility-preset-card","Accessibility Preset Card",2200,"convenience","Save another accessibility settings preset."],
  ["camera-preset-card","Camera Preset Card",2400,"convenience","Save another camera preference preset."],
  ["notification-filter-card","Notification Filter Card",1500,"convenience","Save another notification filter."],
  ["replay-bookmark-card","Replay Bookmark Card",1200,"convenience","Save more replay bookmarks."],
  ["match-history-card","Match History Card",3000,"convenience","Extend your personal match-history archive."],
  ["loadout-preset-card","Loadout Preset Card",2800,"convenience","Save another cosmetic and settings preset."],
  ["room-preset-card","Room Preset Card",3500,"convenience","Save another private-room settings preset."],
  ["language-pack-card","Language Pack Card",2000,"convenience","Unlock an additional supported interface language pack."],

  ["season-pass-entry-card","Season Pass Entry Card",10000,"events","Enter one eligible seasonal community event."],
  ["anniversary-event-card","Anniversary Event Card",6000,"events","Enter one anniversary event."],
  ["festival-event-card","Festival Event Card",4500,"events","Enter one eligible festival event."],
  ["creator-week-card","Creator Week Card",5000,"events","Enter one creator-week activity."],
  ["community-quest-card","Community Quest Card",2500,"events","Unlock one additional community quest track."],
  ["showcase-event-card","Showcase Event Card",3500,"events","Enter one eligible creator showcase."],
  ["seasonal-world-card","Seasonal World Card",4000,"events","Unlock one seasonal world theme."],
  ["team-challenge-card","Team Challenge Card",3000,"events","Enter one additional team challenge event."],
  ["returning-player-card","Returning Player Card",2000,"events","Unlock a returning-player activity track."],
  ["grand-finale-entry-card","Grand Finale Entry Card",18000,"events","Enter an eligible grand-finale event when qualified.","Supreme Legendary"]
];

const nameCard: StoreCard = {
  id: "name-card",
  name: "Name Card",
  price: 5000,
  category: "identity",
  description: "Change your public player name without changing your login or progress.",
  benefit: "One display-name change.",
  status: "available",
  purchaseRoute: "/profile/name-card/purchase"
};

export const HACKACOINS_CARD_CATALOG: readonly StoreCard[] = [
  nameCard,
  ...plannedCards.map(([id, name, price, category, benefit, requiredRank]) => ({
    id: id.trim(),
    name,
    price,
    category,
    description: benefit,
    benefit,
    ...(requiredRank ? { requiredRank } : {}),
    status: "coming_soon" as const
  }))
];

export function listStoreCards(): StoreCard[] {
  return HACKACOINS_CARD_CATALOG.map(card => ({ ...card }));
}
