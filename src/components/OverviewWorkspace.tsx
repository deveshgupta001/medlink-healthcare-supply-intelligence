import {ArrowRightLeft, Edit3, PackageOpen} from 'lucide-react';
import type {
  AnalyzedInventoryItem,
  Facility,
  MedicineCatalogItem,
  TransferProposal,
} from '../types/supplyChain';
import {ExpiryStatusBadge, RiskStatusBadge} from './StatusBadge';

interface OverviewWorkspaceProps {
  items: AnalyzedInventoryItem[];
  allItems: AnalyzedInventoryItem[];
  facilities: Facility[];
  catalog: MedicineCatalogItem[];
  proposals: TransferProposal[];
  onEditRecord: (item: AnalyzedInventoryItem) => void;
  onReviewProposal: (proposal: TransferProposal) => void;
  onClearFilters: () => void;
}

/**
 * Primary inventory and predictive stockout workspace displaying the
 * Facility A/B/C comparison matrix and semantic batch inventory ledger.
 */
export function OverviewWorkspace({
  items,
  allItems,
  facilities,
  catalog,
  proposals,
  onEditRecord,
  onReviewProposal,
  onClearFilters,
}: OverviewWorkspaceProps) {
  const proposalByRecipient = new Map<string, TransferProposal>();
  for (const proposal of proposals) {
    if (!proposalByRecipient.has(proposal.recipientRecordId)) {
      proposalByRecipient.set(proposal.recipientRecordId, proposal);
    }
  }

  return (
    <div className="space-y-8">
      {/* Cross-Facility Stock Balance Snapshot */}
      <section aria-labelledby="matrix-heading" className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 id="matrix-heading" className="text-lg font-bold text-slate-900">
              Cross-Facility Stock Balance Matrix
            </h2>
            <p className="text-sm text-slate-600">
              Real-time unit distribution across Facility A, Facility B, and Facility C showing
              runway imbalances.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-600">
            Bars scaled against 120-unit network ceiling
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {catalog.map((medicine) => {
            const medRecords = facilities.map((facility) => {
              const found = allItems.find(
                (i) => i.medicineId === medicine.id && i.facilityId === facility.id,
              );
              return {facility, item: found};
            });

            return (
              <article
                key={medicine.id}
                className="border border-slate-200 rounded-lg p-4 bg-slate-50/50 space-y-3"
              >
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{medicine.displayName}</h3>
                  <p className="text-xs text-slate-600">
                    {medicine.category} · {medicine.unitLabel}
                  </p>
                </div>

                <div
                  role="img"
                  aria-label={`Stock distribution for ${medicine.displayName}: ${medRecords
                    .map(
                      ({facility, item}) =>
                        `${facility.code} ${item ? `${item.currentStock} units (${item.daysToStockout} days)` : 'no record'}`,
                    )
                    .join(', ')}`}
                  className="space-y-2.5"
                >
                  {medRecords.map(({facility, item}) => {
                    const stock = item?.currentStock ?? 0;
                    const widthPct = Math.min(100, Math.max(4, Math.round((stock / 120) * 100)));
                    const barColor =
                      item?.riskLevel === 'critical'
                        ? 'bg-red-700'
                        : item?.riskLevel === 'warning'
                          ? 'bg-amber-700'
                          : item?.riskLevel === 'surplus'
                            ? 'bg-sky-700'
                            : 'bg-emerald-700';

                    return (
                      <div key={facility.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">{facility.code}</span>
                          <span className="font-mono tabular-nums text-slate-700">
                            {item ? `${stock} u · ${item.daysToStockout}d` : '0 u'}
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded-sm bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full rounded-sm ${barColor} transition-all duration-150`}
                            style={{width: `${widthPct}%`}}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Predictive Stockout & Inventory Ledger */}
      <section aria-labelledby="ledger-heading" className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 id="ledger-heading" className="text-lg font-bold text-slate-900">
              Predictive Stockout &amp; Inventory Ledger
            </h2>
            <p className="text-sm text-slate-600">
              Showing <span className="font-mono tabular-nums font-semibold">{items.length}</span> of{' '}
              <span className="font-mono tabular-nums font-semibold">{allItems.length}</span>{' '}
              monitored facility medicine batches
            </p>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <PackageOpen className="w-10 h-10 text-slate-500 mx-auto" aria-hidden="true" />
            <h3 className="text-base font-bold text-slate-900">No Matching Inventory Batches</h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Adjust your facility, risk level, or search query to inspect available medicine stock
              across the network.
            </p>
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center px-4 py-2 min-h-[40px] rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors"
            >
              Clear Active Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <caption className="sr-only">
                Predictive stockout intelligence ledger by facility, medicine batch, daily burn rate,
                and days to stockout
              </caption>
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-bold text-slate-700 whitespace-nowrap"
                  >
                    Medicine &amp; Batch
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-bold text-slate-700 whitespace-nowrap"
                  >
                    Facility
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-bold text-slate-700 text-right whitespace-nowrap"
                  >
                    Stock (Min)
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-bold text-slate-700 text-right whitespace-nowrap"
                  >
                    Burn / Day
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-bold text-slate-700 text-right whitespace-nowrap"
                  >
                    Days to Stockout
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-bold text-slate-700 whitespace-nowrap"
                  >
                    Stock Risk
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-bold text-slate-700 whitespace-nowrap"
                  >
                    Expiry Horizon
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-bold text-slate-700 text-right whitespace-nowrap"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {items.map((item) => {
                  const matchedProposal = proposalByRecipient.get(item.id);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3.5 align-middle">
                        <div className="font-semibold text-slate-900">
                          {item.medicine.displayName}
                        </div>
                        <div className="text-xs text-slate-600 font-mono">
                          Batch {item.batchNumber}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-middle">
                        <div className="font-medium text-slate-900">{item.facility.code}</div>
                        <div className="text-xs text-slate-600">{item.facility.name}</div>
                      </td>
                      <td className="px-4 py-3.5 align-middle text-right font-mono tabular-nums text-slate-900">
                        <span className="font-bold">{item.currentStock}</span>{' '}
                        <span className="text-xs text-slate-600">({item.minSafetyStock})</span>
                      </td>
                      <td className="px-4 py-3.5 align-middle text-right font-mono tabular-nums text-slate-800">
                        {item.effectiveDailyBurn.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 align-middle text-right font-mono tabular-nums font-bold text-slate-900">
                        {item.daysToStockout.toFixed(1)}d
                      </td>
                      <td className="px-4 py-3.5 align-middle">
                        <RiskStatusBadge level={item.riskLevel} />
                      </td>
                      <td className="px-4 py-3.5 align-middle">
                        <ExpiryStatusBadge tier={item.expiryTier} days={item.expiryDays} />
                      </td>
                      <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          {matchedProposal ? (
                            <button
                              type="button"
                              onClick={() => onReviewProposal(matchedProposal)}
                              aria-label={`Review transfer proposal for ${item.medicine.displayName} to ${item.facility.code}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md bg-sky-700 text-white text-xs font-semibold hover:bg-sky-800 transition-colors"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Transfer</span>
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => onEditRecord(item)}
                            aria-label={`Edit inventory record for ${item.medicine.displayName} at ${item.facility.code}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-md border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-100 transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
