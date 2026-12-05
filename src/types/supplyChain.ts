/**
 * Core domain types for the MedLink supply-chain intelligence platform.
 */

export type RiskLevel = 'critical' | 'warning' | 'optimal' | 'surplus';

export type ExpiryTier = '30d' | '60d' | '90d' | 'safe';

export type WorkspaceTabId =
  | 'overview'
  | 'expiry'
  | 'redistribution'
  | 'procurement'
  | 'intelligence';

export interface Facility {
  id: string;
  code: string;
  name: string;
  displayName: string;
  facilityType: string;
  region: string;
  coldChainCapable: boolean;
}

export interface FacilityRoute {
  fromId: string;
  toId: string;
  distanceKm: number;
  transitHours: number;
}

export interface MedicineCatalogItem {
  id: string;
  benchmarkCode: string;
  clinicalName: string;
  displayName: string;
  category: string;
  unitLabel: string;
  unitCostUsd: number;
  coldChainRequired: boolean;
}

export interface InventoryRecord {
  id: string;
  facilityId: string;
  medicineId: string;
  batchNumber: string;
  currentStock: number;
  dailyConsumption: number;
  minSafetyStock: number;
  expiryDays: number;
  leadTimeDays: number;
  lastUpdatedIso: string;
}

export interface SimulationConfig {
  /** Percentage surge applied to baseline daily consumption (0 to 150). */
  demandSurgePercent: number;
  /** Additional days added to supplier replenishment lead times (-3 to +14). */
  leadTimeShiftDays: number;
  /** Maximum inter-facility transit distance allowed for redistribution (km). */
  maxTransferDistanceKm: number;
}

export interface AnalyzedInventoryItem extends InventoryRecord {
  facility: Facility;
  medicine: MedicineCatalogItem;
  effectiveDailyBurn: number;
  daysToStockout: number;
  riskLevel: RiskLevel;
  expiryTier: ExpiryTier;
  projectedConsumedBeforeExpiry: number;
  projectedExpiryWasteUnits: number;
  transferableSurplusUnits: number;
  targetStockUnits: number;
  deficitUnits: number;
}

export interface TransferProposal {
  id: string;
  medicineId: string;
  medicineDisplayName: string;
  donorRecordId: string;
  donorFacilityId: string;
  donorFacilityName: string;
  donorBatchNumber: string;
  recipientRecordId: string;
  recipientFacilityId: string;
  recipientFacilityName: string;
  recommendedUnits: number;
  donorStockBefore: number;
  donorStockAfter: number;
  donorSafetyStock: number;
  recipientStockBefore: number;
  recipientStockAfter: number;
  recipientDaysBefore: number;
  recipientDaysAfter: number;
  donorExpiryDays: number;
  expiryUnitsSaved: number;
  distanceKm: number;
  transitHours: number;
  priorityScore: number;
  rationale: string;
}

export interface ApprovedTransferLog {
  id: string;
  approvedAtIso: string;
  medicineDisplayName: string;
  donorFacilityName: string;
  recipientFacilityName: string;
  unitsTransferred: number;
  expiryUnitsSaved: number;
  authorizedBy: string;
}

export interface ProcurementRecommendation {
  id: string;
  facilityId: string;
  facilityName: string;
  medicineId: string;
  medicineDisplayName: string;
  currentStock: number;
  effectiveDailyBurn: number;
  effectiveLeadTimeDays: number;
  reorderPointUnits: number;
  netProjectedAfterTransfers: number;
  recommendedOrderUnits: number;
  estimatedCostUsd: number;
  urgency: 'immediate' | 'scheduled' | 'adequate';
  rationale: string;
}

export interface ExplainableDecision {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  medicineDisplayName: string;
  affectedFacilities: string[];
  whyHappening: string;
  recommendedAction: string;
  expectedImpact: string;
  relatedProposalId?: string;
}

export interface NetworkSummaryMetrics {
  totalSkusTracked: number;
  totalUnitsInNetwork: number;
  criticalCount: number;
  warningCount: number;
  expiryRiskBatchCount: number;
  totalUnitsAtExpiryRisk: number;
  activeTransferProposals: number;
  pendingReorderCount: number;
}

export interface InventoryFormInput {
  facilityId: string;
  medicineId: string;
  batchNumber: string;
  currentStock: number;
  dailyConsumption: number;
  minSafetyStock: number;
  expiryDays: number;
  leadTimeDays: number;
}

export interface BriefingRequestPayload {
  summary: NetworkSummaryMetrics;
  simulation: SimulationConfig;
  topDecisions: Array<{
    severity: string;
    title: string;
    whyHappening: string;
    recommendedAction: string;
    expectedImpact: string;
  }>;
  topTransfers: Array<{
    medicineDisplayName: string;
    donorFacilityName: string;
    recipientFacilityName: string;
    recommendedUnits: number;
    expiryUnitsSaved: number;
    distanceKm: number;
  }>;
}

export interface BriefingResponsePayload {
  executiveSummary: string;
  priorityActions: string[];
  riskWatchout: string;
  generatedAtIso: string;
  model: string;
}
