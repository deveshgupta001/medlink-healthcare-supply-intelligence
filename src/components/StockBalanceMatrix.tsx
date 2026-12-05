import type {AnalyzedInventoryItem, Facility, MedicineCatalogItem} from '../types/supplyChain';

interface StockBalanceMatrixProps {
  allItems: AnalyzedInventoryItem[];
  facilities: Facility[];
  catalog: MedicineCatalogItem[];
}

/**
 * Renders an accessible cross-facility stock balance comparison grid
 * highlighting supply imbalances across Facility A, Facility B, and Facility C.
 */
export function StockBalanceMatrix({allItems, facilities, catalog}: StockBalanceMatrixProps) {
  return (
    <section
      aria-labelledby="matrix-heading"
      className="bg-white border border-slate-200 rounded-xl p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <div>
          <h2 id="matrix-heading" className="text-lg font-bold text-slate-900">
            Cross-Facility Stock Balance Matrix
          </h2>
          <p className="text-sm text-slate-600">
            Real-time unit distribution across Facility A, Facility B, and Facility C showing runway
            imbalances.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-600">
          Bars scaled against 120-unit network ceiling
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {catalog.map((medicine) => {
          const medRecords = facilities.map((facility) => ({
            facility,
            item: allItems.find(
              (i) => i.medicineId === medicine.id && i.facilityId === facility.id,
            ),
          }));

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
  );
}
