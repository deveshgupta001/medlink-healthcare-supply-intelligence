import {AlertTriangle, ArrowRightLeft, CheckCircle2, Info} from 'lucide-react';
import type {ExplainableDecision, TransferProposal} from '../types/supplyChain';

interface ExplainableDecisionCardProps {
  decision: ExplainableDecision;
  linkedProposal?: TransferProposal;
  onReviewProposal: (proposal: TransferProposal) => void;
}

/**
 * Displays one structured Explainable AI decision card detailing root cause,
 * impacted facilities, recommended action, and projected clinical impact.
 */
export function ExplainableDecisionCard({
  decision,
  linkedProposal,
  onReviewProposal,
}: ExplainableDecisionCardProps) {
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

  const severityLabel =
    decision.severity === 'critical'
      ? 'Critical'
      : decision.severity === 'warning'
        ? 'Warning'
        : 'Advisory';

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold shrink-0 ${severityColors}`}
          >
            <SeverityIcon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{severityLabel}</span>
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
}
