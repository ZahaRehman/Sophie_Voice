// Evidence Types
export interface Evidence {
  id: number;
  claimItemId: number;
  evidenceType: 'photo' | 'document' | 'video' | 'receipt' | 'appraisal' | null;
  filePath: string | null;
  gcsUrl: string | null;
  vertexAiDocId: string | null;
  auditStatus: 'pending' | 'approved' | 'rejected' | 'manual_review' | 'error';
  auditResult: any | null;
  metadata: any;
  auditTimestamp: Date | null;
  signedUrl: string | null;  // Use this to display evidence files
  signedUrlExpiresAt: Date | null;
  createdAt: Date;
}

// Valuation Types
export interface Valuation {
  id: number;
  claimItemId: number;
  amount: number | null;
  status: 'pending' | 'approved' | 'rejected';
  notes: string | null;
  createdAt: Date;
  updatedAt: Date | null;
}

// Item Evaluation Types
export interface ItemEvaluation {
  id: number;
  claimItemId: number;
  evaluationStatus: 'pending' | 'in_progress' | 'approved' | 'rejected' | 'needs_review' | 'escalated';
  evaluationResult: string | null;
  evaluationCriteria: any;
  evaluatorId: string | null;
  evaluatorType: 'agent' | 'user' | 'system' | null;
  confidenceScore: number | null;
  reasoning: string | null;
  notes: string | null;
  metadata: any;
  createdAt: Date;
  updatedAt: Date | null;
  evaluatedAt: Date | null;
}

// Claim Item with Details
export interface ClaimItemDetails {
  id: number;
  itemNumber: number;
  category: string;
  description: string;
  estimatedValue: number | null;
  status: string;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date | null;
  evidence: Evidence[];
  valuations: Valuation[];
  evaluations: ItemEvaluation[];
}

// Conversation Message
export interface ConversationMessage {
  id: string;
  conversationId: string;
  messageType: 'user' | 'assistant' | 'admin_guidance' | 'system';
  content: string;
  timestampMs: number | null;
  createdAt: Date;
}

// Conversation with Messages
export interface ConversationDetails {
  id: string;
  claimId: string | null;
  elevenlabsConversationId: string | null;
  userName: string | null;
  agentId: string | null;
  status: 'active' | 'completed' | 'abandoned';
  summary: string | null;
  deviceId: string | null;
  startedAt: Date;
  endedAt: Date | null;
  messages: ConversationMessage[];
}

// Timeline Entry
export interface TimelineEntry {
  id: number;
  claimId: string;
  eventType: string;
  description: string | null;
  timestamp: Date;
  actorId: string | null;
  actorType: 'user' | 'agent' | 'system' | null;
  metadata: any;
}

// Main Claim Details Response
export interface ClaimDetails {
  id: number;
  claimId: string;
  userId: string | null;
  claimantName: string | null;
  claimantEmail: string | null;
  insurerName: string | null;
  policyNumber: string | null;
  items: ClaimItemDetails[];
  status: string;
  summary: string | null;
  isDemo: boolean | null;
  createdAt: Date;
  updatedAt: Date | null;
  conversations: ConversationDetails[];
  timeline: TimelineEntry[];
}

