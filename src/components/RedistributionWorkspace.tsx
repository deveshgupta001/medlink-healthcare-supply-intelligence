import {ArrowRight, CheckCircle2, ShieldCheck, Truck} from 'lucide-react';
import type {ApprovedTransferLog, SimulationConfig, TransferProposal} from '../types/supplyChain';
import {formatFacilityShortName} from '../utils/formatters';

interface RedistributionWorkspaceProps {
  proposals: TransferProposal[];
  approvedTransfers: ApprovedTransferLog[];
  simulation: SimulationConfig;
  onDistanceChange: (maxTransferDistanceKm: number) => void;
  onReviewProposal: (proposal: TransferProposal) => void;
}

/**
 * Smart Resource Redistribution workspace pairing surplus/near-expiry facilities
 * with shortage-facing sites and displaying the approved transfer audit log.
 */
export function RedistributionWorkspace({
  proposals,
  approvedTransfers,
  simulation,
  onDistanceChange,
  onReviewProposal,
}: RedistributionWorkspaceProps) {
  return (
    <div className="space-y-8">
      <section aria-labelledby="redistribution-heading" className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="max-w-2xl">
            <h2 id="redistribution-heading" className="text-lg font-bold text-slate-900">
              Smart Resource Redistribution Engine
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Matches surplus and near-expiry donor batches with critical facilities while preserving
              donor minimum safety stock and transit distance constraints.
            </p>
          </div>

          <div className="w-full lg:w-72">
            <label
              htmlFor="max-transfer-distance"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Max Transit Distance:{' '}
              <span className="font-mono tabular-nums text-sky-800">
                {simulation.maxTransferDistanceKm} km
              </span>
            </label>
            <input
              id="max-transfer-distance"
              type="range"
              min={20}
              max={100}
              step={10}
              value={simulation.maxTransferDistanceKm}
              aria-valuetext={`${simulation.maxTransferDistanceKm} kilometers maximum distance`}
              onChange={(event) => onDistanceChange(Number(event.target.value))}
              className="w-full h-10 accent-sky-700 cursor-pointer"
            />
          </div>
        </div>

        {proposals.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" aria-hidden="true" />
            <h3 className="text-base font-bold text-slate-900">
              No Pending Redistribution Transfers
            </h3>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">
              Either all inter-facility imbalances have been resolved or no donor holds surplus above
              its minimum safety stock within {simulation.maxTransferDistanceKm} km.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {proposals.map((proposal) => (
              <article
                key={proposal.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="font-bold text-slate-900 text-base">
                      {proposal.medicineDisplayName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums font-semibold text-sky-800">
                      Priority {proposal.priorityScore}/100
                    </span>
                    {proposal.expiryUnitsSaved > 0 ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-amber-800 tabular-nums">
                          Saves {proposal.expiryUnitsSaved} near-expiry units
                        </span>
                      </>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                    <div>
                      <p className="text-xs font-semibold text-slate-600">Donor Facility</p>
                      <p className="font-semibold text-slate-900">{proposal.donorFacilityName}</p>
                      <p className="text-xs text-slate-700 font-mono tabular-nums mt-0.5">
                        {proposal.donorStockBefore} u → {proposal.donorStockAfter} u (Floor:{' '}
                        {proposal.donorSafetyStock} u)
                      </p>
                    </div>

                    <div className="flex flex-col justify-center">
                      <div className="inline-flex items-center gap-1.5 text-sky-800 font-bold font-mono tabular-nums">
                        <Truck className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Transfer {proposal.recommendedUnits} units</span>
                        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </div>
                      <p className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
                        {proposal.distanceKm} km · {proposal.transitHours}h transit
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-600">Recipient Facility</p>
                      <p className="font-semibold text-slate-900">
                        {proposal.recipientFacilityName}
                      </p>
                      <p className="text-xs text-emerald-800 font-mono tabular-nums font-semibold mt-0.5">
                        {proposal.recipientDaysBefore}d → {proposal.recipientDaysAfter}d runway (
                        {proposal.recipientStockBefore} u → {proposal.recipientStockAfter} u)
                      </p>
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed">{proposal.rationale}</p>
                </div>

                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={() => onReviewProposal(proposal)}
                    aria-label={`Generate & Approve Transfer Proposal for ${proposal.medicineDisplayName} from ${formatFacilityShortName(proposal.donorFacilityName)} to ${formatFacilityShortName(proposal.recipientFacilityName)}`}
                    className="w-full lg:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors whitespace-nowrap"
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Generate &amp; Approve Transfer Proposal</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section
        aria-labelledby="audit-log-heading"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 id="audit-log-heading" className="text-base font-bold text-slate-900">
            Authorized Transfer Execution Log
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Every approved proposal atomically updates donor and recipient facility stock levels.
          </p>
        </div>

        {approvedTransfers.length === 0 ? (
          <p className="px-6 py-8 text-sm text-slate-600 text-center">
            No transfers approved yet in this session. Select any proposal above to authorize
            redistribution.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <caption className="sr-only">
                History of approved cross-facility medicine transfers
              </caption>
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700">
                    Medicine
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700">
                    Route
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700 text-right">
                    Units Moved
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700 text-right">
                    Expiry Saved
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700">
                    Authorized By
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {approvedTransfers.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {entry.medicineDisplayName}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {formatFacilityShortName(entry.donorFacilityName)} →{' '}
                      {formatFacilityShortName(entry.recipientFacilityName)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-slate-900">
                      {entry.unitsTransferred}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-800 font-semibold">
                      {entry.expiryUnitsSaved}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{entry.authorizedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
