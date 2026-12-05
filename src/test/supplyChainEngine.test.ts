import {describe, expect, it} from 'vitest';
import {
  BENCHMARK_FACILITIES,
  DEFAULT_SIMULATION_CONFIG,
  FACILITY_ROUTES,
  INITIAL_INVENTORY_RECORDS,
  MEDICINE_CATALOG,
} from '../data/initialInventory';
import {
  analyzeInventoryRecords,
  applyTransferApproval,
  calculateDaysToStockout,
  calculateEffectiveBurnRate,
  calculateProjectedExpiryWaste,
  computeNetworkSummary,
  generateDeterministicBriefing,
  generateExplainableDecisions,
  generateProcurementPlans,
  generateRedistributionProposals,
} from '../utils/supplyChainEngine';
import {sanitizePlainText, validateInventoryForm} from '../utils/validation';

describe('Supply-Chain Intelligence Engine', () => {
  it('predicts critical ~4-day stockout for Facility A Medicine X and surplus near-expiry for Facility B', () => {
    const analyzed = analyzeInventoryRecords(
      INITIAL_INVENTORY_RECORDS,
      BENCHMARK_FACILITIES,
      MEDICINE_CATALOG,
      DEFAULT_SIMULATION_CONFIG,
    );

    const medXFacA = analyzed.find((i) => i.medicineId === 'med-x' && i.facilityId === 'fac-a');
    const medXFacB = analyzed.find((i) => i.medicineId === 'med-x' && i.facilityId === 'fac-b');
    const medXFacC = analyzed.find((i) => i.medicineId === 'med-x' && i.facilityId === 'fac-c');

    expect(medXFacA).toBeDefined();
    expect(medXFacA?.currentStock).toBe(5);
    expect(medXFacA?.daysToStockout).toBe(4);
    expect(medXFacA?.riskLevel).toBe('critical');

    expect(medXFacB).toBeDefined();
    expect(medXFacB?.currentStock).toBe(100);
    expect(medXFacB?.riskLevel).toBe('surplus');
    expect(medXFacB?.expiryTier).toBe('60d');
    expect(medXFacB?.projectedExpiryWasteUnits).toBeGreaterThan(0);

    expect(medXFacC?.currentStock).toBe(20);
  });

  it('calculates demand surge burn rate and expiry waste accurately', () => {
    const surgedBurn = calculateEffectiveBurnRate(2.0, 50);
    expect(surgedBurn).toBe(3.0);
    expect(calculateDaysToStockout(15, surgedBurn)).toBe(5.0);

    const {consumedBeforeExpiry, wasteUnits} = calculateProjectedExpiryWaste(100, 1.5, 35);
    expect(consumedBeforeExpiry).toBe(52);
    expect(wasteUnits).toBe(48);
  });

  it('matches Facility B surplus near-expiry Medicine X to critical Facility A while preserving safety floor', () => {
    const analyzed = analyzeInventoryRecords(
      INITIAL_INVENTORY_RECORDS,
      BENCHMARK_FACILITIES,
      MEDICINE_CATALOG,
      DEFAULT_SIMULATION_CONFIG,
    );
    const proposals = generateRedistributionProposals(
      analyzed,
      FACILITY_ROUTES,
      DEFAULT_SIMULATION_CONFIG,
    );

    const medXProposal = proposals.find(
      (p) =>
        p.medicineId === 'med-x' &&
        p.donorFacilityId === 'fac-b' &&
        p.recipientFacilityId === 'fac-a',
    );

    expect(medXProposal).toBeDefined();
    expect(medXProposal?.recommendedUnits).toBeGreaterThanOrEqual(20);
    expect(medXProposal!.donorStockAfter).toBeGreaterThanOrEqual(medXProposal!.donorSafetyStock);
    expect(medXProposal!.recipientDaysAfter).toBeGreaterThan(14);
    expect(medXProposal!.expiryUnitsSaved).toBeGreaterThan(0);

    // Also verifies Medicine Y (A -> B/C) and Medicine Z (C -> B/A)
    const medYProposal = proposals.find(
      (p) => p.medicineId === 'med-y' && p.donorFacilityId === 'fac-a',
    );
    const medZProposal = proposals.find(
      (p) => p.medicineId === 'med-z' && p.donorFacilityId === 'fac-c',
    );
    expect(medYProposal).toBeDefined();
    expect(medZProposal).toBeDefined();
  });

  it('updates donor and recipient stock levels atomically upon transfer approval', () => {
    const analyzed = analyzeInventoryRecords(
      INITIAL_INVENTORY_RECORDS,
      BENCHMARK_FACILITIES,
      MEDICINE_CATALOG,
      DEFAULT_SIMULATION_CONFIG,
    );
    const proposals = generateRedistributionProposals(
      analyzed,
      FACILITY_ROUTES,
      DEFAULT_SIMULATION_CONFIG,
    );
    const medXProposal = proposals.find(
      (p) =>
        p.medicineId === 'med-x' &&
        p.donorFacilityId === 'fac-b' &&
        p.recipientFacilityId === 'fac-a',
    )!;

    const updatedRecords = applyTransferApproval(INITIAL_INVENTORY_RECORDS, medXProposal);
    const updatedFacA = updatedRecords.find((r) => r.id === medXProposal.recipientRecordId);
    const updatedFacB = updatedRecords.find((r) => r.id === medXProposal.donorRecordId);

    expect(updatedFacA?.currentStock).toBe(5 + medXProposal.recommendedUnits);
    expect(updatedFacB?.currentStock).toBe(100 - medXProposal.recommendedUnits);
  });

  it('generates immediate procurement recommendations and explainable AI insights when network stock is insufficient', () => {
    const analyzed = analyzeInventoryRecords(
      INITIAL_INVENTORY_RECORDS,
      BENCHMARK_FACILITIES,
      MEDICINE_CATALOG,
      DEFAULT_SIMULATION_CONFIG,
    );
    const proposals = generateRedistributionProposals(
      analyzed,
      FACILITY_ROUTES,
      DEFAULT_SIMULATION_CONFIG,
    );
    const plans = generateProcurementPlans(analyzed, proposals, DEFAULT_SIMULATION_CONFIG);
    const decisions = generateExplainableDecisions(analyzed, proposals, plans);

    const metPlanA = plans.find((p) => p.medicineId === 'med-met' && p.facilityId === 'fac-a');
    expect(metPlanA?.urgency).toBe('immediate');
    expect(metPlanA?.recommendedOrderUnits).toBeGreaterThan(0);

    expect(decisions.length).toBeGreaterThan(0);
    expect(decisions[0].whyHappening.length).toBeGreaterThan(10);
    expect(decisions[0].recommendedAction.length).toBeGreaterThan(10);

    const summary = computeNetworkSummary(analyzed, proposals, plans);
    const briefing = generateDeterministicBriefing(
      summary,
      {...DEFAULT_SIMULATION_CONFIG, demandSurgePercent: 30},
      decisions,
      proposals,
    );
    expect(briefing.executiveSummary).toContain('+30% demand surge');
    expect(briefing.priorityActions.length).toBe(3);
    expect(briefing.riskWatchout.length).toBeGreaterThan(10);
  });
});

describe('Input Sanitization & Validation', () => {
  it('sanitizes HTML-unsafe characters and rejects negative stock submissions', () => {
    expect(sanitizePlainText('<script>alert(1)</script> AMX-01')).toBe('scriptalert(1)/script AMX-01');

    const validation = validateInventoryForm(
      {
        facilityId: 'fac-a',
        medicineId: 'med-x',
        batchNumber: 'AMX-2026-999',
        currentStock: -5,
        dailyConsumption: 0,
        minSafetyStock: 10,
        expiryDays: 60,
        leadTimeDays: 7,
      },
      new Set(['fac-a']),
      new Set(['med-x']),
    );

    expect(validation.isValid).toBe(false);
    expect(validation.errors.currentStock).toBeDefined();
    expect(validation.errors.dailyConsumption).toBeDefined();
  });
});
