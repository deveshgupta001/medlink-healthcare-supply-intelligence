import {useState} from 'react';
import {AlertTriangle, ArrowRightLeft, BrainCircuit, CheckCircle2, Info, Sparkles} from 'lucide-react';
import type {
  BriefingRequestPayload,
  BriefingResponsePayload,
  ExplainableDecision,
  NetworkSummaryMetrics,
  SimulationConfig,
  TransferProposal,
} from '../types/supplyChain';

interface IntelligenceWorkspaceProps {
  decisions: ExplainableDecision[];
  proposals: TransferProposal[];
  summary: NetworkSummaryMetrics;
  simulation: SimulationConfig;
  onReviewProposal: (proposal: TransferProposal) => void;
}

/**
 * Explainable AI Decision Intelligence workspace combining deterministic
 * root-cause explanations with on-demand server-side Gemini executive briefings.
 */
export function IntelligenceWorkspace({
  decisions,
  proposals,
  summary,
  simulation,
  onReviewProposal,
}: IntelligenceWorkspaceProps) {
  const [briefing, setBriefing] = useState<BriefingResponsePayload | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const proposalMap = new Map(proposals.map((p) => [p.id, p]));

  const handleGenerateBriefing = async () => {
    setIsLoading(true);
    setErrorMessage(null);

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

      const data = (await response.json()) as Partial<BriefingResponsePayload> & {error?: string};
      if (!response.ok) {
        throw new Error(data.error || 'Unable to generate executive AI briefing.');
      }

      if (!data.executiveSummary) {
        throw new Error('AI briefing returned an incomplete response.');
      }

      setBriefing({
        executiveSummary: data.executiveSummary,
        priorityActions: Array.isArray(data.priorityActions) ? data.priorityActions : [],
        riskWatchout: data.riskWatchout ?? '',
        generatedAtIso: data.generatedAtIso ?? new Date().toISOString(),
        model: data.model ?? 'gemini-4-hydrogen',
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to reach the AI briefing endpoint. Verify server configuration.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Live Gemini AI Executive Briefing */}
      <section aria-labelledby="ai-briefing-heading" className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-sky-700 shrink-0" aria-hidden="true" />
              <h2 id="ai-briefing-heading" className="text-lg font-bold text-slate-900">
                Executive AI Supply-Chain Briefing
              </h2>
            </div>
            <p className="text-sm text-slate-600 mt-0.5">
              Synthesizes current network stockout predictions, expiry risks, and simulation
              parameters into an executive action summary.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGenerateBriefing}
            disabled={isLoading}
            aria-busy={isLoading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isLoading ? 'Generating Briefing...' : 'Generate AI Briefing'}</span>
          </button>
        </div>

        {isLoading ? (
          <div className="space-y-3 animate-pulse" aria-label="Loading AI executive briefing">
            <div className="h-4 bg-slate-200 rounded w-3/4" />
            <div className="h-4 bg-slate-200 rounded w-5/6" />
            <div className="h-4 bg-slate-200 rounded w-2/3" />
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="p-4 rounded-lg border border-red-300 bg-red-50 text-red-900 text-sm flex items-start gap-2.5"
          >
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">AI Briefing Unavailable</p>
              <p className="mt-0.5">{errorMessage}</p>
            </div>
          </div>
        ) : null}

        {briefing && !isLoading ? (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Executive Summary</h3>
              <p className="text-sm text-slate-800 leading-relaxed mt-1">
                {briefing.executiveSummary}
              </p>
            </div>

            {briefing.priorityActions.length > 0 ? (
              <div>
                <h3 className="text-sm font-bold text-slate-900">Top Priority Actions</h3>
                <ul className="mt-1.5 space-y-1.5 text-sm text-slate-800 list-disc pl-5">
                  {briefing.priorityActions.map((action, index) => (
                    <li key={index}>{action}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {briefing.riskWatchout ? (
              <div className="pt-2 border-t border-slate-200">
                <p className="text-xs font-bold text-amber-900">Secondary Risk Watchout</p>
                <p className="text-sm text-slate-800 mt-0.5">{briefing.riskWatchout}</p>
              </div>
            ) : null}
          </div>
        ) : !isLoading && !errorMessage ? (
          <p className="text-sm text-slate-600">
            Select <strong>Generate AI Briefing</strong> to produce a live executive synthesis of the
            current simulation state. Deterministic root-cause explanations remain updated below in
            real time.
          </p>
        ) : null}
      </section>

      {/* Deterministic Explainable AI Decision Feed */}
      <section aria-labelledby="explainable-feed-heading" className="space-y-4">
        <div>
          <h2 id="explainable-feed-heading" className="text-lg font-bold text-slate-900">
            Explainable Decision Reasoning
          </h2>
          <p className="text-sm text-slate-600">
            Transparent audit trail detailing why each risk occurs, affected facilities, and the
            exact mitigating supply-chain action.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {decisions.map((decision) => {
            const linkedProposal = decision.relatedProposalId
              ? proposalMap.get(decision.relatedProposalId)
              : undefined;
            const SeverityIcon =
              decision.severity === 'critical'
                ? AlertTriangle
                : decision.severity === 'warning'
                  ? Info
                  : CheckCircle2;
            const severityColors =
              decision.severity === 'critical'
                ? 'bg-red-50 text-red-900 border-red-300'
                : decision.severity === 'warning'
                  ? 'bg-amber-50 text-amber-900 border-amber-300'
                  : 'bg-sky-50 text-sky-900 border-sky-300';

            return (
              <article
                key={decision.id}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold shrink-0 ${severityColors}`}
                    >
                      <SeverityIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {decision.severity === 'critical'
                          ? 'Critical'
                          : decision.severity === 'warning'
                            ? 'Warning'
                            : 'Advisory'}
                      </span>
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{decision.title}</h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Affected: {decision.affectedFacilities.join(' · ')}
                      </p>
                    </div>
                  </div>

                  {linkedProposal ? (
                    <button
                      type="button"
                      onClick={() => onReviewProposal(linkedProposal)}
                      aria-label={`Open transfer proposal for ${decision.title}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-sky-700 text-white text-xs font-semibold hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0 self-start"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open Transfer Proposal</span>
                    </button>
                  ) : null}
                </div>

                <dl className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm bg-slate-50 border border-slate-200 rounded-lg p-4">
                  <div>
                    <dt className="text-xs font-bold text-slate-700">Why It Is Happening</dt>
                    <dd className="mt-1 text-slate-800 leading-relaxed">{decision.whyHappening}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold text-slate-700">Recommended Action</dt>
                    <dd className="mt-1 text-slate-900 font-medium leading-relaxed">
                      {decision.recommendedAction}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold text-slate-700">Projected Impact</dt>
                    <dd className="mt-1 text-emerald-900 font-medium leading-relaxed">
                      {decision.expectedImpact}
                    </dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
