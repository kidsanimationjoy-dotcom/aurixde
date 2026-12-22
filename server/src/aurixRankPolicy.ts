import type { CreationKind } from "./creationContract.js";
import type { AurixRank } from "./aurixEvolution.js";

export interface AurixRankPolicy {
  rank: AurixRank;
  level: number;
  canDesignCharacters: boolean;
  maxCharacterCosmeticTraits: number;
  canDesignEnvironments: boolean;
  canDesignUi: boolean;
  canDesignNoncombatInteractions: boolean;
  canCreateGraphicsProfiles: boolean;
  canDraftCode: boolean;
  maxCodePreviewChars: number;
  canPlanMultiStepRoomBuilds: boolean;
  canCreateReusableRoomTemplates: boolean;
  canRunGeneratedCode: false;
  canChangeGlobalGameRules: false;
}

const POLICIES: readonly AurixRankPolicy[] = [
  { rank: "Spark", level: 1, canDesignCharacters: true, maxCharacterCosmeticTraits: 3, canDesignEnvironments: true, canDesignUi: false, canDesignNoncombatInteractions: false, canCreateGraphicsProfiles: false, canDraftCode: false, maxCodePreviewChars: 0, canPlanMultiStepRoomBuilds: false, canCreateReusableRoomTemplates: false, canRunGeneratedCode: false, canChangeGlobalGameRules: false },
  { rank: "Builder", level: 2, canDesignCharacters: true, maxCharacterCosmeticTraits: 5, canDesignEnvironments: true, canDesignUi: false, canDesignNoncombatInteractions: false, canCreateGraphicsProfiles: false, canDraftCode: false, maxCodePreviewChars: 0, canPlanMultiStepRoomBuilds: false, canCreateReusableRoomTemplates: false, canRunGeneratedCode: false, canChangeGlobalGameRules: false },
  { rank: "Developer", level: 3, canDesignCharacters: true, maxCharacterCosmeticTraits: 7, canDesignEnvironments: true, canDesignUi: true, canDesignNoncombatInteractions: true, canCreateGraphicsProfiles: false, canDraftCode: false, maxCodePreviewChars: 0, canPlanMultiStepRoomBuilds: false, canCreateReusableRoomTemplates: false, canRunGeneratedCode: false, canChangeGlobalGameRules: false },
  { rank: "Architect", level: 4, canDesignCharacters: true, maxCharacterCosmeticTraits: 9, canDesignEnvironments: true, canDesignUi: true, canDesignNoncombatInteractions: true, canCreateGraphicsProfiles: true, canDraftCode: true, maxCodePreviewChars: 2000, canPlanMultiStepRoomBuilds: false, canCreateReusableRoomTemplates: false, canRunGeneratedCode: false, canChangeGlobalGameRules: false },
  { rank: "Innovator", level: 5, canDesignCharacters: true, maxCharacterCosmeticTraits: 10, canDesignEnvironments: true, canDesignUi: true, canDesignNoncombatInteractions: true, canCreateGraphicsProfiles: true, canDraftCode: true, maxCodePreviewChars: 4000, canPlanMultiStepRoomBuilds: true, canCreateReusableRoomTemplates: false, canRunGeneratedCode: false, canChangeGlobalGameRules: false },
  { rank: "Heroic", level: 6, canDesignCharacters: true, maxCharacterCosmeticTraits: 11, canDesignEnvironments: true, canDesignUi: true, canDesignNoncombatInteractions: true, canCreateGraphicsProfiles: true, canDraftCode: true, maxCodePreviewChars: 6000, canPlanMultiStepRoomBuilds: true, canCreateReusableRoomTemplates: false, canRunGeneratedCode: false, canChangeGlobalGameRules: false },
  { rank: "Elite Heroic", level: 7, canDesignCharacters: true, maxCharacterCosmeticTraits: 12, canDesignEnvironments: true, canDesignUi: true, canDesignNoncombatInteractions: true, canCreateGraphicsProfiles: true, canDraftCode: true, maxCodePreviewChars: 8000, canPlanMultiStepRoomBuilds: true, canCreateReusableRoomTemplates: true, canRunGeneratedCode: false, canChangeGlobalGameRules: false },
  { rank: "Legendary", level: 8, canDesignCharacters: true, maxCharacterCosmeticTraits: 14, canDesignEnvironments: true, canDesignUi: true, canDesignNoncombatInteractions: true, canCreateGraphicsProfiles: true, canDraftCode: true, maxCodePreviewChars: 8000, canPlanMultiStepRoomBuilds: true, canCreateReusableRoomTemplates: true, canRunGeneratedCode: false, canChangeGlobalGameRules: false },
  { rank: "Supreme Legendary", level: 9, canDesignCharacters: true, maxCharacterCosmeticTraits: 16, canDesignEnvironments: true, canDesignUi: true, canDesignNoncombatInteractions: true, canCreateGraphicsProfiles: true, canDraftCode: true, maxCodePreviewChars: 8000, canPlanMultiStepRoomBuilds: true, canCreateReusableRoomTemplates: true, canRunGeneratedCode: false, canChangeGlobalGameRules: false }
] as const;

export function getAurixRankPolicy(rank: AurixRank): AurixRankPolicy {
  return { ...POLICIES.find(policy => policy.rank === rank)! };
}

export type AurixCreationPermission =
  | { allowed: true; policy: AurixRankPolicy }
  | { allowed: false; error: string; policy: AurixRankPolicy };

/** Rank permissions for proposals made inside one active game room only. */
export function authorizeAurixCreation(rank: AurixRank, kind: CreationKind, codeLength = 0, characterTraitCount = 0): AurixCreationPermission {
  const policy = getAurixRankPolicy(rank);
  const permissions: Record<CreationKind, boolean> = {
    character_appearance: policy.canDesignCharacters,
    peaceful_environment: policy.canDesignEnvironments,
    ui_component: policy.canDesignUi,
    noncombat_interaction: policy.canDesignNoncombatInteractions,
    graphics_profile: policy.canCreateGraphicsProfiles,
    code_preview: policy.canDraftCode,
    workspace_change: policy.canDraftCode
  };
  if (!permissions[kind]) {
    return { allowed: false, error: `The ${rank} rank has not unlocked ${kind.replaceAll("_", " ")} creation.`, policy };
  }
  if (kind === "character_appearance" && (!Number.isSafeInteger(characterTraitCount) || characterTraitCount < 1 || characterTraitCount > policy.maxCharacterCosmeticTraits)) {
    return { allowed: false, error: `The ${rank} rank allows character designs with 1–${policy.maxCharacterCosmeticTraits} cosmetic traits.`, policy };
  }
  if (kind === "code_preview" && (!Number.isSafeInteger(codeLength) || codeLength < 1 || codeLength > policy.maxCodePreviewChars)) {
    return { allowed: false, error: `The ${rank} rank allows code previews up to ${policy.maxCodePreviewChars} characters.`, policy };
  }
  return { allowed: true, policy };
}
