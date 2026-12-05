import {useMemo} from 'react';
import {CheckCircle2} from 'lucide-react';
import type {
  ExplainableDecision,
  NetworkSummaryMetrics,
  SimulationConfig,
  TransferProposal,
} from '../types/supplyChain';
import {ExecutiveBriefingPanel} from './ExecutiveBriefingPanel';
import {ExplainableDecisionCard} from './ExplainableDecisionCard';

interface IntelligenceWorkspaceProps {
  decisions: ExplainableDecision[];
  proposals: TransferProposal[];
  summary: NetworkSummaryMetrics;
  simulation: SimulationConfig;
  onReviewProposal: (proposal: TransferProposal) => void;
}

/**
 * Explainable AI Decision Intelligence workspace combining an auto-generated
 * Executive Briefing panel with transparent root-cause decision cards.
 */
export function IntelligenceWorkspace({
  decisions,
  proposals,
  summary,
  simulation,
  onReviewProposal,
}: IntelligenceWorkspaceProps) {
  const proposalMap = useMemo(() => new Map(proposals.map((p) => [p.id, p])), [proposals]);

  return (
    <div className="space-y-8">
      <ExecutiveBriefingPanel
        summary={summary}
        simulation={simulation}
        decisions={decisions}
        proposals={proposals}
      />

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

        {decisions.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
            <CheckCircle2 className="w-9 h-9 text-emerald-700 mx-auto" aria-hidden="true" />
            <h3 className="text-base font-bold text-slate-900">No Active Risk Alerts</h3>
            <p className="text-sm text-slate-600">
              All filtered facilities and medicines are operating within safe stock and expiry
              thresholds.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {decisions.map((decision) => (
              <ExplainableDecisionCard
                key={decision.id}
                decision={decision}
                linkedProposal={
                  decision.relatedProposalId
                    ? proposalMap.get(decision.relatedProposalId)
                    : undefined
                }
                onReviewProposal={onReviewProposal}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
