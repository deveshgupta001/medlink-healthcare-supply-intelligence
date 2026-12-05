import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {BrainCircuit, RefreshCw} from 'lucide-react';
import type {
  BriefingRequestPayload,
  BriefingResponsePayload,
  ExplainableDecision,
  NetworkSummaryMetrics,
  SimulationConfig,
  TransferProposal,
} from '../types/supplyChain';
import {generateDeterministicBriefing} from '../utils/supplyChainEngine';

interface ExecutiveBriefingPanelProps {
  summary: NetworkSummaryMetrics;
  simulation: SimulationConfig;
  decisions: ExplainableDecision[];
  proposals: TransferProposal[];
}

/**
 * Auto-generated Executive AI Supply-Chain Briefing panel.
 * Attempts server-side Gemini synthesis when available and seamlessly uses
 * deterministic client-side intelligence on static hosts or offline mode.
 */
export function ExecutiveBriefingPanel({
  summary,
  simulation,
  decisions,
  proposals,
}: ExecutiveBriefingPanelProps) {
  const deterministicBriefing = useMemo(
    () => generateDeterministicBriefing(summary, simulation, decisions, proposals),
    [summary, simulation, decisions, proposals],
  );

  const stateSignature = useMemo(
    () =>
      JSON.stringify({
        summary,
        simulation,
        topIds: decisions.slice(0, 4).map((d) => d.id),
      }),
    [summary, simulation, decisions],
  );

  const [liveAiBriefing, setLiveAiBriefing] = useState<{
    signature: string;
    payload: BriefingResponsePayload;
  } | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const hasAutoFetchedRef = useRef(false);

  const activeBriefing =
    liveAiBriefing && liveAiBriefing.signature === stateSignature
      ? liveAiBriefing.payload
      : deterministicBriefing;

  const requestBriefing = useCallback(async () => {
    setIsRefreshing(true);

    const payload: BriefingRequestPayload = {
      summary,
      simulation,
      topDecisions: decisions.slice(0, 5).map((d) => ({
        severity: d.severity,
        title: d.title,
        whyHappening: d.whyHappening,
        recommendedAction: d.recommendedAction,
        expectedImpact: d.expectedImpact,
      })),
      topTransfers: proposals.slice(0, 5).map((p) => ({
        medicineDisplayName: p.medicineDisplayName,
        donorFacilityName: p.donorFacilityName,
        recipientFacilityName: p.recipientFacilityName,
        recommendedUnits: p.recommendedUnits,
        expiryUnitsSaved: p.expiryUnitsSaved,
        distanceKm: p.distanceKm,
      })),
    };

    try {
      const response = await fetch('/api/ai/briefing', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = (await response.json()) as Partial<BriefingResponsePayload>;
        if (data.executiveSummary) {
          setLiveAiBriefing({
            signature: stateSignature,
            payload: {
              executiveSummary: data.executiveSummary,
              priorityActions: Array.isArray(data.priorityActions) ? data.priorityActions : [],
              riskWatchout: data.riskWatchout ?? '',
              generatedAtIso: data.generatedAtIso ?? new Date().toISOString(),
              model: data.model ?? 'gemini-4-hydrogen',
            },
          });
          return;
        }
      }
      setLiveAiBriefing(null);
    } catch {
      setLiveAiBriefing(null);
    } finally {
      setIsRefreshing(false);
    }
  }, [summary, simulation, decisions, proposals, stateSignature]);

  useEffect(() => {
    if (hasAutoFetchedRef.current) {
      return;
    }
    hasAutoFetchedRef.current = true;
    void requestBriefing();
  }, [requestBriefing]);

  const isGeminiSource = activeBriefing.model !== 'deterministic-supply-intelligence';

  return (
    <section
      aria-labelledby="ai-briefing-heading"
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BrainCircuit className="w-5 h-5 text-sky-700 shrink-0" aria-hidden="true" />
            <h2 id="ai-briefing-heading" className="text-lg font-bold text-slate-900">
              Executive AI Supply-Chain Briefing
            </h2>
          </div>
          <p className="text-sm text-slate-600 mt-0.5">
            {isGeminiSource
              ? 'Live AI synthesis grounded in current network stockout, expiry, and redistribution metrics.'
              : 'Synthesized directly from live network inventory, stockout runway, expiry waste, and redistribution metrics.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void requestBriefing()}
          disabled={isRefreshing}
          aria-busy={isRefreshing}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`w-4 h-4 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{isRefreshing ? 'Updating Briefing...' : 'Regenerate Briefing'}</span>
        </button>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Executive Summary</h3>
          <p className="text-sm text-slate-800 leading-relaxed mt-1">
            {activeBriefing.executiveSummary}
          </p>
        </div>

        {activeBriefing.priorityActions.length > 0 ? (
          <div>
            <h3 className="text-sm font-bold text-slate-900">Top Priority Actions</h3>
            <ul className="mt-1.5 space-y-1.5 text-sm text-slate-800 list-disc pl-5">
              {activeBriefing.priorityActions.map((action, index) => (
                <li key={index}>{action}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {activeBriefing.riskWatchout ? (
          <div className="pt-2 border-t border-slate-200">
            <p className="text-xs font-bold text-amber-900">Secondary Risk Watchout</p>
            <p className="text-sm text-slate-800 mt-0.5">{activeBriefing.riskWatchout}</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
