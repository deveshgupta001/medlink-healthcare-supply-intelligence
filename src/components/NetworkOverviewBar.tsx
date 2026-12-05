import {RotateCcw, Search, SlidersHorizontal} from 'lucide-react';
import type {
  Facility,
  NetworkSummaryMetrics,
  RiskLevel,
  SimulationConfig,
} from '../types/supplyChain';

interface NetworkOverviewBarProps {
  summary: NetworkSummaryMetrics;
  simulation: SimulationConfig;
  facilities: Facility[];
  selectedFacilityId: string;
  selectedRisk: RiskLevel | 'all';
  searchQuery: string;
  onFacilityChange: (facilityId: string) => void;
  onRiskChange: (risk: RiskLevel | 'all') => void;
  onSearchChange: (query: string) => void;
  onSimulationChange: (patch: Partial<SimulationConfig>) => void;
  onResetSimulation: () => void;
}

/**
 * Executive KPI summary band paired with interactive what-if simulation
 * and inventory filter controls.
 */
export function NetworkOverviewBar({
  summary,
  simulation,
  facilities,
  selectedFacilityId,
  selectedRisk,
  searchQuery,
  onFacilityChange,
  onRiskChange,
  onSearchChange,
  onSimulationChange,
  onResetSimulation,
}: NetworkOverviewBarProps) {
  return (
    <section aria-labelledby="overview-heading" className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-sky-800 tracking-wide mb-1">
            Regional Multi-Facility Pharmacy Network · Last-Mile Supply Control
          </p>
          <h1
            id="overview-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
          >
            Preventing Essential Medicine Stockouts Before They Happen
          </h1>
        </div>
        <button
          type="button"
          onClick={onResetSimulation}
          className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Reset Simulation</span>
        </button>
      </div>

      {/* Four-column executive KPI strip */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        aria-label="Network supply-chain summary metrics"
      >
        <article className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-600">Critical Stockout Alerts</p>
          <p className="mt-2 text-3xl font-bold text-red-800 font-mono tabular-nums">
            {summary.criticalCount}
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {summary.warningCount} additional warning batches (&lt; 14d)
          </p>
        </article>

        <article className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-600">Units at Expiry Risk</p>
          <p className="mt-2 text-3xl font-bold text-amber-800 font-mono tabular-nums">
            {summary.totalUnitsAtExpiryRisk}
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            Across {summary.expiryRiskBatchCount} batches expiring within 90d
          </p>
        </article>

        <article className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-600">Redistribution Matches</p>
          <p className="mt-2 text-3xl font-bold text-sky-800 font-mono tabular-nums">
            {summary.activeTransferProposals}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Donor-to-shortage transfers ready for review
          </p>
        </article>

        <article className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-600">Procurement Reorder Lines</p>
          <p className="mt-2 text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {summary.pendingReorderCount}
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {summary.totalUnitsInNetwork.toLocaleString()} total units across {summary.totalSkusTracked}{' '}
            facility SKUs
          </p>
        </article>
      </div>

      {/* What-If Simulation & Filter Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <SlidersHorizontal className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />
          <h2>Interactive What-If Simulation &amp; Network Filters</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label
              htmlFor="sim-demand-surge"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Demand Surge:{' '}
              <span className="font-mono tabular-nums text-sky-800">
                +{simulation.demandSurgePercent}%
              </span>
            </label>
            <input
              id="sim-demand-surge"
              type="range"
              min={0}
              max={150}
              step={10}
              value={simulation.demandSurgePercent}
              aria-valuetext={`+${simulation.demandSurgePercent} percent demand surge`}
              onChange={(event) =>
                onSimulationChange({demandSurgePercent: Number(event.target.value)})
              }
              aria-describedby="sim-demand-help"
              className="w-full h-10 accent-sky-700 cursor-pointer"
            />
            <p id="sim-demand-help" className="text-xs text-slate-600">
              Simulates sudden patient intake spikes
            </p>
          </div>

          <div>
            <label
              htmlFor="sim-lead-time"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Lead-Time Shift:{' '}
              <span className="font-mono tabular-nums text-sky-800">
                {simulation.leadTimeShiftDays >= 0
                  ? `+${simulation.leadTimeShiftDays}d`
                  : `${simulation.leadTimeShiftDays}d`}
              </span>
            </label>
            <input
              id="sim-lead-time"
              type="range"
              min={-3}
              max={14}
              step={1}
              value={simulation.leadTimeShiftDays}
              aria-valuetext={`${simulation.leadTimeShiftDays >= 0 ? `+${simulation.leadTimeShiftDays}` : simulation.leadTimeShiftDays} days lead-time shift`}
              onChange={(event) =>
                onSimulationChange({leadTimeShiftDays: Number(event.target.value)})
              }
              aria-describedby="sim-lead-help"
              className="w-full h-10 accent-sky-700 cursor-pointer"
            />
            <p id="sim-lead-help" className="text-xs text-slate-600">
              Models supplier delivery delays
            </p>
          </div>

          <div>
            <label
              htmlFor="filter-facility"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Filter by Facility
            </label>
            <select
              id="filter-facility"
              value={selectedFacilityId}
              onChange={(event) => onFacilityChange(event.target.value)}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
            >
              <option value="all">All Network Facilities</option>
              {facilities.map((facility) => (
                <option key={facility.id} value={facility.id}>
                  {facility.displayName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-risk"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Filter by Risk Status
            </label>
            <select
              id="filter-risk"
              value={selectedRisk}
              onChange={(event) => onRiskChange(event.target.value as RiskLevel | 'all')}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
            >
              <option value="all">All Risk Levels</option>
              <option value="critical">Critical (&lt; 7 days)</option>
              <option value="warning">Warning (7–14 days)</option>
              <option value="optimal">Optimal</option>
              <option value="surplus">Surplus</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-search"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Search Medicine or Batch
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="filter-search"
                type="search"
                value={searchQuery}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="e.g., Medicine X, AMX..."
                className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-600"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
