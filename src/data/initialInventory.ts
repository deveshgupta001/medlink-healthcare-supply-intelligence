import type {
  Facility,
  FacilityRoute,
  InventoryRecord,
  MedicineCatalogItem,
  SimulationConfig,
} from '../types/supplyChain';

/**
 * Simulated healthcare facilities across the regional care network.
 */
export const BENCHMARK_FACILITIES: Facility[] = [
  {
    id: 'fac-a',
    code: 'Facility A',
    name: 'City General Hospital',
    displayName: 'Facility A — City General Hospital',
    facilityType: 'Tertiary Acute Care',
    region: 'Central Metro',
    coldChainCapable: true,
  },
  {
    id: 'fac-b',
    code: 'Facility B',
    name: 'Metro Health Center',
    displayName: 'Facility B — Metro Health Center',
    facilityType: 'Regional Outpatient Hub',
    region: 'East Corridor',
    coldChainCapable: true,
  },
  {
    id: 'fac-c',
    code: 'Facility C',
    name: 'District Rural Clinic',
    displayName: 'Facility C — District Rural Clinic',
    facilityType: 'Community Clinic',
    region: 'Northern District',
    coldChainCapable: true,
  },
];

/**
 * Symmetric inter-facility transportation distances and transit windows.
 */
export const FACILITY_ROUTES: FacilityRoute[] = [
  {fromId: 'fac-a', toId: 'fac-b', distanceKm: 18, transitHours: 0.75},
  {fromId: 'fac-b', toId: 'fac-a', distanceKm: 18, transitHours: 0.75},
  {fromId: 'fac-a', toId: 'fac-c', distanceKm: 54, transitHours: 1.5},
  {fromId: 'fac-c', toId: 'fac-a', distanceKm: 54, transitHours: 1.5},
  {fromId: 'fac-b', toId: 'fac-c', distanceKm: 42, transitHours: 1.25},
  {fromId: 'fac-c', toId: 'fac-b', distanceKm: 42, transitHours: 1.25},
];

/**
 * Essential medicines catalog pairing benchmark codes with realistic clinical names.
 */
export const MEDICINE_CATALOG: MedicineCatalogItem[] = [
  {
    id: 'med-x',
    benchmarkCode: 'Medicine X',
    clinicalName: 'Amoxicillin 500mg',
    displayName: 'Medicine X · Amoxicillin 500mg',
    category: 'Essential Antibiotic',
    unitLabel: 'boxes',
    unitCostUsd: 14,
    coldChainRequired: false,
  },
  {
    id: 'med-y',
    benchmarkCode: 'Medicine Y',
    clinicalName: 'Insulin Glargine',
    displayName: 'Medicine Y · Insulin Glargine',
    category: 'Endocrine & Cold Chain',
    unitLabel: 'vials',
    unitCostUsd: 38,
    coldChainRequired: true,
  },
  {
    id: 'med-z',
    benchmarkCode: 'Medicine Z',
    clinicalName: 'Ceftriaxone 1g',
    displayName: 'Medicine Z · Ceftriaxone 1g',
    category: 'IV Broad-Spectrum',
    unitLabel: 'vials',
    unitCostUsd: 22,
    coldChainRequired: false,
  },
  {
    id: 'med-epi',
    benchmarkCode: 'Medicine E',
    clinicalName: 'Epinephrine 1mg/mL',
    displayName: 'Medicine E · Epinephrine 1mg/mL',
    category: 'Emergency Resuscitation',
    unitLabel: 'ampoules',
    unitCostUsd: 19,
    coldChainRequired: false,
  },
  {
    id: 'med-met',
    benchmarkCode: 'Medicine M',
    clinicalName: 'Metformin 850mg',
    displayName: 'Medicine M · Metformin 850mg',
    category: 'Chronic Care',
    unitLabel: 'packs',
    unitCostUsd: 9,
    coldChainRequired: false,
  },
  {
    id: 'med-azi',
    benchmarkCode: 'Medicine A',
    clinicalName: 'Azithromycin 250mg',
    displayName: 'Medicine A · Azithromycin 250mg',
    category: 'Respiratory Care',
    unitLabel: 'packs',
    unitCostUsd: 16,
    coldChainRequired: false,
  },
];

/**
 * Baseline simulation configuration (no demand surge or supplier delay).
 */
export const DEFAULT_SIMULATION_CONFIG: SimulationConfig = {
  demandSurgePercent: 0,
  leadTimeShiftDays: 0,
  maxTransferDistanceKm: 100,
};

/**
 * Benchmark initial inventory records explicitly encoding the Facility A/B/C
 * Medicine X, Y, Z scenario alongside additional essential medicines.
 */
export const INITIAL_INVENTORY_RECORDS: InventoryRecord[] = [
  // Medicine X (Amoxicillin 500mg):
  // Facility A: 5 units (~4 days critical), Facility B: 100 units (surplus + near-expiry), Facility C: 20 units
  {
    id: 'inv-x-a',
    facilityId: 'fac-a',
    medicineId: 'med-x',
    batchNumber: 'AMX-2026-041',
    currentStock: 5,
    dailyConsumption: 1.25,
    minSafetyStock: 10,
    expiryDays: 140,
    leadTimeDays: 10,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },
  {
    id: 'inv-x-b',
    facilityId: 'fac-b',
    medicineId: 'med-x',
    batchNumber: 'AMX-2025-882',
    currentStock: 100,
    dailyConsumption: 1.5,
    minSafetyStock: 15,
    expiryDays: 35,
    leadTimeDays: 10,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },
  {
    id: 'inv-x-c',
    facilityId: 'fac-c',
    medicineId: 'med-x',
    batchNumber: 'AMX-2026-109',
    currentStock: 20,
    dailyConsumption: 1.5,
    minSafetyStock: 12,
    expiryDays: 110,
    leadTimeDays: 12,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },

  // Medicine Y (Insulin Glargine):
  // Facility A: 80 units (surplus), Facility B: 10 units (low stock), Facility C: 15 units (low stock)
  {
    id: 'inv-y-a',
    facilityId: 'fac-a',
    medicineId: 'med-y',
    batchNumber: 'INS-2026-214',
    currentStock: 80,
    dailyConsumption: 2.0,
    minSafetyStock: 15,
    expiryDays: 75,
    leadTimeDays: 9,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },
  {
    id: 'inv-y-b',
    facilityId: 'fac-b',
    medicineId: 'med-y',
    batchNumber: 'INS-2026-305',
    currentStock: 10,
    dailyConsumption: 2.0,
    minSafetyStock: 16,
    expiryDays: 95,
    leadTimeDays: 9,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },
  {
    id: 'inv-y-c',
    facilityId: 'fac-c',
    medicineId: 'med-y',
    batchNumber: 'INS-2026-318',
    currentStock: 15,
    dailyConsumption: 1.8,
    minSafetyStock: 14,
    expiryDays: 120,
    leadTimeDays: 11,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },

  // Medicine Z (Ceftriaxone 1g):
  // Facility A: 20 units, Facility B: 15 units, Facility C: 120 units (surplus + near-expiry)
  {
    id: 'inv-z-a',
    facilityId: 'fac-a',
    medicineId: 'med-z',
    batchNumber: 'CEF-2026-501',
    currentStock: 20,
    dailyConsumption: 2.5,
    minSafetyStock: 18,
    expiryDays: 130,
    leadTimeDays: 8,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },
  {
    id: 'inv-z-b',
    facilityId: 'fac-b',
    medicineId: 'med-z',
    batchNumber: 'CEF-2026-512',
    currentStock: 15,
    dailyConsumption: 2.5,
    minSafetyStock: 18,
    expiryDays: 115,
    leadTimeDays: 8,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },
  {
    id: 'inv-z-c',
    facilityId: 'fac-c',
    medicineId: 'med-z',
    batchNumber: 'CEF-2025-940',
    currentStock: 120,
    dailyConsumption: 2.0,
    minSafetyStock: 16,
    expiryDays: 48,
    leadTimeDays: 10,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },

  // Medicine E (Epinephrine 1mg/mL) — 30-day critical expiry risk at Facility A + critical stock at Facility B
  {
    id: 'inv-epi-a',
    facilityId: 'fac-a',
    medicineId: 'med-epi',
    batchNumber: 'EPI-2025-771',
    currentStock: 70,
    dailyConsumption: 1.5,
    minSafetyStock: 14,
    expiryDays: 24,
    leadTimeDays: 7,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },
  {
    id: 'inv-epi-b',
    facilityId: 'fac-b',
    medicineId: 'med-epi',
    batchNumber: 'EPI-2026-119',
    currentStock: 8,
    dailyConsumption: 1.6,
    minSafetyStock: 12,
    expiryDays: 150,
    leadTimeDays: 7,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },
  {
    id: 'inv-epi-c',
    facilityId: 'fac-c',
    medicineId: 'med-epi',
    batchNumber: 'EPI-2026-144',
    currentStock: 26,
    dailyConsumption: 1.0,
    minSafetyStock: 10,
    expiryDays: 165,
    leadTimeDays: 9,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },

  // Medicine M (Metformin 850mg) — Network-wide low supply requiring external procurement
  {
    id: 'inv-met-a',
    facilityId: 'fac-a',
    medicineId: 'med-met',
    batchNumber: 'MET-2026-410',
    currentStock: 14,
    dailyConsumption: 3.0,
    minSafetyStock: 20,
    expiryDays: 180,
    leadTimeDays: 12,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },
  {
    id: 'inv-met-b',
    facilityId: 'fac-b',
    medicineId: 'med-met',
    batchNumber: 'MET-2026-422',
    currentStock: 18,
    dailyConsumption: 2.2,
    minSafetyStock: 16,
    expiryDays: 195,
    leadTimeDays: 12,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },
  {
    id: 'inv-met-c',
    facilityId: 'fac-c',
    medicineId: 'med-met',
    batchNumber: 'MET-2026-435',
    currentStock: 24,
    dailyConsumption: 2.0,
    minSafetyStock: 15,
    expiryDays: 210,
    leadTimeDays: 14,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },

  // Medicine A (Azithromycin 250mg) — Healthy baseline control inventory
  {
    id: 'inv-azi-a',
    facilityId: 'fac-a',
    medicineId: 'med-azi',
    batchNumber: 'AZI-2026-601',
    currentStock: 90,
    dailyConsumption: 3.0,
    minSafetyStock: 24,
    expiryDays: 160,
    leadTimeDays: 7,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },
  {
    id: 'inv-azi-b',
    facilityId: 'fac-b',
    medicineId: 'med-azi',
    batchNumber: 'AZI-2026-608',
    currentStock: 60,
    dailyConsumption: 2.0,
    minSafetyStock: 16,
    expiryDays: 85,
    leadTimeDays: 7,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },
  {
    id: 'inv-azi-c',
    facilityId: 'fac-c',
    medicineId: 'med-azi',
    batchNumber: 'AZI-2026-615',
    currentStock: 45,
    dailyConsumption: 1.5,
    minSafetyStock: 12,
    expiryDays: 145,
    leadTimeDays: 9,
    lastUpdatedIso: '2026-12-05T07:30:00Z',
  },
];
