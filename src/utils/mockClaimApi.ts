// Centralized mock API - Single source of truth for all claim data

export interface ClaimItem {
  id: number;
  name: string;
  brand?: string;
  description?: string;
  status: "" | "lost" | "stolen";
  lossDate?: string;
  evidenceNeeded?: string[];
  evidenceCollected?: string[];
}

export interface SessionSummary {
  session_id: string;
  started_at: string;
  ended_at: string;
  summary: string;
  items_discussed: string[];
  evidence_collected: string[];
}

export interface ConversationMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface ClaimData {
  claimId: string;
  insurer: string;
  claimant: {
    fullName: string;
    firstName: string;
    lastName: string;
    city: string;
  };
  incident: {
    lossDate: string; // ISO date string
    reportedDate: string; // ISO date string
    lossCity: string;
  };
  items: ClaimItem[];
  conversation_history: ConversationMessage[];
  session_summaries: SessionSummary[];
}

// Mock database of claims
const MOCK_CLAIMS_DB: Record<string, ClaimData> = {
  "PHX-2024-001": {
    claimId: "PHX-2025-1511",
    insurer: "Sun corp",
    claimant: {
      fullName: "John Doe",
      firstName: "John",
      lastName: "Doe",
      city: "Sydney",
    },
    incident: {
      lossDate: "2025-01-15",
      reportedDate: "2025-01-17",
      lossCity: "Sydney",
    },
    items: [
      {
        id: 1,
        name: "Gold necklace",
        brand: "Tiffany & Co",
        description: "Fine curb chain",
        status: "stolen",
        lossDate: "2025-01-15",
        evidenceNeeded: ["purchase_proof", "ownership_photo", "witness_statement"],
        evidenceCollected: [],
      },
    ],
    conversation_history: [],
    session_summaries: [],
  },
};

/**
 * Fetches claim data from the mock database
 * This simulates a backend API call
 * @param claimId - The claim ID to fetch
 * @returns Promise resolving to claim data
 */
export async function fetchClaimData(claimId: string): Promise<ClaimData> {
  // Simulate network latency
  await new Promise((resolve) => setTimeout(resolve, 300));

  const claimData = MOCK_CLAIMS_DB[claimId];

  if (!claimData) {
    // Return a default claim for unknown IDs
    console.warn(`Claim ${claimId} not found in mock DB, returning default`);
    return {
      claimId,
      insurer: "Unknown Insurer",
      claimant: {
        fullName: "Unknown Customer",
        firstName: "Unknown",
        lastName: "Customer",
        city: "Unknown",
      },
      incident: {
        lossDate: new Date().toISOString().split("T")[0],
        reportedDate: new Date().toISOString().split("T")[0],
        lossCity: "Unknown",
      },
      items: [
        {
          id: 1,
          name: "Unknown Item",
          status: "",
          evidenceNeeded: [],
          evidenceCollected: [],
        },
      ],
      conversation_history: [],
      session_summaries: [],
    };
  }

  return claimData;
}

/**
 * Helper to add a new claim to the mock database (useful for testing)
 */
export function addMockClaim(claimData: ClaimData): void {
  MOCK_CLAIMS_DB[claimData.claimId] = claimData;
}
