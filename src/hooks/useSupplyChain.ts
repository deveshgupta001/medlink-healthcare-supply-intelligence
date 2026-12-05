import {useCallback, useMemo, useState} from 'react';
import {
  BENCHMARK_FACILITIES,
  DEFAULT_SIMULATION_CONFIG,
  FACILITY_ROUTES,
  INITIAL_INVENTORY_RECORDS,
  MEDICINE_CATALOG,
} from '../data/initialInventory';
import type {
  ApprovedTransferLog,
  InventoryFormInput,
  InventoryRecord,
  SimulationConfig,
  TransferProposal,
} from '../types/supplyChain';
import {
  analyzeInventoryRecords,
  applyTransferApproval,
  computeNetworkSummary,
  generateExplainableDecisions,
  generateProcurementPlans,
  generateRedistributionProposals,
} from '../utils/supplyChainEngine';

/**
 * Encapsulates reactive supply-chain state, memoized analytics,
 * transfer proposal approvals, inventory CRUD, and simulation reset.
 */
export function useSupplyChain() {
  const [records, setRecords] = useState<InventoryRecord[]>(() =>
    INITIAL_INVENTORY_RECORDS.map((r) => ({...r})),
  );
  const [simulation, setSimulation] = useState<SimulationConfig>(() => ({
    ...DEFAULT_SIMULATION_CONFIG,
  }));
  const [approvedTransfers, setApprovedTransfers] = useState<ApprovedTransferLog[]>([]);

  const analyzedItems = useMemo(
    () => analyzeInventoryRecords(records, BENCHMARK_FACILITIES, MEDICINE_CATALOG, simulation),
    [records, simulation],
  );

  const proposals = useMemo(
    () => generateRedistributionProposals(analyzedItems, FACILITY_ROUTES, simulation),
    [analyzedItems, simulation],
  );

  const procurementPlans = useMemo(
    () => generateProcurementPlans(analyzedItems, proposals, simulation),
    [analyzedItems, proposals, simulation],
  );

  const explainableDecisions = useMemo(
    () => generateExplainableDecisions(analyzedItems, proposals, procurementPlans),
    [analyzedItems, proposals, procurementPlans],
  );

  const summary = useMemo(
    () => computeNetworkSummary(analyzedItems, proposals, procurementPlans),
    [analyzedItems, proposals, procurementPlans],
  );

  const approveProposal = useCallback((proposal: TransferProposal, authorizedBy = 'Chief Pharmacist') => {
    setRecords((prev) => applyTransferApproval(prev, proposal));
    setApprovedTransfers((prev) => [
      {
        id: `log-${Date.now()}-${proposal.id}`,
        approvedAtIso: new Date().toISOString(),
        medicineDisplayName: proposal.medicineDisplayName,
        donorFacilityName: proposal.donorFacilityName,
        recipientFacilityName: proposal.recipientFacilityName,
        unitsTransferred: proposal.recommendedUnits,
        expiryUnitsSaved: proposal.expiryUnitsSaved,
        authorizedBy,
      },
      ...prev,
    ]);
  }, []);

  const upsertInventoryRecord = useCallback((input: InventoryFormInput): 'updated' | 'created' => {
    const nowIso = new Date().toISOString();
    let mode: 'updated' | 'created' = 'created';

    setRecords((prev) => {
      const existingIndex = prev.findIndex(
        (r) => r.facilityId === input.facilityId && r.medicineId === input.medicineId,
      );
      if (existingIndex >= 0) {
        mode = 'updated';
        return prev.map((item, idx) =>
          idx === existingIndex
            ? {
                ...item,
                batchNumber: input.batchNumber,
                currentStock: input.currentStock,
                dailyConsumption: input.dailyConsumption,
                minSafetyStock: input.minSafetyStock,
                expiryDays: input.expiryDays,
                leadTimeDays: input.leadTimeDays,
                lastUpdatedIso: nowIso,
              }
            : item,
        );
      }

      const newRecord: InventoryRecord = {
        id: `inv-${input.medicineId}-${input.facilityId}-${Date.now()}`,
        facilityId: input.facilityId,
        medicineId: input.medicineId,
        batchNumber: input.batchNumber,
        currentStock: input.currentStock,
        dailyConsumption: input.dailyConsumption,
        minSafetyStock: input.minSafetyStock,
        expiryDays: input.expiryDays,
        leadTimeDays: input.leadTimeDays,
        lastUpdatedIso: nowIso,
      };
      return [newRecord, ...prev];
    });

    return mode;
  }, []);

  const updateSimulation = useCallback((patch: Partial<SimulationConfig>) => {
    setSimulation((prev) => ({...prev, ...patch}));
  }, []);

  const resetSimulation = useCallback(() => {
    setRecords(INITIAL_INVENTORY_RECORDS.map((r) => ({...r})));
    setSimulation({...DEFAULT_SIMULATION_CONFIG});
    setApprovedTransfers([]);
  }, []);

  return {
    facilities: BENCHMARK_FACILITIES,
    catalog: MEDICINE_CATALOG,
    records,
    simulation,
    analyzedItems,
    proposals,
    procurementPlans,
    explainableDecisions,
    summary,
    approvedTransfers,
    approveProposal,
    upsertInventoryRecord,
    updateSimulation,
    resetSimulation,
  };
}
