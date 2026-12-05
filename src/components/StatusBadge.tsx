import {AlertTriangle, ArrowUpRight, CheckCircle2, Clock} from 'lucide-react';
import type {ExpiryTier, ProcurementRecommendation, RiskLevel} from '../types/supplyChain';

interface RiskStatusProps {
  level: RiskLevel;
}

const RISK_META: Record<
  RiskLevel,
  {label: string; classes: string; Icon: typeof AlertTriangle}
> = {
  critical: {
    label: 'Critical',
    classes: 'bg-red-50 text-red-900 border-red-300',
    Icon: AlertTriangle,
  },
  warning: {
    label: 'Warning',
    classes: 'bg-amber-50 text-amber-900 border-amber-300',
    Icon: Clock,
  },
  optimal: {
    label: 'Optimal',
    classes: 'bg-emerald-50 text-emerald-900 border-emerald-300',
    Icon: CheckCircle2,
  },
  surplus: {
    label: 'Surplus',
    classes: 'bg-sky-50 text-sky-900 border-sky-300',
    Icon: ArrowUpRight,
  },
};

/**
 * High-contrast risk state indicator pairing color, border, icon, and text label.
 */
export function RiskStatusBadge({level}: RiskStatusProps) {
  const {label, classes, Icon} = RISK_META[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold whitespace-nowrap ${classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

interface ExpiryStatusProps {
  tier: ExpiryTier;
  days: number;
}

const EXPIRY_META: Record<ExpiryTier, {prefix: string; classes: string; Icon: typeof Clock}> = {
  '30d': {
    prefix: '30d Risk',
    classes: 'bg-red-50 text-red-900 border-red-300',
    Icon: AlertTriangle,
  },
  '60d': {
    prefix: '60d Risk',
    classes: 'bg-amber-50 text-amber-900 border-amber-300',
    Icon: Clock,
  },
  '90d': {
    prefix: '90d Watch',
    classes: 'bg-sky-50 text-sky-900 border-sky-300',
    Icon: Clock,
  },
  safe: {
    prefix: 'Stable',
    classes: 'bg-slate-100 text-slate-800 border-slate-300',
    Icon: CheckCircle2,
  },
};

/**
 * High-contrast expiry horizon indicator displaying risk tier and exact remaining days.
 */
export function ExpiryStatusBadge({tier, days}: ExpiryStatusProps) {
  const {prefix, classes, Icon} = EXPIRY_META[tier];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold whitespace-nowrap tabular-nums ${classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>
        {prefix} · {days}d
      </span>
    </span>
  );
}

interface ProcurementUrgencyProps {
  urgency: ProcurementRecommendation['urgency'];
}

const PROCUREMENT_META: Record<
  ProcurementRecommendation['urgency'],
  {label: string; classes: string; Icon: typeof AlertTriangle}
> = {
  immediate: {
    label: 'Immediate PO',
    classes: 'bg-red-50 text-red-900 border-red-300',
    Icon: AlertTriangle,
  },
  scheduled: {
    label: 'Schedule PO',
    classes: 'bg-amber-50 text-amber-900 border-amber-300',
    Icon: Clock,
  },
  adequate: {
    label: 'Covered',
    classes: 'bg-emerald-50 text-emerald-900 border-emerald-300',
    Icon: CheckCircle2,
  },
};

/**
 * High-contrast procurement urgency indicator pairing icon and clear label.
 */
export function ProcurementUrgencyBadge({urgency}: ProcurementUrgencyProps) {
  const {label, classes, Icon} = PROCUREMENT_META[urgency];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold whitespace-nowrap ${classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
