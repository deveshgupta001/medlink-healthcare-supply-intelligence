import type {
  AnalyzedInventoryItem,
  BriefingResponsePayload,
  ExplainableDecision,
  ExpiryTier,
  Facility,
  FacilityRoute,
  InventoryRecord,
  MedicineCatalogItem,
  NetworkSummaryMetrics,
  ProcurementRecommendation,
  RiskLevel,
  SimulationConfig,
  TransferProposal,
} from '../types/supplyChain';
import {formatFacilityShortName} from './formatters';

const CRITICAL_DAYS_THRESHOLD = 7;
const WARNING_DAYS_THRESHOLD = 14;
const TARGET_RUNWAY_DAYS = 21;
const SURPLUS_RUNWAY_DAYS = 28;

/**
 * Calculates effective daily burn rate given baseline consumption and surge percentage.
 */
export function calculateEffectiveBurnRate(
  dailyConsumption: number,
  demandSurgePercent: number,
): number {
  const safeBase = Math.max(0.01, dailyConsumption);
  const multiplier = Math.max(0.1, 1 + demandSurgePercent / 100);
  return Math.round(safeBase * multiplier * 100) / 100;
}

/**
 * Computes exact days-to-stockout based on current stock and effective daily burn rate.
 */
export function calculateDaysToStockout(
  currentStock: number,
  effectiveDailyBurn: number,
): number {
  if (currentStock <= 0) {
    return 0;
  }
  const safeBurn = Math.max(0.01, effectiveDailyBurn);
  return Math.round((currentStock / safeBurn) * 10) / 10;
}

/**
 * Classifies inventory risk status from stockout runway and minimum safety buffer.
 */
export function classifyStockRisk(
  currentStock: number,
  minSafetyStock: number,
  daysToStockout: number,
): RiskLevel {
  if (daysToStockout < CRITICAL_DAYS_THRESHOLD || currentStock <= minSafetyStock * 0.6) {
    return 'critical';
  }
  if (daysToStockout < WARNING_DAYS_THRESHOLD || currentStock < minSafetyStock) {
    return 'warning';
  }
  if (daysToStockout >= SURPLUS_RUNWAY_DAYS && currentStock > minSafetyStock * 1.5) {
    return 'surplus';
  }
  return 'optimal';
}

/**
 * Categorizes expiry timeline into 30/60/90 day windows or safe horizon.
 */
export function classifyExpiryTier(expiryDays: number): ExpiryTier {
  if (expiryDays <= 30) {
    return '30d';
  }
  if (expiryDays <= 60) {
    return '60d';
  }
  if (expiryDays <= 90) {
    return '90d';
  }
  return 'safe';
}

/**
 * Projects how many units will remain unused at batch expiration.
 */
export function calculateProjectedExpiryWaste(
  currentStock: number,
  effectiveDailyBurn: number,
  expiryDays: number,
): {consumedBeforeExpiry: number; wasteUnits: number} {
  const consumedBeforeExpiry = Math.min(
    currentStock,
    Math.floor(effectiveDailyBurn * Math.max(0, expiryDays)),
  );
  const wasteUnits = Math.max(0, currentStock - consumedBeforeExpiry);
  return {consumedBeforeExpiry, wasteUnits};
}

/**
 * Enriches raw inventory records with predictive stockout, expiry, and surplus analytics.
 */
export function analyzeInventoryRecords(
  records: InventoryRecord[],
  facilities: Facility[],
  catalog: MedicineCatalogItem[],
  simulation: SimulationConfig,
): AnalyzedInventoryItem[] {
  const facilityMap = new Map(facilities.map((f) => [f.id, f]));
  const medicineMap = new Map(catalog.map((m) => [m.id, m]));

  return records
    .map((record) => {
      const facility = facilityMap.get(record.facilityId);
      const medicine = medicineMap.get(record.medicineId);
      if (!facility || !medicine) {
        return null;
      }

      const effectiveDailyBurn = calculateEffectiveBurnRate(
        record.dailyConsumption,
        simulation.demandSurgePercent,
      );
      const daysToStockout = calculateDaysToStockout(record.currentStock, effectiveDailyBurn);
      const riskLevel = classifyStockRisk(
        record.currentStock,
        record.minSafetyStock,
        daysToStockout,
      );
      const expiryTier = classifyExpiryTier(record.expiryDays);
      const {consumedBeforeExpiry, wasteUnits} = calculateProjectedExpiryWaste(
        record.currentStock,
        effectiveDailyBurn,
        record.expiryDays,
      );

      const targetStockUnits = Math.max(
        record.minSafetyStock,
        Math.ceil(effectiveDailyBurn * TARGET_RUNWAY_DAYS),
      );
      const deficitUnits = Math.max(0, targetStockUnits - record.currentStock);

      // Transferable surplus preserves at least safety stock + 14 days of local coverage
      const localReserve = Math.max(
        record.minSafetyStock,
        Math.ceil(effectiveDailyBurn * WARNING_DAYS_THRESHOLD),
      );
      const surplusAboveReserve = Math.max(0, record.currentStock - localReserve);

      // Prioritize transferring near-expiry excess even if local reserve is tight, while never breaching safety stock
      const hardFloorReserve = record.minSafetyStock;
      const expiryDrivenSurplus =
        expiryTier !== 'safe' && wasteUnits > 0
          ? Math.min(wasteUnits, Math.max(0, record.currentStock - hardFloorReserve))
          : 0;

      const transferableSurplusUnits = Math.max(surplusAboveReserve, expiryDrivenSurplus);

      return {
        ...record,
        facility,
        medicine,
        effectiveDailyBurn,
        daysToStockout,
        riskLevel,
        expiryTier,
        projectedConsumedBeforeExpiry: consumedBeforeExpiry,
        projectedExpiryWasteUnits: wasteUnits,
        transferableSurplusUnits,
        targetStockUnits,
        deficitUnits,
      };
    })
    .filter((item): item is AnalyzedInventoryItem => item !== null);
}

/**
 * Looks up transit route metadata between two facilities.
 */
function findRoute(
  fromId: string,
  toId: string,
  routes: FacilityRoute[],
): FacilityRoute | undefined {
  return routes.find((r) => r.fromId === fromId && r.toId === toId);
}

/**
 * Matches surplus/near-expiry donor facilities to shortage-facing recipients
 * subject to safety-stock floors, distance constraints, and expiry priority.
 */
export function generateRedistributionProposals(
  analyzedItems: AnalyzedInventoryItem[],
  routes: FacilityRoute[],
  simulation: SimulationConfig,
): TransferProposal[] {
  const proposals: TransferProposal[] = [];
  const itemsByMedicine = new Map<string, AnalyzedInventoryItem[]>();

  for (const item of analyzedItems) {
    const group = itemsByMedicine.get(item.medicineId) ?? [];
    group.push(item);
    itemsByMedicine.set(item.medicineId, group);
  }

  for (const [, group] of itemsByMedicine) {
    const recipients = group
      .filter((item) => item.riskLevel === 'critical' || item.riskLevel === 'warning')
      .sort((a, b) => a.daysToStockout - b.daysToStockout);

    const donors = group
      .filter((item) => item.transferableSurplusUnits > 0)
      .map((donor) => ({
        donor,
        remainingTransferable: donor.transferableSurplusUnits,
        remainingWastePool: donor.projectedExpiryWasteUnits,
      }))
      .sort((a, b) => {
        // Prioritize donors with near-expiry waste, then larger surplus
        if (b.remainingWastePool !== a.remainingWastePool) {
          return b.remainingWastePool - a.remainingWastePool;
        }
        return b.remainingTransferable - a.remainingTransferable;
      });

    for (const recipient of recipients) {
      let neededUnits = recipient.deficitUnits;
      if (neededUnits <= 0) {
        continue;
      }

      // Rank eligible donors for this specific recipient by expiry urgency and proximity
      const rankedDonors = donors
        .filter((d) => d.donor.facilityId !== recipient.facilityId && d.remainingTransferable > 0)
        .map((d) => {
          const route = findRoute(d.donor.facilityId, recipient.facilityId, routes);
          return {donorEntry: d, route};
        })
        .filter(
          (entry): entry is {donorEntry: (typeof donors)[number]; route: FacilityRoute} =>
            entry.route !== undefined && entry.route.distanceKm <= simulation.maxTransferDistanceKm,
        )
        .sort((a, b) => {
          const aHasExpiry = a.donorEntry.remainingWastePool > 0 ? 1 : 0;
          const bHasExpiry = b.donorEntry.remainingWastePool > 0 ? 1 : 0;
          if (bHasExpiry !== aHasExpiry) {
            return bHasExpiry - aHasExpiry;
          }
          return a.route.distanceKm - b.route.distanceKm;
        });

      for (const {donorEntry, route} of rankedDonors) {
        if (neededUnits <= 0) {
          break;
        }
        const donor = donorEntry.donor;
        const transferUnits = Math.min(neededUnits, donorEntry.remainingTransferable);
        if (transferUnits < 1) {
          continue;
        }

        const expiryUnitsSaved = Math.min(transferUnits, donorEntry.remainingWastePool);
        donorEntry.remainingTransferable -= transferUnits;
        donorEntry.remainingWastePool = Math.max(0, donorEntry.remainingWastePool - expiryUnitsSaved);
        neededUnits -= transferUnits;

        const donorStockAfter = donor.currentStock - transferUnits;
        const recipientStockAfter = recipient.currentStock + transferUnits;
        const recipientDaysAfter = calculateDaysToStockout(
          recipientStockAfter,
          recipient.effectiveDailyBurn,
        );

        const urgencyWeight = recipient.riskLevel === 'critical' ? 50 : 25;
        const expiryWeight = expiryUnitsSaved > 0 ? 30 : 0;
        const proximityWeight = Math.max(0, 20 - Math.round(route.distanceKm / 5));
        const priorityScore = Math.min(100, urgencyWeight + expiryWeight + proximityWeight);

        const expiryNote =
          expiryUnitsSaved > 0
            ? ` Reclaims ${expiryUnitsSaved} near-expiry units (${donor.expiryDays}d remaining) before wastage.`
            : '';

        proposals.push({
          id: `tx-${donor.id}-to-${recipient.id}`,
          medicineId: recipient.medicineId,
          medicineDisplayName: recipient.medicine.displayName,
          donorRecordId: donor.id,
          donorFacilityId: donor.facilityId,
          donorFacilityName: donor.facility.displayName,
          donorBatchNumber: donor.batchNumber,
          recipientRecordId: recipient.id,
          recipientFacilityId: recipient.facilityId,
          recipientFacilityName: recipient.facility.displayName,
          recommendedUnits: transferUnits,
          donorStockBefore: donor.currentStock,
          donorStockAfter,
          donorSafetyStock: donor.minSafetyStock,
          recipientStockBefore: recipient.currentStock,
          recipientStockAfter,
          recipientDaysBefore: recipient.daysToStockout,
          recipientDaysAfter,
          donorExpiryDays: donor.expiryDays,
          expiryUnitsSaved,
          distanceKm: route.distanceKm,
          transitHours: route.transitHours,
          priorityScore,
          rationale: `${recipient.facility.code} faces stockout in ${recipient.daysToStockout} days (${recipient.currentStock} units at ${recipient.effectiveDailyBurn}/day), while ${donor.facility.code} holds ${donor.currentStock} units above its ${donor.minSafetyStock}-unit safety floor.${expiryNote}`,
        });
      }
    }
  }

  return proposals.sort((a, b) => b.priorityScore - a.priorityScore);
}

/**
 * Calculates intelligent procurement / purchase order plans factoring in
 * incoming redistribution transfers, consumption trends, and lead times.
 */
export function generateProcurementPlans(
  analyzedItems: AnalyzedInventoryItem[],
  proposals: TransferProposal[],
  simulation: SimulationConfig,
): ProcurementRecommendation[] {
  const inboundByRecord = new Map<string, number>();
  const outboundByRecord = new Map<string, number>();

  for (const p of proposals) {
    inboundByRecord.set(
      p.recipientRecordId,
      (inboundByRecord.get(p.recipientRecordId) ?? 0) + p.recommendedUnits,
    );
    outboundByRecord.set(
      p.donorRecordId,
      (outboundByRecord.get(p.donorRecordId) ?? 0) + p.recommendedUnits,
    );
  }

  return analyzedItems
    .map((item) => {
      const effectiveLeadTimeDays = Math.max(1, item.leadTimeDays + simulation.leadTimeShiftDays);
      const inboundUnits = inboundByRecord.get(item.id) ?? 0;
      const outboundUnits = outboundByRecord.get(item.id) ?? 0;
      const netProjectedAfterTransfers = item.currentStock + inboundUnits - outboundUnits;

      const leadTimeDemand = Math.ceil(item.effectiveDailyBurn * effectiveLeadTimeDays);
      const reorderPointUnits = leadTimeDemand + item.minSafetyStock;
      const targetCycleStock =
        Math.ceil(item.effectiveDailyBurn * (effectiveLeadTimeDays + TARGET_RUNWAY_DAYS)) +
        item.minSafetyStock;

      const recommendedOrderUnits = Math.max(0, targetCycleStock - netProjectedAfterTransfers);

      let urgency: ProcurementRecommendation['urgency'] = 'adequate';
      if (netProjectedAfterTransfers <= leadTimeDemand) {
        urgency = 'immediate';
      } else if (netProjectedAfterTransfers <= reorderPointUnits) {
        urgency = 'scheduled';
      }

      const estimatedCostUsd = recommendedOrderUnits * item.medicine.unitCostUsd;
      const rationale =
        urgency === 'immediate'
          ? `Net stock after transfers (${netProjectedAfterTransfers} units) will not cover the ${effectiveLeadTimeDays}-day supplier lead time (${leadTimeDemand} units needed). Order ${recommendedOrderUnits} units immediately.`
          : urgency === 'scheduled'
            ? `Post-transfer stock (${netProjectedAfterTransfers} units) approaches the ${reorderPointUnits}-unit reorder point. Schedule replenishment of ${recommendedOrderUnits} units.`
            : `Stock covers lead-time demand and safety reserve (${netProjectedAfterTransfers} units projected). No immediate order needed.`;

      return {
        id: `po-${item.id}`,
        facilityId: item.facilityId,
        facilityName: item.facility.displayName,
        medicineId: item.medicineId,
        medicineDisplayName: item.medicine.displayName,
        currentStock: item.currentStock,
        effectiveDailyBurn: item.effectiveDailyBurn,
        effectiveLeadTimeDays,
        reorderPointUnits,
        netProjectedAfterTransfers,
        recommendedOrderUnits,
        estimatedCostUsd,
        urgency,
        rationale,
      };
    })
    .sort((a, b) => {
      const rank = {immediate: 0, scheduled: 1, adequate: 2};
      if (rank[a.urgency] !== rank[b.urgency]) {
        return rank[a.urgency] - rank[b.urgency];
      }
      return b.recommendedOrderUnits - a.recommendedOrderUnits;
    });
}

/**
 * Synthesizes human-readable Explainable AI decisions detailing root cause,
 * impacted facilities, and concrete mitigating actions.
 */
export function generateExplainableDecisions(
  analyzedItems: AnalyzedInventoryItem[],
  proposals: TransferProposal[],
  procurementPlans: ProcurementRecommendation[],
): ExplainableDecision[] {
  const decisions: ExplainableDecision[] = [];

  for (const proposal of proposals) {
    const severity: ExplainableDecision['severity'] =
      proposal.recipientDaysBefore < CRITICAL_DAYS_THRESHOLD ? 'critical' : 'warning';

    const donorShort = formatFacilityShortName(proposal.donorFacilityName);
    const recipientShort = formatFacilityShortName(proposal.recipientFacilityName);

    decisions.push({
      id: `dec-tx-${proposal.id}`,
      severity,
      title: `Rebalance ${proposal.medicineDisplayName} from ${donorShort} to ${recipientShort}`,
      medicineDisplayName: proposal.medicineDisplayName,
      affectedFacilities: [proposal.recipientFacilityName, proposal.donorFacilityName],
      whyHappening: `${proposal.recipientFacilityName} holds only ${proposal.recipientStockBefore} units (${proposal.recipientDaysBefore} days of runway), while ${proposal.donorFacilityName} has ${proposal.donorStockBefore} units${proposal.expiryUnitsSaved > 0 ? ` with ${proposal.donorExpiryDays} days to expiry` : ''}.`,
      recommendedAction: `Approve transfer of ${proposal.recommendedUnits} units across ${proposal.distanceKm} km (${proposal.transitHours}h transit).`,
      expectedImpact: `Extends ${recipientShort} runway from ${proposal.recipientDaysBefore}d to ${proposal.recipientDaysAfter}d${proposal.expiryUnitsSaved > 0 ? ` and prevents ${proposal.expiryUnitsSaved} units of expiry waste` : ''}.`,
      relatedProposalId: proposal.id,
    });
  }

  for (const po of procurementPlans.filter((p) => p.urgency === 'immediate')) {
    decisions.push({
      id: `dec-po-${po.id}`,
      severity: 'critical',
      title: `Urgent Procurement Required: ${po.medicineDisplayName} at ${formatFacilityShortName(po.facilityName)}`,
      medicineDisplayName: po.medicineDisplayName,
      affectedFacilities: [po.facilityName],
      whyHappening: `Network redistribution cannot fully close the deficit; post-transfer stock (${po.netProjectedAfterTransfers} units) falls below the ${po.effectiveLeadTimeDays}-day supplier lead-time demand at ${po.effectiveDailyBurn} units/day.`,
      recommendedAction: `Issue emergency purchase order for ${po.recommendedOrderUnits} units (est. $${po.estimatedCostUsd.toLocaleString()}).`,
      expectedImpact: `Restores safety stock buffer and eliminates stockout gap across the ${po.effectiveLeadTimeDays}-day replenishment window.`,
    });
  }

  for (const item of analyzedItems.filter(
    (i) => i.expiryTier !== 'safe' && i.projectedExpiryWasteUnits > 0,
  )) {
    const coveredByProposal = proposals
      .filter((p) => p.donorRecordId === item.id)
      .reduce((sum, p) => sum + p.expiryUnitsSaved, 0);
    const remainingWaste = Math.max(0, item.projectedExpiryWasteUnits - coveredByProposal);

    if (remainingWaste > 0) {
      decisions.push({
        id: `dec-exp-${item.id}`,
        severity: item.expiryTier === '30d' ? 'critical' : 'warning',
        title: `Expiry Wastage Alert: ${item.medicine.displayName} (${item.batchNumber})`,
        medicineDisplayName: item.medicine.displayName,
        affectedFacilities: [item.facility.displayName],
        whyHappening: `Batch ${item.batchNumber} expires in ${item.expiryDays} days, and local consumption (${item.effectiveDailyBurn}/day) will leave ${remainingWaste} units unconsumed after planned transfers.`,
        recommendedAction: `Enforce FEFO (First-Expired, First-Out) dispensing priority at ${item.facility.code} and flag regional clinics for secondary allocation.`,
        expectedImpact: `Protects up to ${remainingWaste} units ($${(remainingWaste * item.medicine.unitCostUsd).toLocaleString()} value) from clinical wastage.`,
      });
    }
  }

  return decisions.sort((a, b) => {
    const weight = {critical: 0, warning: 1, info: 2};
    return weight[a.severity] - weight[b.severity];
  });
}

/**
 * Computes top-level network KPI metrics from analyzed inventory and plans.
 */
export function computeNetworkSummary(
  analyzedItems: AnalyzedInventoryItem[],
  proposals: TransferProposal[],
  procurementPlans: ProcurementRecommendation[],
): NetworkSummaryMetrics {
  return {
    totalSkusTracked: analyzedItems.length,
    totalUnitsInNetwork: analyzedItems.reduce((sum, i) => sum + i.currentStock, 0),
    criticalCount: analyzedItems.filter((i) => i.riskLevel === 'critical').length,
    warningCount: analyzedItems.filter((i) => i.riskLevel === 'warning').length,
    expiryRiskBatchCount: analyzedItems.filter(
      (i) => i.expiryTier !== 'safe' && i.projectedExpiryWasteUnits > 0,
    ).length,
    totalUnitsAtExpiryRisk: analyzedItems.reduce(
      (sum, i) => sum + (i.expiryTier !== 'safe' ? i.projectedExpiryWasteUnits : 0),
      0,
    ),
    activeTransferProposals: proposals.length,
    pendingReorderCount: procurementPlans.filter((p) => p.urgency !== 'adequate').length,
  };
}

/**
 * Applies an approved transfer proposal atomically to inventory records.
 */
export function applyTransferApproval(
  records: InventoryRecord[],
  proposal: TransferProposal,
): InventoryRecord[] {
  const nowIso = new Date().toISOString();
  return records.map((record) => {
    if (record.id === proposal.donorRecordId) {
      const nextStock = Math.max(0, record.currentStock - proposal.recommendedUnits);
      return {
        ...record,
        currentStock: nextStock,
        lastUpdatedIso: nowIso,
      };
    }
    if (record.id === proposal.recipientRecordId) {
      return {
        ...record,
        currentStock: record.currentStock + proposal.recommendedUnits,
        lastUpdatedIso: nowIso,
      };
    }
    return record;
  });
}

/**
 * Generates an intelligent, deterministic executive supply-chain briefing
 * directly from live inventory, stockout, expiry, and redistribution metrics.
 * Used for zero-latency initialization and seamless static-host fallback.
 */
export function generateDeterministicBriefing(
  summary: NetworkSummaryMetrics,
  simulation: SimulationConfig,
  decisions: ExplainableDecision[],
  proposals: TransferProposal[],
): BriefingResponsePayload {
  const totalReclaimableExpiry = proposals.reduce((sum, p) => sum + p.expiryUnitsSaved, 0);
  const surgeActive = simulation.demandSurgePercent > 0;
  const leadShiftActive = simulation.leadTimeShiftDays !== 0;

  const scenarioContext = surgeActive || leadShiftActive
    ? ` Under active simulation parameters (${surgeActive ? `+${simulation.demandSurgePercent}% demand surge` : 'baseline demand'}${leadShiftActive ? `, ${simulation.leadTimeShiftDays >= 0 ? `+${simulation.leadTimeShiftDays}` : simulation.leadTimeShiftDays}d supplier lead-time shift` : ''}),`
    : ' Across the regional pharmacy network,';

  const executiveSummary =
    summary.criticalCount > 0 || summary.activeTransferProposals > 0
      ? `${scenarioContext.trim()} ${summary.criticalCount} critical stockout alert${summary.criticalCount === 1 ? '' : 's'} and ${summary.warningCount} warning batch${summary.warningCount === 1 ? '' : 'es'} require intervention across ${summary.totalSkusTracked} monitored facility SKUs (${summary.totalUnitsInNetwork.toLocaleString()} total units). Smart redistribution matches ${summary.activeTransferProposals} inter-facility transfer${summary.activeTransferProposals === 1 ? '' : 's'} that reclaim ${totalReclaimableExpiry} near-expiry units while stabilizing high-risk facilities.${summary.pendingReorderCount > 0 ? ` Additionally, ${summary.pendingReorderCount} facility replenishment line${summary.pendingReorderCount === 1 ? '' : 's'} remain below supplier lead-time reorder points.` : ''}`
      : `${scenarioContext.trim()} all ${summary.totalSkusTracked} monitored facility SKUs (${summary.totalUnitsInNetwork.toLocaleString()} total units) maintain healthy coverage with zero critical stockouts.${summary.totalUnitsAtExpiryRisk > 0 ? ` Monitor ${summary.totalUnitsAtExpiryRisk} units across ${summary.expiryRiskBatchCount} batches approaching expiry within 90 days.` : ' No immediate expiry waste risks are projected.'}`;

  const priorityActions: string[] = [];

  for (const proposal of proposals.slice(0, 2)) {
    const donorShort = formatFacilityShortName(proposal.donorFacilityName);
    const recipientShort = formatFacilityShortName(proposal.recipientFacilityName);
    const expirySuffix =
      proposal.expiryUnitsSaved > 0
        ? `, reclaiming ${proposal.expiryUnitsSaved} near-expiry units before wastage`
        : '';
    priorityActions.push(
      `Transfer ${proposal.recommendedUnits} units of ${proposal.medicineDisplayName} from ${donorShort} to ${recipientShort} (${proposal.distanceKm} km, ${proposal.transitHours}h transit) to extend runway from ${proposal.recipientDaysBefore}d to ${proposal.recipientDaysAfter}d${expirySuffix}.`,
    );
  }

  const nonTransferDecisions = decisions.filter((d) => !d.relatedProposalId);
  for (const decision of nonTransferDecisions) {
    if (priorityActions.length >= 3) {
      break;
    }
    priorityActions.push(`${decision.title}: ${decision.recommendedAction}`);
  }

  if (priorityActions.length === 0) {
    priorityActions.push(
      'Maintain routine FEFO (First-Expired, First-Out) dispensing across Facility A, Facility B, and Facility C and re-run what-if surge checks before weekly procurement cycles.',
    );
  }

  const unrecoveredExpiryUnits = Math.max(0, summary.totalUnitsAtExpiryRisk - totalReclaimableExpiry);
  const riskWatchout =
    unrecoveredExpiryUnits > 0
      ? `Even after executing all matched transfers, ${unrecoveredExpiryUnits} units remain exposed to batch expiry; prioritize FEFO local dispensing and monitor supplier lead-time drift (${simulation.leadTimeShiftDays >= 0 ? `+${simulation.leadTimeShiftDays}` : simulation.leadTimeShiftDays}d shift) on external purchase orders.`
      : summary.pendingReorderCount > 0
        ? `${summary.pendingReorderCount} facility medicine lines remain exposed to supplier replenishment lead times; authorize scheduled purchase orders early to prevent post-transfer depletion.`
        : 'All near-term stockout corridors and expiry batches are balanced within configured safety buffers and transit distance limits.';

  return {
    executiveSummary,
    priorityActions: priorityActions.slice(0, 3),
    riskWatchout,
    generatedAtIso: new Date().toISOString(),
    model: 'deterministic-supply-intelligence',
  };
}

