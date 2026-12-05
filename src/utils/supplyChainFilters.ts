import type {
  AnalyzedInventoryItem,
  ExplainableDecision,
  Facility,
  ProcurementRecommendation,
  RiskLevel,
  TransferProposal,
} from '../types/supplyChain';

/**
 * Checks whether a normalized search query appears in any provided text fields.
 */
function matchesSearchQuery(normalizedQuery: string, fields: string[]): boolean {
  if (!normalizedQuery) {
    return true;
  }
  return fields.join(' ').toLowerCase().includes(normalizedQuery);
}

/**
 * Filters analyzed inventory items by facility and debounced search query.
 */
export function filterByFacilityAndSearch(
  items: AnalyzedInventoryItem[],
  facilityId: string,
  searchQuery: string,
): AnalyzedInventoryItem[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  return items.filter((item) => {
    if (facilityId !== 'all' && item.facilityId !== facilityId) {
      return false;
    }
    return matchesSearchQuery(normalizedQuery, [
      item.medicine.displayName,
      item.medicine.category,
      item.batchNumber,
      item.facility.displayName,
    ]);
  });
}

/**
 * Filters facility/search-scoped inventory items by stockout risk classification.
 */
export function filterByRiskLevel(
  items: AnalyzedInventoryItem[],
  riskLevel: RiskLevel | 'all',
): AnalyzedInventoryItem[] {
  if (riskLevel === 'all') {
    return items;
  }
  return items.filter((item) => item.riskLevel === riskLevel);
}

/**
 * Filters redistribution proposals matching a facility (as donor or recipient) and search query.
 */
export function filterTransferProposals(
  proposals: TransferProposal[],
  facilityId: string,
  searchQuery: string,
): TransferProposal[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  return proposals.filter((proposal) => {
    if (
      facilityId !== 'all' &&
      proposal.donorFacilityId !== facilityId &&
      proposal.recipientFacilityId !== facilityId
    ) {
      return false;
    }
    return matchesSearchQuery(normalizedQuery, [
      proposal.medicineDisplayName,
      proposal.donorFacilityName,
      proposal.recipientFacilityName,
      proposal.donorBatchNumber,
    ]);
  });
}

/**
 * Filters procurement recommendations by facility and search query.
 */
export function filterProcurementPlans(
  plans: ProcurementRecommendation[],
  facilityId: string,
  searchQuery: string,
): ProcurementRecommendation[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  return plans.filter((plan) => {
    if (facilityId !== 'all' && plan.facilityId !== facilityId) {
      return false;
    }
    return matchesSearchQuery(normalizedQuery, [plan.medicineDisplayName, plan.facilityName]);
  });
}

/**
 * Filters explainable AI decisions by affected facility and search query.
 */
export function filterExplainableDecisions(
  decisions: ExplainableDecision[],
  facilities: Facility[],
  facilityId: string,
  searchQuery: string,
): ExplainableDecision[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const facilityName =
    facilityId === 'all'
      ? null
      : (facilities.find((f) => f.id === facilityId)?.displayName ?? null);

  return decisions.filter((decision) => {
    if (facilityName && !decision.affectedFacilities.includes(facilityName)) {
      return false;
    }
    return matchesSearchQuery(normalizedQuery, [
      decision.title,
      decision.medicineDisplayName,
      ...decision.affectedFacilities,
    ]);
  });
}
