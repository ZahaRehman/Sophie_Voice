import { getClaimDetails } from './storage';
import type { ClaimDetails } from '@/types/claim-details';

export interface ClaimProgress {
  total: number;
  completed: number;
  percentage: number;
  statusText: string;
}

export function calculateClaimProgress(): ClaimProgress {
  const claimDetails = getClaimDetails();

  // Handle edge case: no claim details
  if (!claimDetails || !claimDetails.items || claimDetails.items.length === 0) {
    return {
      total: 0,
      completed: 0,
      percentage: 0,
      statusText: claimDetails ? "No items to process" : "Loading claim data...",
    };
  }

  const total = claimDetails.items.length;

  // Count items that have at least one approved evidence
  const completed = claimDetails.items.filter((item) => {
    if (!item.evidence || item.evidence.length === 0) {
      return false;
    }
    // Item is considered complete if it has at least one approved evidence
    return item.evidence.some((evidence) => evidence.auditStatus === 'approved');
  }).length;

  // Calculate percentage (rounded to whole number)
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  // Determine status text
  let statusText: string;
  if (completed === 0) {
    statusText = "Getting started";
  } else if (completed < total) {
    statusText = "In progress";
  } else {
    statusText = "All items verified";
  }

  return {
    total,
    completed,
    percentage,
    statusText,
  };
}
