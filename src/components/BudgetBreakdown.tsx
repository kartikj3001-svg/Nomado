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
      hex: isDark ? '#4FA3A5' : '#14575C',
      textClass: 'text-[#14575C]',
      bgClass: 'bg-[#14575C]/10',
      Icon: TrainFront,
    },
    {
      key: 'stay',
      label: 'Stay',
      amount: costBreakdown.stayInr,
      note: costBreakdown.stayNote,
      hex: isDark ? '#8AB8AF' : '#5B7C6F',
      textClass: 'text-[#4A685C]',
      bgClass: 'bg-[#5B7C6F]/12',
      Icon: BedDouble,
    },
    {
      key: 'food',
      label: 'Food',
      amount: costBreakdown.foodInr,
      note: costBreakdown.foodNote,
      hex: isDark ? '#E2B771' : '#B88A44',
      textClass: 'text-[#8F6930]',
      bgClass: 'bg-[#B88A44]/14',
      Icon: Utensils,
    },
    {
      key: 'activities',
      label: 'Activities',
      amount: costBreakdown.activitiesInr,
      note: costBreakdown.activitiesNote,
      hex: isDark ? '#D9825F' : '#C4653F',
      textClass: 'text-[#C4653F]',
      bgClass: 'bg-[#C4653F]/12',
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
    ? 'bg-[#EFE0D5] border-[#C4653F]/40 text-[#1F2A2E]'
    : isTight
      ? 'bg-[#EAE0CC] border-[#B88A44]/40 text-[#1F2A2E]'
      : 'bg-[#CFDCCF] border-[#14575C]/25 text-[#1F2A2E]';

  const iconColor = isLow
    ? 'text-[#C4653F]'
    : isTight
      ? 'text-[#9E733B]'
      : 'text-[#14575C]';

  const meterHex = isLow
    ? isDark ? '#D9825F' : '#C4653F'
    : isTight
      ? isDark ? '#E2B771' : '#B88A44'
      : isDark ? '#4FA3A5' : '#14575C';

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
                <h2 className="font-display text-lg sm:text-xl font-bold leading-snug text-[#1F2A2E]">
                  {budgetAssessment.headline}
                </h2>
                <span className={`text-xs font-semibold ${iconColor}`}>
                  {isLow ? 'Budget warning' : isTight ? 'Slim buffer' : 'On target'}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-[#1F2A2E]/78 max-w-2xl">
                {budgetAssessment.explanation}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onEditBudget}
            className="press-btn self-start sm:self-center min-h-[40px] px-4 rounded-xl bg-[#14575C] hover:bg-[#0F4549] text-[#F6F0E4] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Adjust budget
          </button>
        </div>

        {/* Animated Budget Meter */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold tabular-nums text-[#1F2A2E]/80">
            <span>
              Est. {formatInr(costBreakdown.totalEstimatedInr)}{' '}
              <span className={iconColor}>({rawPct}% of your budget)</span>
            </span>
            <span>Your budget: {formatInr(userBudget)}</span>
          </div>
          <div className="relative h-3.5 w-full rounded-full bg-[#1F2A2E]/12 overflow-hidden">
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
                className="absolute inset-y-0 w-0.5 bg-[#1F2A2E]/75"
              />
            )}
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#1F2A2E]/65 tabular-nums">
            <span>₹0</span>
            <span>
              {overBudget
                ? `Your ₹${Math.round(userBudget).toLocaleString('en-IN')} limit marked on bar`
                : `${formatInr(Math.max(0, userBudget - costBreakdown.totalEstimatedInr))} cushion remaining`}
            </span>
          </div>
        </div>

        {budgetAssessment.savingTips.length > 0 && (isLow || isTight) && (
          <div className="pt-4 border-t border-[#1F2A2E]/10">
            <p className="text-xs font-semibold text-[#1F2A2E]/70 mb-2.5">
              Ways to stretch this budget:
            </p>
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm leading-snug text-[#1F2A2E]/85">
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
            <h3 className="font-display text-2xl font-bold text-[#1F2A2E]">
              Estimated cost breakdown
            </h3>
            <p className="text-sm text-[#1F2A2E]/68 mt-0.5 tabular-nums">
              Estimates in INR for {travellers} traveller{travellers > 1 ? 's' : ''} · {days} day{days > 1 ? 's' : ''} · Est. {formatInr(perPersonEst)} / person
            </p>
          </div>
          <div className="sm:text-right text-xs text-[#1F2A2E]/68 tabular-nums">
            Your budget:{' '}
            <strong className="text-[#1F2A2E] font-semibold">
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
                  stroke={isDark ? 'rgba(237,227,210,0.12)' : 'rgba(31,42,46,0.08)'}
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
                <span className="text-[11px] font-semibold text-[#1F2A2E]/65">
                  {activeSegment ? `${activeSegment.label} (${activeSegment.pct}%)` : 'Total estimate'}
                </span>
                <span className="font-display text-2xl sm:text-3xl font-bold text-[#1F2A2E] tabular-nums leading-tight mt-0.5">
                  {formatInr(activeSegment ? activeSegment.amount : costBreakdown.totalEstimatedInr)}
                </span>
                <span className="text-[11px] text-[#C4653F] font-semibold mt-0.5">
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
                      ? 'bg-[#CFDCCF] border-[#14575C]/35'
                      : 'bg-[#EDE3D2] border-[#1F2A2E]/12 hover:bg-[#E4DAC7]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-9 h-9 rounded-xl ${seg.bgClass} ${seg.textClass} flex items-center justify-center shrink-0`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="text-sm font-semibold text-[#1F2A2E]">
                        {seg.label}
                      </span>
                    </div>
                    <span className="text-xs font-bold tabular-nums" style={{ color: seg.hex }}>
                      {seg.pct}%
                    </span>
                  </div>
                  <div className="font-display text-xl font-bold text-[#1F2A2E] tabular-nums">
                    Est. {formatInr(seg.amount)}
                  </div>
                  <p className="text-xs text-[#1F2A2E]/68 leading-relaxed mt-1">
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
