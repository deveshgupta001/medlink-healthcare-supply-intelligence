import type {InventoryFormInput} from '../types/supplyChain';

export interface ValidationErrors {
  facilityId?: string;
  medicineId?: string;
  batchNumber?: string;
  currentStock?: string;
  dailyConsumption?: string;
  minSafetyStock?: string;
  expiryDays?: string;
  leadTimeDays?: string;
}

/**
 * Strips HTML-unsafe characters and normalizes whitespace from user text input.
 */
export function sanitizePlainText(value: string, maxLength = 48): string {
  return value
    .replace(/[<>"'`&;]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Clamps and validates a finite numeric input within inclusive bounds.
 */
export function clampNumericValue(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

/**
 * Validates an inventory record submission and returns field-level errors.
 */
export function validateInventoryForm(
  input: InventoryFormInput,
  validFacilityIds: ReadonlySet<string>,
  validMedicineIds: ReadonlySet<string>,
): {isValid: boolean; errors: ValidationErrors; sanitized: InventoryFormInput} {
  const errors: ValidationErrors = {};
  const cleanBatch = sanitizePlainText(input.batchNumber, 28).toUpperCase();

  if (!validFacilityIds.has(input.facilityId)) {
    errors.facilityId = 'Select a valid healthcare facility.';
  }
  if (!validMedicineIds.has(input.medicineId)) {
    errors.medicineId = 'Select a valid medicine from the catalog.';
  }
  if (cleanBatch.length < 3) {
    errors.batchNumber = 'Enter a batch code with at least 3 alphanumeric characters.';
  } else if (!/^[A-Z0-9-]+$/.test(cleanBatch)) {
    errors.batchNumber = 'Batch code may only contain letters, numbers, and hyphens.';
  }

  if (!Number.isFinite(input.currentStock) || input.currentStock < 0 || input.currentStock > 100000) {
    errors.currentStock = 'Current stock must be between 0 and 100,000 units.';
  }
  if (
    !Number.isFinite(input.dailyConsumption) ||
    input.dailyConsumption <= 0 ||
    input.dailyConsumption > 5000
  ) {
    errors.dailyConsumption = 'Daily consumption must be greater than 0 and up to 5,000 units/day.';
  }
  if (
    !Number.isFinite(input.minSafetyStock) ||
    input.minSafetyStock < 0 ||
    input.minSafetyStock > 50000
  ) {
    errors.minSafetyStock = 'Minimum safety stock must be between 0 and 50,000 units.';
  }
  if (!Number.isFinite(input.expiryDays) || input.expiryDays < 1 || input.expiryDays > 1825) {
    errors.expiryDays = 'Days until expiry must be between 1 and 1,825 days.';
  }
  if (!Number.isFinite(input.leadTimeDays) || input.leadTimeDays < 1 || input.leadTimeDays > 180) {
    errors.leadTimeDays = 'Replenishment lead time must be between 1 and 180 days.';
  }

  const sanitized: InventoryFormInput = {
    facilityId: input.facilityId,
    medicineId: input.medicineId,
    batchNumber: cleanBatch,
    currentStock: Math.round(input.currentStock),
    dailyConsumption: Math.round(input.dailyConsumption * 100) / 100,
    minSafetyStock: Math.round(input.minSafetyStock),
    expiryDays: Math.round(input.expiryDays),
    leadTimeDays: Math.round(input.leadTimeDays),
  };

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized,
  };
}
