import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  Compass,
  TrainFront,
  Utensils,
} from 'lucide-react';
import type { BudgetAssessment, CostBreakdown } from '../types';
import { formatInr } from '../data/tripConfig';

interface BudgetBreakdownProps {
  costBreakdown: CostBreakdown;
  budgetAssessment: BudgetAssessment;
  travellers: number;
  days: number;
  isDark?: boolean;
  reduceMotion?: boolean;
  onEditBudget: () => void;
}

export function BudgetBreakdown({
  costBreakdown,
  budgetAssessment,
  travellers,
  days,
  isDark = false,
  reduceMotion = false,
  onEditBudget,
}: BudgetBreakdownProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const total = Math.max(1, costBreakdown.totalEstimatedInr);

  const categories = [
    {
      key: 'travel',
      label: 'Travel',
      amount: costBreakdown.travelInr,
      note: costBreakdown.travelNote,
      hex: isDark ? '#E3A21A' : '#5A1E24',
      textClass: 'text-[#5A1E24]',
      bgClass: 'bg-[#5A1E24]/10',
      Icon: TrainFront,
    },
    {
      key: 'stay',
      label: 'Stay',
      amount: costBreakdown.stayInr,
      note: costBreakdown.stayNote,
      hex: isDark ? '#8EA380' : '#4A5F46',
      textClass: 'text-[#4A5F46]',
      bgClass: 'bg-[#4A5F46]/12',
      Icon: BedDouble,
    },
    {
      key: 'food',
      label: 'Food',
      amount: costBreakdown.foodInr,
      note: costBreakdown.foodNote,
      hex: isDark ? '#F0BC4D' : '#E3A21A',
      textClass: 'text-[#8F6309]',
      bgClass: 'bg-[#E3A21A]/18',
      Icon: Utensils,
    },
    {
      key: 'activities',
      label: 'Activities',
      amount: costBreakdown.activitiesInr,
      note: costBreakdown.activitiesNote,
      hex: isDark ? '#D67A82' : '#7B2B33',
      textClass: 'text-[#7B2B33]',
      bgClass: 'bg-[#5A1E24]/12',
      Icon: Compass,
    },
  ];

  const radius = 78;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  const segments = categories.map((cat) => {
    const ratio = cat.amount / total;
    const length = Math.max(0, ratio * circumference);
    const segment = {
      ...cat,
      ratio,
      pct: Math.round(ratio * 100),
      targetLength: Math.max(0, length - 3),
      dasharray: `${Math.max(0, length - 3)} ${circumference}`,
      dashoffset: -runningOffset,
    };
    runningOffset += length;
    return segment;
  });

  const activeSegment = hoveredKey ? segments.find((s) => s.key === hoveredKey) : null;
  const isLow = budgetAssessment.isLow;
  const isTight = budgetAssessment.isTight;

  const bannerClasses = isLow
    ? 'bg-[#EFE0DC] border-[#5A1E24]/35 text-[#1E2A24]'
    : isTight
      ? 'bg-[#F3EAD4] border-[#E3A21A]/45 text-[#1E2A24]'
      : 'bg-[#A8B89A]/35 border-[#4A5F46]/30 text-[#1E2A24]';

  const iconColor = isLow
    ? 'text-[#7B2B33]'
    : isTight
      ? 'text-[#8F6309]'
      : 'text-[#4A5F46]';

  const meterHex = isLow
    ? isDark ? '#D67A82' : '#5A1E24'
    : isTight
      ? isDark ? '#F0BC4D' : '#E3A21A'
      : isDark ? '#8EA380' : '#4A5F46';

  // Budget meter calculation (clamped visually to 100% track width; when over budget, marker shows where user budget sits)
  const userBudget = Math.max(1, budgetAssessment.userBudgetInr);
  const rawPct = Math.round((costBreakdown.totalEstimatedInr / userBudget) * 100);
  const overBudget = costBreakdown.totalEstimatedInr > userBudget;
  const barFillPct = overBudget
    ? 100
    : Math.min(100, Math.max(6, (costBreakdown.totalEstimatedInr / userBudget) * 100));
  const budgetMarkPct = overBudget
    ? Math.max(22, Math.min(92, (userBudget / costBreakdown.totalEstimatedInr) * 100))
    : 100;

  const perPersonEst =
    travellers > 0 ? costBreakdown.totalEstimatedInr / travellers : costBreakdown.totalEstimatedInr;

  return (
    <motion.section
      id="budget"
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.35 }}
      className="scroll-mt-20 space-y-5"
    >
      {/* Budget Warning / Status Banner + Animated Budget Meter */}
      <div className={`rounded-2xl border p-5 sm:p-6 space-y-5 ${bannerClasses}`}>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className={`mt-0.5 shrink-0 ${iconColor}`}>
              {isLow || isTight ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h2 className="font-display text-lg sm:text-xl leading-snug text-[#1E2A24]">
                  {budgetAssessment.headline}
                </h2>
                <span className={`text-xs font-semibold ${iconColor}`}>
                  {isLow ? 'Budget warning' : isTight ? 'Slim buffer' : 'On target'}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-[#1E2A24]/78 max-w-2xl">
                {budgetAssessment.explanation}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onEditBudget}
            className="press-btn self-start sm:self-center min-h-[40px] px-5 rounded-full bg-[#5A1E24] hover:bg-[#46161B] text-[#EFE4CF] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Adjust budget
          </button>
        </div>

        {/* Animated Budget Meter */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold tabular-nums text-[#1E2A24]/80">
            <span>
              Est. {formatInr(costBreakdown.totalEstimatedInr)}{' '}
              <span className={iconColor}>({rawPct}% of budget)</span>
            </span>
            <span>Budget: {formatInr(userBudget)}</span>
          </div>
          <div className="relative h-3.5 w-full rounded-full bg-[#1E2A24]/12 overflow-hidden">
            <motion.div
              initial={reduceMotion ? { width: `${barFillPct}%` } : { width: '0%' }}
              whileInView={{ width: `${barFillPct}%` }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              style={{ backgroundColor: meterHex }}
              className="absolute inset-y-0 left-0 rounded-full"
            />
            {overBudget && (
              <div
                style={{ left: `${budgetMarkPct}%` }}
                aria-hidden="true"
                className="absolute inset-y-0 w-0.5 bg-[#1E2A24]/75"
              />
            )}
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#1E2A24]/65 tabular-nums">
            <span>₹0</span>
            <span>
              {overBudget
                ? `₹${Math.round(userBudget).toLocaleString('en-IN')} limit marked`
                : `${formatInr(Math.max(0, userBudget - costBreakdown.totalEstimatedInr))} cushion left`}
            </span>
          </div>
        </div>

        {budgetAssessment.savingTips.length > 0 && (isLow || isTight) && (
          <div className="pt-4 border-t border-[#1E2A24]/10">
            <p className="text-xs font-semibold text-[#1E2A24]/70 mb-2.5">
              Ways to stretch this budget
            </p>
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm leading-snug text-[#1E2A24]/85">
              {budgetAssessment.savingTips.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className={`font-bold tabular-nums shrink-0 ${iconColor}`}>
                    {idx + 1}.
                  </span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Cost Breakdown Card */}
      <div className="card-surface rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <h3 className="font-display text-2xl text-[#1E2A24]">
              Cost breakdown
            </h3>
            <p className="text-sm text-[#1E2A24]/68 mt-0.5 tabular-nums">
              Est. INR · {travellers} traveller{travellers > 1 ? 's' : ''} · {days}d · {formatInr(perPersonEst)} / person
            </p>
          </div>
          <div className="sm:text-right text-xs text-[#1E2A24]/68 tabular-nums">
            Your budget:{' '}
            <strong className="text-[#1E2A24] font-semibold">
              {formatInr(budgetAssessment.userBudgetInr)}
            </strong>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex items-center justify-center">
            <div className="relative w-56 h-56 sm:w-64 sm:h-64">
              <svg
                viewBox="0 0 210 210"
                className="w-full h-full -rotate-90"
                role="img"
                aria-label="Estimated cost breakdown donut chart"
              >
                <circle
                  cx="105"
                  cy="105"
                  r={radius}
                  fill="none"
                  stroke={isDark ? 'rgba(239,228,207,0.12)' : 'rgba(30,42,36,0.08)'}
                  strokeWidth={strokeWidth}
                />
                {segments.map((seg, idx) => {
                  const isActive = hoveredKey === seg.key;
                  return (
                    <motion.circle
                      key={seg.key}
                      cx="105"
                      cy="105"
                      r={radius}
                      fill="none"
                      stroke={seg.hex}
                      strokeLinecap="butt"
                      strokeDashoffset={seg.dashoffset}
                      initial={
                        reduceMotion
                          ? { strokeDasharray: seg.dasharray, opacity: 1 }
                          : { strokeDasharray: `0 ${circumference}`, opacity: 0.4 }
                      }
                      whileInView={{
                        strokeDasharray: seg.dasharray,
                        opacity: hoveredKey && !isActive ? 0.32 : 1,
                      }}
                      viewport={{ once: true, amount: 0.25 }}
                      animate={{
                        opacity: hoveredKey && !isActive ? 0.32 : 1,
                        strokeWidth: isActive ? strokeWidth + 5 : strokeWidth,
                      }}
                      transition={{
                        strokeDasharray: { duration: 0.72, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] },
                        opacity: { duration: 0.2 },
                        strokeWidth: { duration: 0.2 },
                      }}
                      className="cursor-pointer"
                      onPointerEnter={() => setHoveredKey(seg.key)}
                      onPointerLeave={() => setHoveredKey(null)}
                      onClick={() => setHoveredKey(isActive ? null : seg.key)}
                    />
                  );
                })}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-6">
                <span className="text-[11px] font-semibold text-[#1E2A24]/65">
                  {activeSegment ? `${activeSegment.label} (${activeSegment.pct}%)` : 'Total estimate'}
                </span>
                <span className="font-display text-2xl sm:text-3xl text-[#1E2A24] tabular-nums leading-tight mt-0.5">
                  {formatInr(activeSegment ? activeSegment.amount : costBreakdown.totalEstimatedInr)}
                </span>
                <span className="text-[11px] text-[#8F6309] font-semibold mt-0.5">
                  Est. INR
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {segments.map((seg) => {
              const Icon = seg.Icon;
              const isActive = hoveredKey === seg.key;
              return (
                <button
                  key={seg.key}
                  type="button"
                  onPointerEnter={() => setHoveredKey(seg.key)}
                  onPointerLeave={() => setHoveredKey(null)}
                  onClick={() => setHoveredKey(isActive ? null : seg.key)}
                  className={`press-btn text-left rounded-xl p-4 border cursor-pointer ${
                    isActive
                      ? 'bg-[#A8B89A]/35 border-[#5A1E24]/35'
                      : 'bg-[#E2D4B8] border-[#1E2A24]/12 hover:bg-[#A8B89A]/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-9 h-9 rounded-xl ${seg.bgClass} ${seg.textClass} flex items-center justify-center shrink-0`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="text-sm font-semibold text-[#1E2A24]">
                        {seg.label}
                      </span>
                    </div>
                    <span className="text-xs font-bold tabular-nums" style={{ color: seg.hex }}>
                      {seg.pct}%
                    </span>
                  </div>
                  <div className="font-display text-xl text-[#1E2A24] tabular-nums">
                    Est. {formatInr(seg.amount)}
                  </div>
                  <p className="text-xs text-[#1E2A24]/68 leading-relaxed mt-1">
                    {seg.note}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
