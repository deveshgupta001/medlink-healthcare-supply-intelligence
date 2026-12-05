import {AlertTriangle, CheckCircle2, Clock, Download} from 'lucide-react';
import type {ProcurementRecommendation} from '../types/supplyChain';

interface ProcurementWorkspaceProps {
  plans: ProcurementRecommendation[];
}

function escapeCsvField(value: string | number): string {
  const str = String(value);
  // Neutralize spreadsheet formula triggers before RFC 4180 quoting
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

/**
 * Intelligent Procurement Planning workspace calculating lead-time-adjusted
 * purchase order quantities after factoring planned transfers.
 */
export function ProcurementWorkspace({plans}: ProcurementWorkspaceProps) {
  const actionablePlans = plans.filter((p) => p.recommendedOrderUnits > 0);
  const totalEstimatedSpend = actionablePlans.reduce((sum, p) => sum + p.estimatedCostUsd, 0);

  const handleExportCsv = () => {
    const headers = [
      'Facility',
      'Medicine',
      'Current Stock',
      'Daily Burn',
      'Lead Time Days',
      'Reorder Point',
      'Net After Transfers',
      'Recommended Order Units',
      'Estimated Cost USD',
      'Urgency',
    ];
    const rows = plans.map((p) =>
      [
        p.facilityName,
        p.medicineDisplayName,
        p.currentStock,
        p.effectiveDailyBurn,
        p.effectiveLeadTimeDays,
        p.reorderPointUnits,
        p.netProjectedAfterTransfers,
        p.recommendedOrderUnits,
        p.estimatedCostUsd,
        p.urgency,
      ]
        .map(escapeCsvField)
        .join(','),
    );
    const csvContent = [headers.map(escapeCsvField).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'medlink-procurement-plan.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section aria-labelledby="procurement-heading" className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 id="procurement-heading" className="text-lg font-bold text-slate-900">
            Intelligent Procurement &amp; Reorder Planner
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Calculates net replenishment requirements after internal transfers using effective daily
            burn rates and supplier lead times.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right">
            <p className="text-xs font-semibold text-slate-600">Projected PO Total</p>
            <p className="text-lg font-bold font-mono tabular-nums text-slate-900">
              ${totalEstimatedSpend.toLocaleString()}
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            aria-label="Download procurement purchase order plan as CSV"
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <caption className="sr-only">
              Intelligent procurement recommendations by facility, medicine, lead time, and order
              quantity
            </caption>
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700">
                  Facility &amp; Medicine
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700 text-right">
                  Current
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700 text-right">
                  Net Post-Transfer
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700 text-right">
                  Lead Time
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700 text-right">
                  Reorder Point
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700 text-right">
                  Order Qty
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700 text-right">
                  Est. Cost
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-bold text-slate-700">
                  Urgency
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {plans.map((plan) => (
                <tr key={plan.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3.5 align-middle">
                    <div className="font-semibold text-slate-900">{plan.medicineDisplayName}</div>
                    <div className="text-xs text-slate-600">{plan.facilityName}</div>
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right font-mono tabular-nums text-slate-900">
                    {plan.currentStock}
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right font-mono tabular-nums text-slate-800">
                    {plan.netProjectedAfterTransfers}
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right font-mono tabular-nums text-slate-800">
                    {plan.effectiveLeadTimeDays}d
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right font-mono tabular-nums text-slate-800">
                    {plan.reorderPointUnits}
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right font-mono tabular-nums font-bold text-sky-900">
                    {plan.recommendedOrderUnits}
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right font-mono tabular-nums text-slate-900">
                    ${plan.estimatedCostUsd.toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    {plan.urgency === 'immediate' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border bg-red-50 text-red-900 border-red-300 text-xs font-semibold whitespace-nowrap">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Immediate PO</span>
                      </span>
                    ) : plan.urgency === 'scheduled' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border bg-amber-50 text-amber-900 border-amber-300 text-xs font-semibold whitespace-nowrap">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Schedule PO</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border bg-emerald-50 text-emerald-900 border-emerald-300 text-xs font-semibold whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Covered</span>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
