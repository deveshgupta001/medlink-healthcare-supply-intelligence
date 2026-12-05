import {useEffect, useState, type FormEvent} from 'react';
import {ArrowRight, ShieldCheck, Truck} from 'lucide-react';
import type {TransferProposal} from '../types/supplyChain';
import {sanitizePlainText} from '../utils/validation';
import {AccessibleModal} from './AccessibleModal';

interface TransferApprovalModalProps {
  proposal: TransferProposal | null;
  onClose: () => void;
  onConfirm: (proposal: TransferProposal, authorizedBy: string) => void;
}

/**
 * Interactive transfer proposal approval dialog allowing authorized personnel
 * to review donor safety floors, transit metrics, and execute stock updates.
 */
export function TransferApprovalModal({
  proposal,
  onClose,
  onConfirm,
}: TransferApprovalModalProps) {
  const [authorizedBy, setAuthorizedBy] = useState('Chief Pharmacist');
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (proposal) {
      setAuthorizedBy('Chief Pharmacist');
      setAuthError(null);
    }
  }, [proposal]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!proposal) {
      return;
    }
    const cleanOfficer = sanitizePlainText(authorizedBy, 48);
    if (cleanOfficer.length < 2) {
      setAuthError('Enter the authorizing officer name or role (at least 2 characters).');
      return;
    }
    onConfirm(proposal, cleanOfficer);
  };

  return (
    <AccessibleModal
      isOpen={Boolean(proposal)}
      onClose={onClose}
      titleId="transfer-modal-title"
      title="Approve Stock Redistribution Proposal"
      subtitle={proposal ? proposal.medicineDisplayName : undefined}
    >
      {proposal ? (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-700">Transfer Quantity</span>
              <span className="font-mono tabular-nums font-bold text-lg text-sky-800">
                {proposal.recommendedUnits} units
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 text-sm">
              <div>
                <p className="text-xs font-semibold text-slate-600">Source (Donor)</p>
                <p className="font-bold text-slate-900 mt-0.5">{proposal.donorFacilityName}</p>
                <p className="text-xs text-slate-700 font-mono mt-0.5">
                  Batch {proposal.donorBatchNumber} · {proposal.donorExpiryDays}d to expiry
                </p>
                <p className="text-xs text-slate-800 font-mono tabular-nums mt-1">
                  Stock: {proposal.donorStockBefore} u →{' '}
                  <strong>{proposal.donorStockAfter} u</strong> (Min floor:{' '}
                  {proposal.donorSafetyStock} u)
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-600">Destination (Recipient)</p>
                <p className="font-bold text-slate-900 mt-0.5">{proposal.recipientFacilityName}</p>
                <p className="text-xs text-slate-700 font-mono tabular-nums mt-0.5">
                  Runway: {proposal.recipientDaysBefore}d →{' '}
                  <strong className="text-emerald-800">{proposal.recipientDaysAfter}d</strong>
                </p>
                <p className="text-xs text-slate-800 font-mono tabular-nums mt-1">
                  Stock: {proposal.recipientStockBefore} u →{' '}
                  <strong>{proposal.recipientStockAfter} u</strong>
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-4 text-xs text-slate-700 font-mono tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-sky-700" aria-hidden="true" />
                Route: {proposal.distanceKm} km ({proposal.transitHours}h transit)
              </span>
              {proposal.expiryUnitsSaved > 0 ? (
                <span className="font-semibold text-emerald-800">
                  Prevents {proposal.expiryUnitsSaved} units of expiry waste
                </span>
              ) : null}
            </div>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">{proposal.rationale}</p>

          <div>
            <label
              htmlFor="transfer-authorized-by"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              Authorizing Personnel Name or Role
            </label>
            <input
              id="transfer-authorized-by"
              type="text"
              value={authorizedBy}
              onChange={(event) => {
                setAuthorizedBy(event.target.value);
                if (authError) {
                  setAuthError(null);
                }
              }}
              aria-invalid={Boolean(authError)}
              aria-describedby={authError ? 'transfer-auth-error' : undefined}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
            />
            {authError ? (
              <p id="transfer-auth-error" role="alert" className="text-xs text-red-800 font-medium mt-1">
                {authError}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2 border-t border-slate-200">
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
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Confirm &amp; Execute Transfer</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      ) : null}
    </AccessibleModal>
  );
}
