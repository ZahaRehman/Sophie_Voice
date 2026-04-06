// Claim items data for finalization phase
// This data can be used after the conversation is complete to show claim summary

export interface ClaimItem {
  id: number;
  name: string;
  completed?: boolean;
  icon?: string;
  evidenceNeeded?: string[];
  evidenceCollected?: string[];
  initialInfo?: string;
  evidenceCount?: number;
  evidenceTypes?: string[];
}

// Single item storyline (for simple claims)
export const singleItemClaimData: ClaimItem[] = [
  {
    id: 1,
    name: "Gold Necklace",
    completed: false,
    icon: "necklace",
    evidenceNeeded: ["purchase_proof", "ownership_photo", "witness_statement"],
    evidenceCollected: [],
    initialInfo: "photo (ownership_photo)",
    evidenceCount: 1,
    evidenceTypes: ["Photo"],
  },
];

// Multi-item storyline (for complex claims)
export const multiItemClaimData: ClaimItem[] = [
  {
    id: 1,
    name: "Gold Necklace",
    completed: false,
    icon: "necklace",
    evidenceNeeded: ["purchase_proof", "ownership_photo"],
    evidenceCollected: [],
    initialInfo: "photo (ownership_photo)",
    evidenceCount: 1,
    evidenceTypes: ["Photo"],
  },
  {
    id: 2,
    name: "Diamond Ring",
    completed: false,
    icon: "ring",
    evidenceNeeded: ["receipt", "ownership_photo"],
    evidenceCollected: [],
    initialInfo: "",
    evidenceCount: 0,
    evidenceTypes: [],
  },
  {
    id: 3,
    name: "Luxury Watch",
    completed: false,
    icon: "watch",
    evidenceNeeded: ["valuation_doc", "ownership_photo", "written_statement"],
    evidenceCollected: ["valuation_doc"],
    initialInfo: "valuation report (valuation_doc)",
    evidenceCount: 1,
    evidenceTypes: ["Valuation"],
  },
];

// Helper function to get items based on count
export const getClaimItems = (itemCount: number = 3): ClaimItem[] => {
  return itemCount === 1 ? singleItemClaimData : multiItemClaimData;
};
