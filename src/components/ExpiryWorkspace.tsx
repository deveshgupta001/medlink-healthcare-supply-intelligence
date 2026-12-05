import {useMemo, useState} from 'react';
import {ArrowRightLeft, CalendarClock, CheckCircle2} from 'lucide-react';
import type {AnalyzedInventoryItem, ExpiryTier, TransferProposal} from '../types/supplyChain';
import {formatFacilityShortName} from '../utils/formatters';
import {ExpiryStatusBadge} from './StatusBadge';

interface ExpiryWorkspaceProps {
  items: AnalyzedInventoryItem[];
  proposals: TransferProposal[];
  onReviewProposal: (proposal: TransferProposal) => void;
}

type HorizonFilter = 'all' | Exclude<ExpiryTier, 'safe'>;

/**
 * Medicine Expiry Intelligence workspace tracking 30/60/90-day batches,
 * projected unconsumed waste, and priority usage or transfer mitigation.
 */
export function ExpiryWorkspace({items, proposals, onReviewProposal}: ExpiryWorkspaceProps) {
  const [horizon, setHorizon] = useState<HorizonFilter>('all');

  const expiringItems = useMemo(() => {
    return items
      .filter((item) => {
        if (item.expiryTier === 'safe') {
          return false;
        }
        if (horizon === '30d') {
          return item.expiryDays <= 30;
        }
        if (horizon === '60d') {
          return item.expiryDays <= 60;
        }
        if (horizon === '90d') {
          return item.expiryDays <= 90;
        }
        return true;
      })
      .sort((a, b) => a.expiryDays - b.expiryDays);
  }, [items, horizon]);

  const totalAtRiskUnits = useMemo(
    () => expiringItems.reduce((sum, item) => sum + item.projectedExpiryWasteUnits, 0),
    [expiringItems],
  );

  const totalAtRiskValue = useMemo(
    () =>
      expiringItems.reduce(
        (sum, item) => sum + item.projectedExpiryWasteUnits * item.medicine.unitCostUsd,
        0,
      ),
    [expiringItems],
  );

  const proposalByDonor = useMemo(() => {
    const map = new Map<string, TransferProposal>();
    for (const p of proposals) {
      if (!map.has(p.donorRecordId)) {
        map.set(p.donorRecordId, p);
      }
    }
    return map;
  }, [proposals]);

  return (
    <section aria-labelledby="expiry-heading" className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 id="expiry-heading" className="text-lg font-bold text-slate-900">
            Medicine Expiry Intelligence &amp; Waste Prevention
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Identifies batches where local consumption cannot finish current stock before expiry
            and surfaces priority redistribution or FEFO dispensing actions.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter batches by expiry window"
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 self-start"
        >
          {(
            [
              {id: 'all', label: 'All (≤ 90d)'},
              {id: '30d', label: '≤ 30 Days'},
              {id: '60d', label: '≤ 60 Days'},
              {id: '90d', label: '≤ 90 Days'},
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setHorizon(option.id)}
              aria-pressed={horizon === option.id}
              className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                horizon === option.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <article className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-600">Expiring Batches Flagged</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {expiringItems.length}
          </p>
        </article>
        <article className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-600">Projected Unconsumed Units</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-800">
            {totalAtRiskUnits}
          </p>
        </article>
        <article className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-600">Estimated Value at Risk</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-red-800">
            ${totalAtRiskValue.toLocaleString()}
          </p>
        </article>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {expiringItems.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" aria-hidden="true" />
            <h3 className="text-base font-bold text-slate-900">
              No Expiring Batches in Selected Window
            </h3>
            <p className="text-sm text-slate-600">
              All monitored medicines within this horizon are projected to be consumed safely.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <caption className="sr-only">
                Expiring medicine batches with projected consumption, waste units, and mitigation
                recommendations
              </caption>
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700">
                    Medicine &amp; Batch
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700">
                    Facility
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700">
                    Expiry Window
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700 text-right">
                    On Hand
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700 text-right">
                    Used Before Expiry
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700 text-right">
                    Projected Waste
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700">
                    Recommended Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {expiringItems.map((item) => {
                  const donorProposal = proposalByDonor.get(item.id);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3.5 align-middle">
                        <div className="font-semibold text-slate-900">
                          {item.medicine.displayName}
                        </div>
                        <div className="text-xs text-slate-600 font-mono">{item.batchNumber}</div>
                      </td>
                      <td className="px-4 py-3.5 align-middle text-slate-800 font-medium">
                        {item.facility.displayName}
                      </td>
                      <td className="px-4 py-3.5 align-middle">
                        <ExpiryStatusBadge tier={item.expiryTier} days={item.expiryDays} />
                      </td>
                      <td className="px-4 py-3.5 align-middle text-right font-mono tabular-nums text-slate-900">
                        {item.currentStock}
                      </td>
                      <td className="px-4 py-3.5 align-middle text-right font-mono tabular-nums text-slate-700">
                        {item.projectedConsumedBeforeExpiry}
                      </td>
                      <td className="px-4 py-3.5 align-middle text-right font-mono tabular-nums font-bold text-amber-800">
                        {item.projectedExpiryWasteUnits} u
                      </td>
                      <td className="px-4 py-3.5 align-middle">
                        {donorProposal ? (
                          <button
                            type="button"
                            onClick={() => onReviewProposal(donorProposal)}
                            aria-label={`Transfer excess ${item.medicine.displayName} from ${item.facility.code}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md bg-sky-700 text-white text-xs font-semibold hover:bg-sky-800 transition-colors"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              Transfer {donorProposal.recommendedUnits} u to{' '}
                              {formatFacilityShortName(donorProposal.recipientFacilityName)}
                            </span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                            <CalendarClock className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                            <span>Prioritize FEFO local dispensing</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
