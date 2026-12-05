import {useEffect, useState, type FormEvent} from 'react';
import {Save} from 'lucide-react';
import type {
  AnalyzedInventoryItem,
  Facility,
  InventoryFormInput,
  MedicineCatalogItem,
} from '../types/supplyChain';
import {validateInventoryForm, type ValidationErrors} from '../utils/validation';
import {AccessibleModal} from './AccessibleModal';

interface InventoryFormModalProps {
  isOpen: boolean;
  editingItem: AnalyzedInventoryItem | null;
  facilities: Facility[];
  catalog: MedicineCatalogItem[];
  onClose: () => void;
  onSave: (sanitized: InventoryFormInput) => void;
}

/**
 * Accessible form modal to add or update medicine inventory batches
 * with strict input validation and inline error messaging.
 */
export function InventoryFormModal({
  isOpen,
  editingItem,
  facilities,
  catalog,
  onClose,
  onSave,
}: InventoryFormModalProps) {
  const [facilityId, setFacilityId] = useState(facilities[0]?.id ?? 'fac-a');
  const [medicineId, setMedicineId] = useState(catalog[0]?.id ?? 'med-x');
  const [batchNumber, setBatchNumber] = useState('AMX-2026-900');
  const [currentStock, setCurrentStock] = useState('25');
  const [dailyConsumption, setDailyConsumption] = useState('2');
  const [minSafetyStock, setMinSafetyStock] = useState('12');
  const [expiryDays, setExpiryDays] = useState('90');
  const [leadTimeDays, setLeadTimeDays] = useState('8');
  const [errors, setErrors] = useState<ValidationErrors>({});

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setErrors({});
    if (editingItem) {
      setFacilityId(editingItem.facilityId);
      setMedicineId(editingItem.medicineId);
      setBatchNumber(editingItem.batchNumber);
      setCurrentStock(String(editingItem.currentStock));
      setDailyConsumption(String(editingItem.dailyConsumption));
      setMinSafetyStock(String(editingItem.minSafetyStock));
      setExpiryDays(String(editingItem.expiryDays));
      setLeadTimeDays(String(editingItem.leadTimeDays));
    } else {
      setFacilityId(facilities[0]?.id ?? 'fac-a');
      setMedicineId(catalog[0]?.id ?? 'med-x');
      setBatchNumber('AMX-2026-900');
      setCurrentStock('25');
      setDailyConsumption('2');
      setMinSafetyStock('12');
      setExpiryDays('90');
      setLeadTimeDays('8');
    }
  }, [isOpen, editingItem, facilities, catalog]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const validFacilityIds = new Set(facilities.map((f) => f.id));
    const validMedicineIds = new Set(catalog.map((m) => m.id));

    const parseNumericField = (raw: string): number =>
      raw.trim() === '' ? Number.NaN : Number(raw);

    const result = validateInventoryForm(
      {
        facilityId,
        medicineId,
        batchNumber,
        currentStock: parseNumericField(currentStock),
        dailyConsumption: parseNumericField(dailyConsumption),
        minSafetyStock: parseNumericField(minSafetyStock),
        expiryDays: parseNumericField(expiryDays),
        leadTimeDays: parseNumericField(leadTimeDays),
      },
      validFacilityIds,
      validMedicineIds,
    );

    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }

    onSave(result.sanitized);
  };

  return (
    <AccessibleModal
      isOpen={isOpen}
      onClose={onClose}
      titleId="inventory-modal-title"
      title={editingItem ? 'Update Facility Inventory Record' : 'Add or Update Inventory Record'}
      subtitle="All numeric quantities are validated to protect supply-chain integrity."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="inv-facility" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Healthcare Facility
            </label>
            <select
              id="inv-facility"
              value={facilityId}
              disabled={Boolean(editingItem)}
              onChange={(event) => setFacilityId(event.target.value)}
              aria-invalid={Boolean(errors.facilityId)}
              aria-describedby={errors.facilityId ? 'err-facility' : undefined}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 disabled:bg-slate-100"
            >
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.displayName}
                </option>
              ))}
            </select>
            {errors.facilityId ? (
              <p id="err-facility" role="alert" className="text-xs text-red-800 mt-1">
                {errors.facilityId}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="inv-medicine" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Essential Medicine
            </label>
            <select
              id="inv-medicine"
              value={medicineId}
              disabled={Boolean(editingItem)}
              onChange={(event) => setMedicineId(event.target.value)}
              aria-invalid={Boolean(errors.medicineId)}
              aria-describedby={errors.medicineId ? 'err-medicine' : undefined}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 disabled:bg-slate-100"
            >
              {catalog.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName}
                </option>
              ))}
            </select>
            {errors.medicineId ? (
              <p id="err-medicine" role="alert" className="text-xs text-red-800 mt-1">
                {errors.medicineId}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="inv-batch" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Batch Code
            </label>
            <input
              id="inv-batch"
              type="text"
              value={batchNumber}
              onChange={(event) => setBatchNumber(event.target.value)}
              aria-invalid={Boolean(errors.batchNumber)}
              aria-describedby={errors.batchNumber ? 'err-batch' : undefined}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono text-slate-900"
            />
            {errors.batchNumber ? (
              <p id="err-batch" role="alert" className="text-xs text-red-800 mt-1">
                {errors.batchNumber}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="inv-stock" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Current Stock (Units)
            </label>
            <input
              id="inv-stock"
              type="number"
              min={0}
              max={100000}
              step={1}
              value={currentStock}
              onChange={(event) => setCurrentStock(event.target.value)}
              aria-invalid={Boolean(errors.currentStock)}
              aria-describedby={errors.currentStock ? 'err-stock' : undefined}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums text-slate-900"
            />
            {errors.currentStock ? (
              <p id="err-stock" role="alert" className="text-xs text-red-800 mt-1">
                {errors.currentStock}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="inv-burn" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Daily Consumption (Units / Day)
            </label>
            <input
              id="inv-burn"
              type="number"
              min={0.1}
              max={5000}
              step={0.1}
              value={dailyConsumption}
              onChange={(event) => setDailyConsumption(event.target.value)}
              aria-invalid={Boolean(errors.dailyConsumption)}
              aria-describedby={errors.dailyConsumption ? 'err-burn' : undefined}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums text-slate-900"
            />
            {errors.dailyConsumption ? (
              <p id="err-burn" role="alert" className="text-xs text-red-800 mt-1">
                {errors.dailyConsumption}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="inv-safety" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Minimum Safety Stock (Units)
            </label>
            <input
              id="inv-safety"
              type="number"
              min={0}
              max={50000}
              step={1}
              value={minSafetyStock}
              onChange={(event) => setMinSafetyStock(event.target.value)}
              aria-invalid={Boolean(errors.minSafetyStock)}
              aria-describedby={errors.minSafetyStock ? 'err-safety' : undefined}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums text-slate-900"
            />
            {errors.minSafetyStock ? (
              <p id="err-safety" role="alert" className="text-xs text-red-800 mt-1">
                {errors.minSafetyStock}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="inv-expiry" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Days Until Expiry
            </label>
            <input
              id="inv-expiry"
              type="number"
              min={1}
              max={1825}
              step={1}
              value={expiryDays}
              onChange={(event) => setExpiryDays(event.target.value)}
              aria-invalid={Boolean(errors.expiryDays)}
              aria-describedby={errors.expiryDays ? 'err-expiry' : undefined}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums text-slate-900"
            />
            {errors.expiryDays ? (
              <p id="err-expiry" role="alert" className="text-xs text-red-800 mt-1">
                {errors.expiryDays}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="inv-lead" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Supplier Lead Time (Days)
            </label>
            <input
              id="inv-lead"
              type="number"
              min={1}
              max={180}
              step={1}
              value={leadTimeDays}
              onChange={(event) => setLeadTimeDays(event.target.value)}
              aria-invalid={Boolean(errors.leadTimeDays)}
              aria-describedby={errors.leadTimeDays ? 'err-lead' : undefined}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums text-slate-900"
            />
            {errors.leadTimeDays ? (
              <p id="err-lead" role="alert" className="text-xs text-red-800 mt-1">
                {errors.leadTimeDays}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 min-h-[40px] rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-100 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[40px] rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{editingItem ? 'Save Changes' : 'Save Inventory Record'}</span>
          </button>
        </div>
      </form>
    </AccessibleModal>
  );
}
